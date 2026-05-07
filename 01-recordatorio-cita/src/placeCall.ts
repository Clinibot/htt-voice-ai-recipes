// Dispara una llamada saliente.
//
// Uso:
//   npm run call -- +34600000000 "María García" "martes 12 de mayo a las 10:30" "Clínica Sol"
//
// Argumentos posicionales:
//   1) número del paciente en formato E.164
//   2) nombre del paciente
//   3) descripción de la cita en lenguaje natural
//   4) nombre del negocio

import "dotenv/config";
import Retell from "retell-sdk";

const apiKey = process.env.RETELL_API_KEY;
const fromNumber = process.env.RETELL_FROM_NUMBER;
const agentId = process.env.RETELL_AGENT_ID;

if (!apiKey) throw new Error("Falta RETELL_API_KEY en .env");
if (!fromNumber) throw new Error("Falta RETELL_FROM_NUMBER en .env");
if (!agentId || agentId.startsWith("agent_replace")) {
  throw new Error("Falta RETELL_AGENT_ID en .env. Ejecuta primero `npm run create-agent`.");
}

const [, , toNumber, paciente, cita, negocio] = process.argv;

if (!toNumber || !paciente || !cita || !negocio) {
  console.error("Uso: npm run call -- <numero> <paciente> <cita> <negocio>");
  console.error('Ej:  npm run call -- +34600000000 "María" "martes 12 a las 10:30" "Clínica Sol"');
  process.exit(1);
}

const retell = new Retell({ apiKey });

async function main() {
  const call = await retell.call.createPhoneCall({
    from_number: fromNumber!,
    to_number: toNumber,
    override_agent_id: agentId,
    // Estas variables se sustituyen en el prompt y en el begin_message del agente.
    retell_llm_dynamic_variables: {
      paciente,
      cita,
      negocio,
    },
    metadata: {
      // Métete aquí lo que quieras que vuelva en el webhook (id de cita en tu CRM, etc.).
      paciente_nombre: paciente,
      cita_descripcion: cita,
    },
  });

  console.log("📞 Llamada lanzada:");
  console.log("  call_id:       ", call.call_id);
  console.log("  to:            ", toNumber);
  console.log("  agent:         ", agentId);
  console.log("\nEl resultado llegará a tu webhook cuando termine la llamada.");
}

main().catch((err) => {
  console.error("Error lanzando la llamada:", err);
  process.exit(1);
});
