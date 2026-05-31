import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertMemoryScope } from "./memory-service";

describe("assertMemoryScope", () => {
  it("allows matching tenant and client", () => {
    assert.equal(
      assertMemoryScope({
        tenantId: "t1",
        rowTenantId: "t1",
        businessClientId: "c1",
        rowClientId: "c1",
      }),
      true
    );
  });

  it("denies cross-tenant", () => {
    assert.equal(
      assertMemoryScope({
        tenantId: "t1",
        rowTenantId: "t2",
        businessClientId: "c1",
        rowClientId: "c1",
      }),
      false
    );
  });

  it("denies cross-client", () => {
    assert.equal(
      assertMemoryScope({
        tenantId: "t1",
        rowTenantId: "t1",
        businessClientId: "c1",
        rowClientId: "c2",
      }),
      false
    );
  });
});
