// Handlers de los webhooks de Retell.
//
// Retell envía tres tipos de evento al webhook del agente:
//   - call_started   — la llamada acaba de conectar
//   - call_ended     — la llamada terminó (recibes duración, motivo de fin, etc.)
//   - call_analyzed  — análisis post-llamada (transcript, sentiment, custom_analysis)
//
// El "tool" custom registrar_resultado lo invoca el LLM cuando el agente decide
// guardar el desenlace (confirmed / cancelled / needs_human).

import type { Request, Response } from "express";
// import crypto from "node:crypto";  // descomentar para verificar la firma

type RetellWebhookEvent = {
  event: "call_started" | "call_ended" | "call_analyzed";
  call: {
    call_id: string;
    agent_id: string;
    from_number?: string;
    to_number?: string;
    call_status?: string;
    disconnection_reason?: string;
    duration_ms?: number;
    transcript?: string;
    metadata?: Record<string, unknown>;
    call_analysis?: {
      call_summary?: string;
      user_sentiment?: string;
      call_successful?: boolean;
      custom_analysis_data?: Record<string, unknown>;
    };
  };
};

export async function handleRetellWebhook(req: Request, res: Response) {
  // Producción: descomenta esto para verificar la firma con tu RETELL_API_KEY.
  // const signature = req.header("x-retell-signature") ?? "";
  // const expected = crypto
  //   .createHmac("sha256", process.env.RETELL_API_KEY!)
  //   .update(JSON.stringify(req.body))
  //   .digest("hex");
  // if (signature !== expected) return res.status(401).send("bad signature");

  const body = req.body as RetellWebhookEvent;
  const { event, call } = body;

  switch (event) {
    case "call_started":
      console.log(`📞 [${call.call_id}] Llamada iniciada → ${call.to_number}`);
      break;

    case "call_ended":
      console.log(
        `🔚 [${call.call_id}] Llamada terminada. Duración=${call.duration_ms}ms, motivo=${call.disconnection_reason}`,
      );
      break;

    case "call_analyzed":
      console.log(`🧠 [${call.call_id}] Análisis post-llamada:`);
      console.log("   resumen:    ", call.call_analysis?.call_summary);
      console.log("   sentiment:  ", call.call_analysis?.user_sentiment);
      console.log("   éxito:      ", call.call_analysis?.call_successful);
      // TODO: aquí persistirías la transcripción y el análisis en tu base de datos.
      break;
  }

  res.status(200).json({ ok: true });
}

// El LLM llama a este endpoint vía la tool "registrar_resultado".
// Retell hace POST con: { name, args, call }
export async function handleRegistrarResultado(req: Request, res: Response) {
  const { args, call } = req.body as {
    name: string;
    args: { status: "confirmed" | "cancelled" | "needs_human"; wantsReschedule?: boolean };
    call: { call_id: string; metadata?: Record<string, unknown> };
  };

  console.log(`✅ [${call.call_id}] Resultado registrado:`, args);
  console.log(`   metadata:`, call.metadata);

  // TODO: aquí actualizarías tu CRM / Google Sheets / Supabase / Cal.com con el resultado.
  //   - confirmed       → marcar cita como confirmada
  //   - cancelled       → liberar el hueco; si wantsReschedule, encolar para reagendar
  //   - needs_human     → crear ticket en recepción

  // La respuesta vuelve al LLM como contexto. Manténla corta.
  res.status(200).json({ ok: true });
}
