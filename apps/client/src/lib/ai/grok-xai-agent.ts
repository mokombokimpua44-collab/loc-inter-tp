import { evaluateSafeNumericExpression } from "@/lib/agent-tools/safe-code-expr";
import { searchWebInternal } from "@/lib/agent-tools/search-web-internal";
import { supabaseReadInternal } from "@/lib/agent-tools/supabase-read-internal";
import { GROK_BTP_NEXT_SYSTEM } from "@/lib/ai/grok-system-prompt";

const XAI_BASE = "https://api.x.ai/v1/chat/completions";

type ChatMsg =
  | { role: "system" | "user" | "assistant"; content: string | null }
  | {
      role: "assistant";
      content: string | null;
      tool_calls?: ToolCall[];
    }
  | { role: "tool"; tool_call_id: string; content: string };

type ToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

type XaiChoice = {
  message?: {
    content?: string | null;
    tool_calls?: ToolCall[];
  };
};

type XaiResponse = {
  choices?: XaiChoice[];
  error?: { message?: string };
};

function getModel(): string {
  return (
    process.env.XAI_MODEL?.trim() ||
    "grok-4.20-reasoning"
  );
}

const TOOLS: Record<string, unknown>[] = [
  {
    type: "function",
    function: {
      name: "search_web",
      description:
        "Recherche web (actualités, normes, entreprises). Retourne extraits + sources.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Requête en français" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "execute_code",
      description:
        "Évalue une expression numérique uniquement (+ - * / parenthèses), pas de code arbitraire.",
      parameters: {
        type: "object",
        properties: {
          expression: {
            type: "string",
            description: 'Ex. "(800 - 200) / 800 * 100"',
          },
        },
        required: ["expression"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "supabase_select",
      description:
        "Lecture PostgreSQL via Supabase (RLS selon table). Tables : tools, agencies, bookings, engins. Realtime : brancher le client sur postgres_changes pour les tables publiées.",
      parameters: {
        type: "object",
        properties: {
          table: {
            type: "string",
            enum: ["tools", "agencies", "bookings", "engins"],
          },
          limit: { type: "integer", minimum: 1, maximum: 50 },
        },
        required: ["table"],
      },
    },
  },
];

async function runTool(name: string, argsJson: string): Promise<string> {
  let args: Record<string, unknown>;
  try {
    args = JSON.parse(argsJson) as Record<string, unknown>;
  } catch {
    return JSON.stringify({ error: "arguments JSON invalides" });
  }

  if (name === "search_web") {
    const q = String(args.query ?? "");
    const r = await searchWebInternal(q);
    return JSON.stringify(r, null, 0);
  }

  if (name === "execute_code") {
    const expr = String(args.expression ?? "");
    const r = evaluateSafeNumericExpression(expr);
    return JSON.stringify(r);
  }

  if (name === "supabase_select") {
    const table = String(args.table ?? "");
    const limit =
      typeof args.limit === "number" ? args.limit : 10;
    const r = await supabaseReadInternal(table, limit);
    return JSON.stringify(r);
  }

  return JSON.stringify({ error: `outil inconnu: ${name}` });
}

export type GrokAgentResult = {
  reply: string;
  toolsUsed: string[];
  rawToolRounds: number;
};

/**
 * Entrée utilisateur → Grok (xAI) → boucle raisonnement + outils → réponse finale.
 */
export async function runGrokXaiAgent(userMessages: ChatMsg[]): Promise<GrokAgentResult> {
  const key = process.env.XAI_API_KEY?.trim();
  if (!key) {
    return {
      reply:
        "Configuration manquante : définissez XAI_API_KEY (console x.ai) pour utiliser Grok.",
      toolsUsed: [],
      rawToolRounds: 0,
    };
  }

  const system: ChatMsg = {
    role: "system",
    content: GROK_BTP_NEXT_SYSTEM,
  };

  const messages: ChatMsg[] = [system, ...userMessages];
  const toolsUsed: string[] = [];
  let rounds = 0;
  const maxRounds = 8;

  while (rounds < maxRounds) {
    rounds += 1;

    const res = await fetch(XAI_BASE, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: getModel(),
        messages,
        tools: TOOLS,
        tool_choice: "auto",
        temperature: 0.2,
      }),
      signal: AbortSignal.timeout(120_000),
    });

    const data = (await res.json()) as XaiResponse;

    if (!res.ok) {
      return {
        reply:
          data.error?.message ??
          `Erreur xAI (${res.status}). Vérifiez la clé et le modèle.`,
        toolsUsed,
        rawToolRounds: rounds,
      };
    }

    const choice = data.choices?.[0];
    const msg = choice?.message;
    const toolCalls = msg?.tool_calls;

    if (toolCalls?.length) {
      messages.push({
        role: "assistant",
        content: msg?.content ?? null,
        tool_calls: toolCalls,
      });

      for (const call of toolCalls) {
        const n = call.function?.name ?? "";
        toolsUsed.push(n);
        const out = await runTool(n, call.function?.arguments ?? "{}");
        messages.push({
          role: "tool",
          tool_call_id: call.id,
          content: out,
        });
      }
      continue;
    }

    const text = msg?.content?.trim() ?? "";
    return {
      reply: text || "(Réponse vide du modèle.)",
      toolsUsed,
      rawToolRounds: rounds,
    };
  }

  return {
    reply: "Limite d’étapes d’outils atteinte. Reformulez la question.",
    toolsUsed,
    rawToolRounds: rounds,
  };
}
