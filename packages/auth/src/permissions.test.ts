import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hasPermission } from "./permissions";

describe("hasPermission", () => {
  it("denies readonly memory write", () => {
    assert.equal(hasPermission("readonly", "memory:write"), false);
  });

  it("allows operator audit read", () => {
    assert.equal(hasPermission("operator", "audit:read"), true);
  });

  it("denies client_user action create", () => {
    assert.equal(hasPermission("client_user", "actions:create"), false);
  });

  it("allows super_admin action approve", () => {
    assert.equal(hasPermission("super_admin", "actions:approve"), true);
  });
});
