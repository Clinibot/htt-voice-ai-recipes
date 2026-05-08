// Dispara una llamada saliente con ElevenLabs Conversational AI (vía Twilio).
//
// Uso:
//   npm run elevenlabs:call -- +34600000000 "María García" "martes 12 a las 10:30" "Clínica Sol" [bench-id]
//
// Notas DX:
//   - ElevenLabs Conv AI no tiene SBC propio; las llamadas salen por Twilio.
//   - El endpoint POST /v1/convai/twilio/outbound-call acepta:
//       - agent_id
//       - agent_phone_number_id (el id del número Twilio importado)
//       - to_number
//       - conversation_initiation_client_data.dynamic_variables (las {{var}} del prompt)
//       - conversation_initiation_client_data.conversation_config_override (overrides por llamada)
//   - Devuelve un conversation_id (no call_id) que es lo que verás en el webhook.

import "dotenv/config";

const apiKey = process.env.ELEVENLABS_API_KEY;
const agentId = process.env.ELEVENLABS_AGENT_ID;
const phoneNumberId = process.env.ELEVENLABS_PHONE_NUMBER_ID;

if (!apiKey) throw new Error("Falta ELEVENLABS_API_KEY en .env");
if (!agentId || agentId.startsWith("agent_replace")) {
  throw new Error("Falta ELEVENLABS_AGENT_ID en .env. Ejecuta `npm run elevenlabs:create-agent` primero.");
}
if (!phoneNumberId || phoneNumberId.startsWith("phn_replace")) {
  throw new Error("Falta ELEVENLABS_PHONE_NUMBER_ID en .env (importa el número de Twilio en el dashboard).");
}

const [, , toNumber, paciente, cita, negocio, benchId] = process.argv;

if (!toNumber || !paciente || !cita || !negocio) {
  console.error('Uso: npm run elevenlabs:call -- <numero> <paciente> <cita> <negocio> [bench-id]');
  process.exit(1);
}

async function main() {
  const resp = await fetch("https://api.elevenlabs.io/v1/convai/twilio/outbound-call", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "xi-api-key": apiKey!,
    },
    body: JSON.stringify({
      agent_id: agentId,
      agent_phone_number_id: phoneNumberId,
      to_number: toNumber,
      conversation_initiation_client_data: {
        dynamic_variables: { paciente, cita, negocio },
        // ElevenLabs no expone "metadata" libre como Retell. Metemos el bench_id
        // dentro de dynamic_variables — el post-call webhook nos lo devuelve y
        // lo usamos para agrupar.
      },
      // El bench_id va aparte como `client_data` (payload arbitrario disponible
      // en el webhook del post-call).
      // Si tu plan de Eleven Conv AI no soporta este campo, déjalo dentro de
      // dynamic_variables y ajusta src/bench/store.ts.
      client_data: { bench_id: benchId ?? `manual-${Date.now()}`, provider: "elevenlabs" },
    }),
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`ElevenLabs outbound-call falló (${resp.status}): ${err}`);
  }

  const body = (await resp.json()) as {
    conversation_id?: string;
    call_sid?: string;
    success?: boolean;
  };
  console.log("📞 Llamada ElevenLabs lanzada.");
  console.log("  conversation_id: ", body.conversation_id);
  console.log("  twilio call_sid: ", body.call_sid);
  console.log("  bench_id:        ", benchId ?? "(manual)");
}

main().catch((err) => {
  console.error("Error lanzando llamada ElevenLabs:", err);
  process.exit(1);
});
