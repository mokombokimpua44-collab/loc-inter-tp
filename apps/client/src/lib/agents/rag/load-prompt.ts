import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";

let cached: string | null = null;

export function loadBtpPublicAssistantPrompt(): string {
  if (cached) return cached;
  const path = join(process.cwd(), "src/lib/agents/rag/prompts/btp-public-assistant.md");
  cached = readFileSync(path, "utf8");
  return cached;
}
