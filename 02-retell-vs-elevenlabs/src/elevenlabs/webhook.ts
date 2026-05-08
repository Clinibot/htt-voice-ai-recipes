// Webhook handler para ElevenLabs Conversational AI.
//
// ElevenLabs Conv AI emite tres familias de webhook:
//   - "conversation_initiation"   → al arrancar
//   - "post_call_transcription"   → tras colgar, con transcript completo y
//                                    métricas de latencia/coste por turno
//   - "post_call_audio"           → opcional, si activas grabación
//
// En la práctica, para el bench nos basta con `post_call_transcription`: trae
// `metadata.start_time_unix_secs`, `metadata.call_duration_secs` y un array de
// turnos con `time_in_call_secs`. De ahí derivamos T0/T1/duración/coste.
//
// El coste lo cobra ElevenLabs por minuto de conversación (`cost`); la
// telefonía corre de Twilio aparte y NO aparece en este payload.

import type { Request, Response } from "express";
import { tapEvent } from "../bench/store.js";

type ElevenLabsTurn = {
  role: "agent" | "user";
  message?: string;
  time_in_call_secs?: number;
};

type ElevenLabsConvAIWebhook = {
  type:
    | "conversation_initiation"
    | "post_call_transcription"
    | "post_call_audio";
  data?: {
    agent_id?: string;
    conversation_id?: string;
    status?: string;
    transcript?: ElevenLabsTurn[];
    metadata?: {
      start_time_unix_secs?: number;
      call_duration_secs?: number;
      cost?: number; // USD, lado ElevenLabs (sin telefonía Twilio)
      cost_breakdown?: Record<string, number>;
    };
    // El client_data que pasamos en placeCall vuelve aquí.
    client_data?: { bench_id?: string; provider?: string };
    conversation_initiation_client_data?: {
      dynamic_variables?: Record<string, string>;
      client_data?: { bench_id?: string };
    };
  };
};

export async function handleElevenLabsWebhook(req: Request, res: Response) {
  const body = req.body as ElevenLabsConvAIWebhook;
  const data = body.data ?? {};
  const conversationId = data.conversation_id ?? "unknown";
  const benchId =
    data.client_data?.bench_id ??
    data.conversation_initiation_client_data?.client_data?.bench_id ??
    null;

  switch (body.type) {
    case "conversation_initiation": {
      // Marca de inicio (no siempre llega antes de post_call_transcription
      // porque algunos planes solo emiten post-call). Si llega, lo tomamos
      // como T0 fiable.
      const startedAtMs = data.metadata?.start_time_unix_secs
        ? data.metadata.start_time_unix_secs * 1000
        : Date.now();
      console.log(`📞 [elevenlabs ${conversationId}] iniciada`);
      tapEvent({
        provider: "elevenlabs",
        event: "call_started",
        callId: conversationId,
        benchId,
        startedAtMs,
      });
      break;
    }

    case "post_call_transcription": {
      const startedAtMs = data.metadata?.start_time_unix_secs
        ? data.metadata.start_time_unix_secs * 1000
        : undefined;
      const durationSec = data.metadata?.call_duration_secs;
      const costUsd = data.metadata?.cost;

      // Primer turno del agente con timestamp → TTFA.
      const firstAgentTurn = data.transcript?.find((t) => t.role === "agent");
      const ttfaSeconds = firstAgentTurn?.time_in_call_secs;

      console.log(
        `🔚 [elevenlabs ${conversationId}] terminada. dur=${durationSec}s coste(EL)=$${costUsd?.toFixed(4) ?? "?"} ttfa=${ttfaSeconds ?? "?"}s`,
      );

      // Si no llegó el `conversation_initiation`, guardamos también un
      // call_started sintético para que el harness tenga T0.
      if (startedAtMs) {
        tapEvent({
          provider: "elevenlabs",
          event: "call_started",
          callId: conversationId,
          benchId,
          startedAtMs,
        });
      }

      tapEvent({
        provider: "elevenlabs",
        event: "call_analyzed",
        callId: conversationId,
        benchId,
        ttfaMs: ttfaSeconds != null ? Math.round(ttfaSeconds * 1000) : null,
        durationSec,
        costUsd,
        productCosts: data.metadata?.cost_breakdown,
      });
      break;
    }

    case "post_call_audio":
      // No nos hace falta para el bench.
      break;
  }

  res.status(200).json({ ok: true });
}
