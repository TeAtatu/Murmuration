#!/usr/bin/env node
/**
 * Host-side OpenClaw relay for Murmuration (Docker).
 *
 * Start before running cards:
 *   node components/docker/relay/relay.js --port 8789
 *
 * Env:
 *   MURMURATION_API_URL  default http://localhost:8787/api
 *
 * Contract (v1 stub): POST /run { cardId, resource, agent, prompt }
 * On completion, POST /api/wake { event, cardId, exitCode }
 */

import http from "node:http";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
let port = 8789;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--port" && args[i + 1]) port = Number(args[++i]);
}

const murmurationApi = (process.env.MURMURATION_API_URL || "http://localhost:8787/api").replace(
  /\/$/,
  "",
);

const running = new Map();

async function wake(body) {
  const res = await fetch(`${murmurationApi}/wake`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json().catch(() => ({}));
}

function resolveCwd(resource, hostResource) {
  const target = (hostResource || resource || "").trim();
  if (!target) return process.cwd();
  if (fs.existsSync(target) && fs.statSync(target).isDirectory()) return target;
  return path.dirname(target);
}

function handleRun(payload, res) {
  const { cardId, resource, hostResource, agent, prompt } = payload;
  if (!cardId) {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "cardId required" }));
    return;
  }
  if (running.has(cardId)) {
    res.writeHead(409, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "already running" }));
    return;
  }

  const cwd = resolveCwd(resource, hostResource);
  if (process.env.RELAY_MOCK === "1") {
    setTimeout(() => {
      void wake({
        event: "card.propose",
        cardId,
        agent,
        summary: `[relay mock] Completed on ${resource}`,
      });
    }, 2000);
    res.writeHead(202, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, cardId, cwd, mock: true }));
    return;
  }

  const cmd = process.env.OPENCLAW_CMD || "openclaw";
  const child = spawn(
    cmd,
    ["run", "--agent", agent || "", "--message", prompt || "Execute Murmuration card"],
    { cwd, env: process.env, shell: false },
  );

  running.set(cardId, child);
  let log = "";
  child.stdout?.on("data", (d) => {
    log += d.toString();
  });
  child.stderr?.on("data", (d) => {
    log += d.toString();
  });

  child.on("close", (code) => {
    running.delete(cardId);
    void wake({
      event: code === 0 ? "card.propose" : "card.failed",
      cardId,
      agent,
      exitCode: code,
      summary: log.slice(-4000),
    });
  });

  res.writeHead(202, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ ok: true, cardId, cwd, pid: child.pid }));
}

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", relay: true }));
    return;
  }

  if (req.method === "POST" && req.url === "/run") {
    let body = "";
    req.on("data", (c) => {
      body += c;
    });
    req.on("end", () => {
      try {
        handleRun(JSON.parse(body || "{}"), res);
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: String(e) }));
      }
    });
    return;
  }

  if (req.method === "POST" && req.url === "/stop") {
    let body = "";
    req.on("data", (c) => {
      body += c;
    });
    req.on("end", () => {
      try {
        const { cardId } = JSON.parse(body || "{}");
        const child = running.get(cardId);
        if (child) {
          child.kill("SIGTERM");
          running.delete(cardId);
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, cardId }));
      } catch (e) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: String(e) }));
      }
    });
    return;
  }

  res.writeHead(404);
  res.end();
});

server.listen(port, () => {
  console.log(`Murmuration relay http://127.0.0.1:${port}`);
  console.log(`Wake target: ${murmurationApi}/wake`);
});
