// Sink minimal de eventos del bench. Cada evento se escribe como una línea
// JSON en bench-runs/<bench-id>.jsonl, agrupado por bench_id.
//
// No usamos base de datos a propósito: la idea es que cualquiera pueda
// reproducir las mediciones con cero infra y abrir el .jsonl con jq, Python,
// pandas, etc.

import { appendFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

export type BenchEvent = {
  provider: "retell" | "vapi";
  event:
    | "call_started"
    | "agent_first_speech"
    | "call_ended"
    | "call_analyzed";
  callId: string;
  benchId: string | null;
  // Timestamps (epoch ms) y métricas opcionales según el evento.
  startedAtMs?: number;
  firstAudioAtMs?: number;
  endedAtMs?: number;
  ttfaMs?: number | null;       // solo Retell (lo deriva de transcript_object)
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
    // Nunca rompemos la respuesta del webhook por un error de escritura local.
    console.error("[bench-tap] no pude escribir evento:", err);
  }
}
