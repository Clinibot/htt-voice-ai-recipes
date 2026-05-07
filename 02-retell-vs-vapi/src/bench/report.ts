// Lee bench-runs/<bench-id>.jsonl y emite la tabla comparativa:
//   - latencia TTFA (tiempo a primera palabra del bot tras descolgar) p50/p95
//   - duración media
//   - coste medio por llamada y coste por minuto
//   - desglose por componente cuando el provider lo expone
//
// Uso:
//   npm run bench:report -- <bench-id>
//   npm run bench:report -- bench-runs/<bench-id>.jsonl

import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import type { BenchEvent } from "./store.js";

type Row = {
  provider: "retell" | "vapi";
  callId: string;
  ttfaMs?: number;
  durationSec?: number;
  costUsd?: number;
};

function loadEvents(path: string): BenchEvent[] {
  const raw = readFileSync(path, "utf8").trim();
  if (!raw) return [];
  return raw.split("\n").map((line) => JSON.parse(line) as BenchEvent);
}

function rollup(events: BenchEvent[]): Row[] {
  const byCall = new Map<string, Row & { startedAtMs?: number; firstAudioAtMs?: number }>();

  for (const ev of events) {
    const row = byCall.get(ev.callId) ?? { provider: ev.provider, callId: ev.callId };
    if (ev.event === "call_started" && ev.startedAtMs) row.startedAtMs = ev.startedAtMs;
    if (ev.event === "agent_first_speech" && ev.firstAudioAtMs) row.firstAudioAtMs = ev.firstAudioAtMs;
    if (ev.event === "call_analyzed") {
      if (ev.ttfaMs != null) row.ttfaMs = ev.ttfaMs;
      if (ev.durationSec != null) row.durationSec = ev.durationSec;
      if (ev.costUsd != null) row.costUsd = ev.costUsd;
    }
    if (ev.event === "call_ended") {
      if (ev.durationSec != null) row.durationSec = ev.durationSec;
      if (ev.durationMs != null) row.durationSec = ev.durationMs / 1000;
      if (ev.costUsd != null) row.costUsd = ev.costUsd;
    }
    byCall.set(ev.callId, row);
  }

  return Array.from(byCall.values()).map((r) => {
    if (r.ttfaMs == null && r.startedAtMs != null && r.firstAudioAtMs != null) {
      r.ttfaMs = r.firstAudioAtMs - r.startedAtMs;
    }
    return {
      provider: r.provider,
      callId: r.callId,
      ttfaMs: r.ttfaMs,
      durationSec: r.durationSec,
      costUsd: r.costUsd,
    };
  });
}

function pct(values: number[], p: number) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

function avg(values: number[]) {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function fmt(n: number | null | undefined, suffix = "") {
  return n == null ? "—" : `${Math.round(n)}${suffix}`;
}

function fmt2(n: number | null | undefined, suffix = "") {
  return n == null ? "—" : `${n.toFixed(2)}${suffix}`;
}

function fmt4(n: number | null | undefined, suffix = "") {
  return n == null ? "—" : `${n.toFixed(4)}${suffix}`;
}

function summarize(rows: Row[], provider: "retell" | "vapi") {
  const subset = rows.filter((r) => r.provider === provider);
  const ttfas = subset.map((r) => r.ttfaMs).filter((v): v is number => typeof v === "number");
  const durations = subset.map((r) => r.durationSec).filter((v): v is number => typeof v === "number");
  const costs = subset.map((r) => r.costUsd).filter((v): v is number => typeof v === "number");

  const totalDurMin = durations.reduce((a, b) => a + b, 0) / 60;
  const totalCost = costs.reduce((a, b) => a + b, 0);
  const costPerMin = totalDurMin > 0 ? totalCost / totalDurMin : null;

  return {
    provider,
    n: subset.length,
    ttfaP50: pct(ttfas, 50),
    ttfaP95: pct(ttfas, 95),
    durationAvgSec: avg(durations),
    costAvgUsd: avg(costs),
    costPerMinUsd: costPerMin,
  };
}

function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.error("Uso: npm run bench:report -- <bench-id> | <ruta a .jsonl>");
    process.exit(1);
  }
  const path = arg.endsWith(".jsonl") ? resolve(arg) : resolve("bench-runs", `${arg}.jsonl`);
  if (!existsSync(path)) {
    console.error(`No encuentro ${path}`);
    process.exit(1);
  }

  const events = loadEvents(path);
  const rows = rollup(events);
  const retell = summarize(rows, "retell");
  const vapi = summarize(rows, "vapi");

  console.log(`\nResultados del bench (${path}):\n`);
  console.log("| Métrica                  | Retell        | Vapi          |");
  console.log("|--------------------------|---------------|---------------|");
  console.log(`| Llamadas medidas         | ${fmt(retell.n).padEnd(13)} | ${fmt(vapi.n).padEnd(13)} |`);
  console.log(`| TTFA p50 (ms)            | ${fmt(retell.ttfaP50).padEnd(13)} | ${fmt(vapi.ttfaP50).padEnd(13)} |`);
  console.log(`| TTFA p95 (ms)            | ${fmt(retell.ttfaP95).padEnd(13)} | ${fmt(vapi.ttfaP95).padEnd(13)} |`);
  console.log(`| Duración media (s)       | ${fmt2(retell.durationAvgSec).padEnd(13)} | ${fmt2(vapi.durationAvgSec).padEnd(13)} |`);
  console.log(`| Coste medio / llamada ($)| ${fmt4(retell.costAvgUsd).padEnd(13)} | ${fmt4(vapi.costAvgUsd).padEnd(13)} |`);
  console.log(`| Coste por minuto ($)     | ${fmt4(retell.costPerMinUsd).padEnd(13)} | ${fmt4(vapi.costPerMinUsd).padEnd(13)} |`);
  console.log("");
  console.log("Notas:");
  console.log("- TTFA = time-to-first-audio del bot tras descolgar.");
  console.log("- Coste = el que reporta el propio provider en su evento final");
  console.log("  (call_analyzed en Retell, end-of-call-report en Vapi). Incluye");
  console.log("  telefonía + LLM + TTS + STT cuando el provider los desglosa.");
}

main();
