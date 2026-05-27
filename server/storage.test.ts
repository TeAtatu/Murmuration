import { describe, it } from "node:test";
import assert from "node:assert";
import { mapResourceForHost } from "./storage.js";

describe("storage", () => {
  it("maps workspace path to host root for relay", () => {
    const host = mapResourceForHost("/data/workspace/my-app", {
      persistencePath: "/data",
      workspacePath: "/data/workspace",
      hostWorkspaceRoot: "/Users/dev/projects",
    });
    assert.equal(host, "/Users/dev/projects/my-app");
  });

  it("leaves URLs unchanged", () => {
    const host = mapResourceForHost("https://example.com", {
      persistencePath: "/data",
      workspacePath: "/data/workspace",
      hostWorkspaceRoot: "/Users/dev/projects",
    });
    assert.equal(host, "https://example.com");
  });
});
