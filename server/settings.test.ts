import { describe, it } from "node:test";
import assert from "node:assert";
import { defaultSettings, validateSettings } from "./settings.js";

describe("settings", () => {
  it("REQ-100002 SC-3: default has Developer, Trainer, Writer", () => {
    const s = defaultSettings();
    const names = s.roles.map((r) => r.name);
    assert.ok(names.includes("Developer"));
    assert.ok(names.includes("Trainer"));
    assert.ok(names.includes("Writer"));
    assert.ok(s.roles.length >= 3);
  });

  it("REQ-100001 SC-2: rejects role without valid agent", () => {
    const s = defaultSettings();
    s.roles[0].agentId = "missing-agent";
    const v = validateSettings(s);
    assert.equal(v.ok, false);
  });

  it("REQ-100007: default includes agents and resources arrays", () => {
    const s = defaultSettings();
    assert.ok(s.agents.length >= 3);
    assert.ok(Array.isArray(s.resources));
    assert.equal(s.version, 2);
    assert.ok(s.storage.persistencePath);
    assert.ok(s.storage.workspacePath.includes("workspace"));
    assert.ok(s.resources[0].path.startsWith(s.storage.workspacePath));
  });

  it("REQ-100004: validates model type", () => {
    const s = defaultSettings();
    (s.roles[0].taskTypes[0] as { modelType: string }).modelType = "Invalid";
    const v = validateSettings(s);
    assert.equal(v.ok, false);
  });
});
