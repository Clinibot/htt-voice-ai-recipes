// Dispara una llamada saliente con Vapi.
//
// Uso:
//   npm run vapi:call -- +34600000000 "María García" "martes 12 a las 10:30" "Clínica Sol" [bench-id]

import "dotenv/config";
import { VapiClient } from "@vapi-ai/server-sdk";

const apiKey = process.env.VAPI_API_KEY;
const phoneNumberId = process.env.VAPI_PHONE_NUMBER_ID;
const assistantId = process.env.VAPI_ASSISTANT_ID;

if (!apiKey) throw new Error("Falta VAPI_API_KEY en .env");
if (!phoneNumberId || phoneNumberId.startsWith("phn_replace")) {
  throw new Error("Falta VAPI_PHONE_NUMBER_ID en .env (ID del número en dashboard.vapi.ai/phone-numbers).");
}
if (!assistantId || assistantId.startsWith("asst_replace")) {
  throw new Error("Falta VAPI_ASSISTANT_ID en .env. Ejecuta `npm run vapi:create-assistant` primero.");
}

const [, , toNumber, paciente, cita, negocio, benchId] = process.argv;

if (!toNumber || !paciente || !cita || !negocio) {
  console.error('Uso: npm run vapi:call -- <numero> <paciente> <cita> <negocio> [bench-id]');
  process.exit(1);
}

const vapi = new VapiClient({ token: apiKey });

async function main() {
  const call = await vapi.calls.create({
    phoneNumberId,
    assistantId,
    customer: { number: toNumber },
    // Variables que reemplazan {{paciente}}, {{cita}}, {{negocio}} en el prompt.
    assistantOverrides: {
      variableValues: { paciente, cita, negocio },
      metadata: {
        bench_id: benchId ?? `manual-${Date.now()}`,
        provider: "vapi",
        paciente_nombre: paciente,
        cita_descripcion: cita,
      },
    },
  });

  console.log("📞 Llamada Vapi lanzada.");
  console.log("  call id:  ", call.id);
  console.log("  bench_id: ", benchId ?? "(manual)");
}

main().catch((err) => {
  console.error("Error lanzando llamada Vapi:", err);
  process.exit(1);
});
