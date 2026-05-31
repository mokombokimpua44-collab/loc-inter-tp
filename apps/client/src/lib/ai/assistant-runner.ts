import Anthropic from "@anthropic-ai/sdk";
import type {
  Message,
  ToolResultBlockParam,
} from "@anthropic-ai/sdk/resources/messages/messages";
import { isAllowedAssistantToolName } from "@/lib/ai/assistant-guardrails";
import { ASSISTANT_TOOLS, runAssistantTool, type ToolTraceEntry } from "@/lib/ai/assistant-tools";
import { logAssistantEvent } from "@/lib/ai/assistant-logger";

function extractText(msg: Message): string {
  const parts: string[] = [];
  for (const b of msg.content) {
    if (b.type === "text") parts.push(b.text);
  }
  return parts.join("\n").trim();
}

function hasToolUse(msg: Message): boolean {
  return msg.content.some((b) => b.type === "tool_use");
}

export async function runLocintertpAgent(params: {
  anthropic: Anthropic;
  model: string;
  system: string;
  conversation: Anthropic.MessageParam[];
  tenantId: string;
  correlationId: string;
  requesterHash: string;
}): Promise<{ text: string; trace: ToolTraceEntry[]; escalated: boolean }> {
  const { anthropic, model, system, tenantId, correlationId, requesterHash } =
    params;
  const messages = [...params.conversation];
  const trace: ToolTraceEntry[] = [];
  const maxIter = 8;

  await logAssistantEvent({
    tenantId,
    correlationId,
    requesterHash,
    eventType: "session_start",
    summary: "Conversation assistant (agent outils)",
    metadata: { message_count: messages.length },
  });

  for (let i = 0; i < maxIter; i++) {
    const response = await anthropic.messages.create({
      model,
      max_tokens: 4096,
      temperature: 0.22,
      system,
      tools: ASSISTANT_TOOLS,
      messages,
    });

    await logAssistantEvent({
      tenantId,
      correlationId,
      requesterHash,
      eventType: "model_decision",
      summary: `stop=${response.stop_reason}`,
      metadata: {
        stop_reason: response.stop_reason,
        input_tokens: response.usage?.input_tokens,
        output_tokens: response.usage?.output_tokens,
      },
    });

    if (response.stop_reason === "max_tokens") {
      const partial = extractText(response);
      return {
        text:
          (partial ||
            "La réponse est trop longue pour être affichée d’un coup.") +
          "\n\nPour aller plus loin, précisez votre question ou contactez un conseiller LOCINTER.TP.",
        trace,
        escalated: false,
      };
    }

    if (response.stop_reason === "refusal") {
      await logAssistantEvent({
        tenantId,
        correlationId,
        requesterHash,
        eventType: "escalation",
        summary: "refus_modèle",
        metadata: {},
      });
      return {
        text:
          "Je ne peux pas traiter cette demande automatiquement. Un conseiller LOCINTER.TP pourra vous répondre.\n[[HANDOFF]]",
        trace,
        escalated: true,
      };
    }

    if (hasToolUse(response)) {
      messages.push({ role: "assistant", content: response.content });
      const toolResults: ToolResultBlockParam[] = [];

      for (const block of response.content) {
        if (block.type !== "tool_use") continue;

        await logAssistantEvent({
          tenantId,
          correlationId,
          requesterHash,
          eventType: "tool_invocation",
          summary: block.name,
          metadata: { tool: block.name, input: block.input },
        });

        if (!isAllowedAssistantToolName(block.name)) {
          await logAssistantEvent({
            tenantId,
            correlationId,
            requesterHash,
            eventType: "error",
            summary: `guardrail_unknown_tool:${block.name}`,
            metadata: {},
          });
          trace.push({ tool: block.name, summary: "refusé (politique)" });
          toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: JSON.stringify({
              ok: false,
              error:
                "Cet outil n’est pas autorisé par le serveur. Répondez sans inventer de données et proposez un humain si besoin.",
            }),
          });
          continue;
        }

        const { resultJson, traceSummary } = await runAssistantTool({
          name: block.name,
          input: block.input,
          tenantId,
        });

        trace.push({ tool: block.name, summary: traceSummary });

        await logAssistantEvent({
          tenantId,
          correlationId,
          requesterHash,
          eventType: "tool_result",
          summary: traceSummary,
          metadata: { tool: block.name },
        });

        toolResults.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: resultJson,
        });
      }

      if (toolResults.length === 0) {
        break;
      }

      messages.push({ role: "user", content: toolResults });
      continue;
    }

    const text = extractText(response);
    const escalated = /\[\[HANDOFF\]\]/.test(text);
    if (text.length > 0) {
      return { text, trace, escalated };
    }

    messages.push({
      role: "user",
      content:
        "Synthétise une réponse courte et utile pour le client en français, en t'appuyant uniquement sur les données déjà obtenues. Si tu ne peux pas répondre sans inventer, demande une précision ou propose le transfert humain avec [[HANDOFF]] sur sa propre ligne.",
    });
  }

  await logAssistantEvent({
    tenantId,
    correlationId,
    requesterHash,
    eventType: "error",
    summary: "max_iterations_or_empty",
    metadata: { iterations: maxIter },
  });

  return {
    text:
      "Je ne parviens pas à conclure cette demande de façon fiable. Pour une réponse personnalisée, contactez-nous par téléphone ou via la page Contact — un conseiller LOCINTER.TP vous répondra rapidement.\n[[HANDOFF]]",
    trace,
    escalated: true,
  };
}
