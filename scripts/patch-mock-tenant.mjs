import { readFileSync, writeFileSync } from "fs";

const p = new URL("../apps/client/src/lib/mock-data.ts", import.meta.url);
let s = readFileSync(p, "utf8");
for (let n = 203; n <= 220; n++) {
  const id = `22222222-2222-2222-2222-222222222${n}`;
  const needle = `  {\n    id: "${id}"`;
  const repl = `  {\n    tenant_id: TENANT_IDS.locInterTp,\n    id: "${id}"`;
  if (s.includes(needle) && !s.includes(`tenant_id: TENANT_IDS.locInterTp,\n    id: "${id}"`)) {
    s = s.replace(needle, repl);
  }
}
writeFileSync(p, s);
console.log("patched");
