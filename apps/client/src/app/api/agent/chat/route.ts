import { NextResponse } from "next/server";
import { z } from "zod";
import { buildMockAssistantReply, mockRetrieveForBtpQuery } from "@/lib/agents/rag/mock-retrieval";
import type { AgentChatResponse } from "@/lib/btp/skeleton-contracts";

const bodySchema = z.object({
  message: z.string().min(1).max(4000).optional(),
  threadId: z.string().min(1).optional(),
});

export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation", details: parsed.error.flatten() },
      { status: 422 }
    );
  }

  const message = parsed.data.message?.trim() ?? "Bonjour";

  const ragChunks = mockRetrieveForBtpQuery(message);
  const reply = buildMockAssistantReply(message);

  const body: AgentChatResponse = {
    ok: true,
    reply:
      parsed.data.threadId != null
        ? `${reply} (fils ${parsed.data.threadId} — squelette sans persistance)`
        : reply,
    ragChunks,
  };
  return NextResponse.json(body);
}
