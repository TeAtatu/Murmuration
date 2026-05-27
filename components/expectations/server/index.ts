import express from "express";
import cors from "cors";
import fs from "node:fs";
import path from "node:path";
import type { Request, Response, NextFunction } from "express";
import { loadManifest } from "./manifest.js";
import {
  getComponent,
  nextRequirementId,
  scanRequirements,
} from "./scanner.js";
import { parseRequirementMarkdown, filenameToId } from "./parser.js";
import {
  newRequirementPayload,
  serializeRequirement,
} from "./serializer.js";
import { validateRequirement } from "./validator.js";
import { resolveRepoPath } from "./repoRoot.js";
import { logger } from "./logger.js";
import type { RequirementPayload } from "./types.js";

const PORT = Number(process.env.EXPECTATIONS_PORT || 8791);
const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

function manifestOrError(res: Response) {
  const result = loadManifest();
  if (!result.ok) {
    logger.error("Manifest load failed", { manifestPath: result.path }, new Error(result.error));
    res.status(503).json({
      error: result.error,
      manifestPath: result.path,
    });
    return null;
  }
  return result;
}

function route(
  fn: (req: Request, res: Response) => void | Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const out = fn(req, res);
      if (out instanceof Promise) {
        out.catch(next);
      }
    } catch (err) {
      next(err);
    }
  };
}

app.get("/api/health", (_req, res) => {
  const m = loadManifest();
  res.json({
    status: "ok",
    manifest: m.ok,
    manifestPath: m.path,
  });
});

app.get("/api/manifest", route((req, res) => {
  const result = manifestOrError(res);
  if (!result) return;
  res.json({ manifest: result.manifest, path: result.path });
}));

app.get("/api/requirements", route((req, res) => {
  const result = manifestOrError(res);
  if (!result) return;
  const items = scanRequirements(result.manifest, {
    componentId: req.query.component as string | undefined,
    priority: req.query.priority as string | undefined,
    q: req.query.q as string | undefined,
  });
  res.json({ items, projectName: result.manifest.projectName });
}));

app.get("/api/requirements/:componentId/:filename", route((req, res) => {
  const result = manifestOrError(res);
  if (!result) return;
  const comp = getComponent(result.manifest, req.params.componentId);
  if (!comp) {
    res.status(404).json({ error: "Unknown component" });
    return;
  }
  const filePath = resolveRepoPath(comp.path, req.params.filename);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: "Requirement not found" });
    return;
  }
  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = parseRequirementMarkdown(raw, req.params.filename);
    const validation = validateRequirement(
      parsed,
      req.params.filename,
      comp,
      "index",
    );
    res.json({
      componentId: comp.id,
      componentLabel: comp.label,
      filename: req.params.filename,
      ...parsed,
      validation,
    });
  } catch (err) {
    logger.error("Failed to read requirement", {
      operation: "read",
      filePath: path.join(comp.path, req.params.filename),
      method: req.method,
      path: req.originalUrl,
    }, err);
    res.status(500).json({ error: "Failed to read requirement file" });
  }
}));

app.post("/api/validate", route((req, res) => {
  const result = manifestOrError(res);
  if (!result) return;
  const { componentId, filename, data, mode } = req.body as {
    componentId: string;
    filename: string;
    data: RequirementPayload;
    mode?: "save" | "index";
  };
  const comp = getComponent(result.manifest, componentId);
  if (!comp) {
    res.status(404).json({ error: "Unknown component" });
    return;
  }
  const validation = validateRequirement(
    data,
    filename,
    comp,
    mode || "save",
  );
  res.json(validation);
}));

app.post("/api/requirements", route((req, res) => {
  const result = manifestOrError(res);
  if (!result) return;
  const { componentId } = req.body as { componentId: string };
  const comp = getComponent(result.manifest, componentId);
  if (!comp) {
    res.status(404).json({ error: "Unknown component" });
    return;
  }
  const id = nextRequirementId(comp);
  const filename = `${id}.md`;
  const dir = resolveRepoPath(comp.path);
  const relativePath = path.join(comp.path, filename);
  try {
    fs.mkdirSync(dir, { recursive: true });
    const filePath = path.join(dir, filename);
    const payload = newRequirementPayload(id);
    const markdown = serializeRequirement(payload, { updateLastUpdated: true });
    fs.writeFileSync(filePath, markdown, "utf-8");
    const parsed = parseRequirementMarkdown(markdown, filename);
    const validation = validateRequirement(parsed, filename, comp, "index");
    res.status(201).json({
      componentId: comp.id,
      filename,
      ...parsed,
      validation,
    });
  } catch (err) {
    logger.error("Failed to create requirement", {
      operation: "create",
      filePath: relativePath,
      method: req.method,
      path: req.originalUrl,
    }, err);
    res.status(500).json({ error: "Failed to create requirement file" });
  }
}));

app.put("/api/requirements/:componentId/:filename", route((req, res) => {
  const result = manifestOrError(res);
  if (!result) return;
  const comp = getComponent(result.manifest, req.params.componentId);
  if (!comp) {
    res.status(404).json({ error: "Unknown component" });
    return;
  }
  const filename = req.params.filename;
  const filePath = resolveRepoPath(comp.path, filename);
  const relativePath = path.join(comp.path, filename);
  const data = req.body as RequirementPayload;
  data.metadata.id = filenameToId(filename);

  const validation = validateRequirement(data, filename, comp, "save");
  if (!validation.valid) {
    res.status(400).json({ error: "Validation failed", validation });
    return;
  }

  try {
    const markdown = serializeRequirement(data, { updateLastUpdated: true });
    fs.writeFileSync(filePath, markdown, "utf-8");
    const parsed = parseRequirementMarkdown(markdown, filename);
    res.json({
      componentId: comp.id,
      filename,
      ...parsed,
      validation: validateRequirement(parsed, filename, comp, "index"),
    });
  } catch (err) {
    logger.error("Failed to save requirement", {
      operation: "write",
      filePath: relativePath,
      method: req.method,
      path: req.originalUrl,
    }, err);
    res.status(500).json({ error: "Failed to save requirement file" });
  }
}));

app.delete("/api/requirements/:componentId/:filename", route((req, res) => {
  const result = manifestOrError(res);
  if (!result) return;
  const comp = getComponent(result.manifest, req.params.componentId);
  if (!comp) {
    res.status(404).json({ error: "Unknown component" });
    return;
  }
  const filePath = resolveRepoPath(comp.path, req.params.filename);
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    res.json({ ok: true });
  } catch (err) {
    logger.error("Failed to delete requirement", {
      operation: "delete",
      filePath: path.join(comp.path, req.params.filename),
      method: req.method,
      path: req.originalUrl,
    }, err);
    res.status(500).json({ error: "Failed to delete requirement file" });
  }
}));

app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  logger.error("Unhandled API error", {
    method: req.method,
    path: req.originalUrl,
  }, err);
  if (!res.headersSent) {
    res.status(500).json({ error: "Internal server error" });
  }
});

app.listen(PORT, () => {
  logger.info(`Expectations API listening`, { url: `http://localhost:${PORT}` });
});
