// Webhook handler para Retell. Capta los eventos:
//   call_started   → marcamos T0 (descolgado)
//   call_ended     → cerramos la llamada y guardamos duración + coste
//   call_analyzed  → llega el transcript con timestamps; del primer turno del
//                    agente sacamos T1 (primera palabra del bot tras descolgar).
//
// El bench-tap escribe una línea jsonl por evento en bench-runs/<bench-id>.jsonl.

import type { Request, Response } from "express";
import { tapEvent } from "../bench/store.js";

type RetellWebhookEvent = {
  event: "call_started" | "call_ended" | "call_analyzed";
  call: {
    call_id: string;
    agent_id: string;
    from_number?: string;
    to_number?: string;
    call_status?: string;
    disconnection_reason?: string;
    start_timestamp?: number;          // ms epoch — descolgado
    end_timestamp?: number;            // ms epoch
    duration_ms?: number;
    transcript?: string;
    transcript_object?: Array<{
      role: "agent" | "user";
      content: string;
      // Retell expone words con `start`/`end` (segundos relativos al inicio de la llamada).
      words?: Array<{ word: string; start: number; end: number }>;
    }>;
    call_cost?: {
      total_duration_seconds?: number;
      combined_cost?: number;          // USD
      product_costs?: Array<{ product: string; cost: number }>;
    };
    metadata?: Record<string, unknown>;
  };
};

export async function handleRetellWebhook(req: Request, res: Response) {
  const { event, call } = req.body as RetellWebhookEvent;
  const benchId = (call.metadata?.bench_id as string | undefined) ?? null;

  switch (event) {
    case "call_started": {
      console.log(`📞 [retell ${call.call_id}] iniciada → ${call.to_number}`);
      tapEvent({
        provider: "retell",
        event: "call_started",
        callId: call.call_id,
        benchId,
        startedAtMs: call.start_timestamp ?? Date.now(),
      });
      break;
    }

    case "call_ended": {
      console.log(
        `🔚 [retell ${call.call_id}] terminada. dur=${call.duration_ms}ms motivo=${call.disconnection_reason}`,
      );
      tapEvent({
        provider: "retell",
        event: "call_ended",
        callId: call.call_id,
        benchId,
        startedAtMs: call.start_timestamp,
        endedAtMs: call.end_timestamp,
        durationMs: call.duration_ms,
      });
      break;
    }

    case "call_analyzed": {
      // Sacamos el primer turno del agente con timestamp más temprano.
      const firstAgentTurn = call.transcript_object?.find((t) => t.role === "agent");
      const firstAgentWord = firstAgentTurn?.words?.[0];
      const ttfaSeconds = firstAgentWord?.start; // segundos desde call_started
      console.log(
        `🧠 [retell ${call.call_id}] analizada. coste=$${call.call_cost?.combined_cost?.toFixed(4) ?? "?"} ttfa=${ttfaSeconds ?? "?"}s`,
      );
      tapEvent({
        provider: "retell",
        event: "call_analyzed",
        callId: call.call_id,
        benchId,
        ttfaMs: ttfaSeconds != null ? Math.round(ttfaSeconds * 1000) : null,
        durationSec: call.call_cost?.total_duration_seconds,
        costUsd: call.call_cost?.combined_cost,
        productCosts: call.call_cost?.product_costs,
      });
      break;
    }
  }

  res.status(200).json({ ok: true });
}
