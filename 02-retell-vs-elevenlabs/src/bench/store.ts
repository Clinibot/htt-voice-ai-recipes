// Sink minimal de eventos del bench. Cada evento se escribe como una línea
// JSON en bench-runs/<bench-id>.jsonl, agrupado por bench_id.

import { appendFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

export type BenchEvent = {
  provider: "retell" | "elevenlabs";
  event:
    | "call_started"
    | "agent_first_speech"
    | "call_ended"
    | "call_analyzed";
  callId: string;
  benchId: string | null;
  startedAtMs?: number;
  firstAudioAtMs?: number;
  endedAtMs?: number;
  ttfaMs?: number | null;
  durationMs?: number;
  durationSec?: number;
  costUsd?: number;
  productCosts?: unknown;
  costBreakdown?: unknown;
};

const BENCH_DIR = resolve(process.cwd(), "bench-runs");

export function tapEvent(evt: BenchEvent) {
  try {
    mkdirSync(BENCH_DIR, { recursive: true });
    const file = join(BENCH_DIR, `${evt.benchId ?? "unscoped"}.jsonl`);
    const line = JSON.stringify({ ...evt, recordedAt: Date.now() }) + "\n";
    appendFileSync(file, line, "utf8");
  } catch (err) {
    console.error("[bench-tap] no pude escribir evento:", err);
  }
}
