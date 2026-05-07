// Webhook handler para Vapi. Vapi manda un solo POST con `message.type` que
// distingue: status-update, end-of-call-report, speech-update, transcript, etc.
//
// Para el bench medimos:
//   T0 = startedAt en el payload de la llamada (descolgado)
//   T1 = primer speech-update con role="assistant" + status="started"
//        → primera muestra de audio del bot
//
// El resumen final (end-of-call-report) trae costes desglosados (`cost`,
// `costBreakdown`) y la duración real, que también guardamos.

import type { Request, Response } from "express";
import { tapEvent } from "../bench/store.js";

type VapiServerMessage = {
  message: {
    type: string;
    timestamp?: number;
    call?: {
      id: string;
      startedAt?: string;
      endedAt?: string;
      assistantOverrides?: { metadata?: Record<string, unknown> };
    };
    // status-update
    status?: string;
    // end-of-call-report
    endedReason?: string;
    durationSeconds?: number;
    cost?: number;
    costBreakdown?: Record<string, number>;
    transcript?: string;
    summary?: string;
    // speech-update
    role?: "assistant" | "user";
    // "started" | "stopped"
    // (Vapi v2 lo expone como `status` dentro del mensaje speech-update)
  };
};

export async function handleVapiWebhook(req: Request, res: Response) {
  const { message } = req.body as VapiServerMessage;
  const call = message.call;
  const callId = call?.id ?? "unknown";
  const benchId = (call?.assistantOverrides?.metadata?.bench_id as string | undefined) ?? null;
  const nowMs = message.timestamp ?? Date.now();

  switch (message.type) {
    case "status-update": {
      // Vapi emite "in-progress" cuando el callee descuelga.
      if (message.status === "in-progress") {
        console.log(`📞 [vapi ${callId}] descolgado`);
        tapEvent({
          provider: "vapi",
          event: "call_started",
          callId,
          benchId,
          startedAtMs: call?.startedAt ? new Date(call.startedAt).getTime() : nowMs,
        });
      } else {
        console.log(`ℹ️  [vapi ${callId}] status=${message.status}`);
      }
      break;
    }

    case "speech-update": {
      // El primer speech-update con role="assistant" + status=started es nuestra T1.
      const status = (message as unknown as { status?: string }).status;
      if (message.role === "assistant" && status === "started") {
        tapEvent({
          provider: "vapi",
          event: "agent_first_speech",
          callId,
          benchId,
          firstAudioAtMs: nowMs,
        });
      }
      break;
    }

    case "end-of-call-report": {
      console.log(
        `🔚 [vapi ${callId}] terminada. dur=${message.durationSeconds}s coste=$${message.cost?.toFixed(4) ?? "?"} motivo=${message.endedReason}`,
      );
      tapEvent({
        provider: "vapi",
        event: "call_ended",
        callId,
        benchId,
        startedAtMs: call?.startedAt ? new Date(call.startedAt).getTime() : undefined,
        endedAtMs: call?.endedAt ? new Date(call.endedAt).getTime() : nowMs,
        durationSec: message.durationSeconds,
        costUsd: message.cost,
        costBreakdown: message.costBreakdown,
      });
      break;
    }

    // El resto de tipos (transcript en streaming, function-call, etc.) no nos
    // hacen falta para el bench. Los ignoramos a propósito para no inflar logs.
    default:
      break;
  }

  res.status(200).json({ ok: true });
}
