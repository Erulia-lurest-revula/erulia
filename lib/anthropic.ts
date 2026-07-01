import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { requireEnv } from "@/lib/env";

/**
 * Difficulty lanes → concrete model IDs (BUILD-BRIEF §6, plan §4). Centralized
 * so a model swap is a one-line change.
 *
 * `sonnet` is pinned to 4.6 rather than Sonnet 5 on purpose: Ledger runs at
 * temperature 0 for a deterministic weekly diff, and Sonnet 5 / Opus 4.8 reject
 * non-default sampling parameters with a 400. Sonnet 4.6 still accepts them.
 */
export type ModelLane = "haiku" | "sonnet" | "opus";

export const MODEL_IDS: Record<ModelLane, string> = {
  haiku: "claude-haiku-4-5",
  sonnet: "claude-sonnet-4-6",
  opus: "claude-opus-4-8",
};

/** Per-1M-token USD pricing, used to fill `agent_runs.cost_usd`. */
const PRICING: Record<ModelLane, { input: number; output: number }> = {
  haiku: { input: 1, output: 5 },
  sonnet: { input: 3, output: 15 },
  opus: { input: 5, output: 25 },
};

let client: Anthropic | null = null;

/** Lazily-constructed client. Fails loudly if ANTHROPIC_API_KEY is missing. */
export function anthropic(): Anthropic {
  if (!client) {
    client = new Anthropic({ apiKey: requireEnv("ANTHROPIC_API_KEY") });
  }
  return client;
}

export interface ModelCall {
  lane: ModelLane;
  system: string;
  user: string;
  maxTokens?: number;
}

export interface ModelResult {
  text: string;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  model: string;
}

/**
 * Single-shot model call. Structurally matches `ModelRunner` in
 * `lib/agents/_template.ts`, so agents depend on the shape, not this module.
 */
export async function runModel({
  lane,
  system,
  user,
  maxTokens = 2000,
}: ModelCall): Promise<ModelResult> {
  const model = MODEL_IDS[lane];

  const params: Anthropic.MessageCreateParamsNonStreaming = {
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: "user", content: user }],
  };

  // Determinism knobs. Only the sonnet/haiku 4.x lanes accept an explicit
  // temperature; opus-4.8 (and sonnet-5) 400 on any non-default sampling param.
  if (lane === "sonnet" || lane === "haiku") {
    params.temperature = 0;
  }

  const res = await anthropic().messages.create(params);

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");

  const tokensIn = res.usage.input_tokens;
  const tokensOut = res.usage.output_tokens;
  const price = PRICING[lane];
  const costUsd =
    (tokensIn / 1_000_000) * price.input +
    (tokensOut / 1_000_000) * price.output;

  return { text, tokensIn, tokensOut, costUsd, model };
}
