// Dispara una llamada saliente con Retell.
//
// Uso:
//   npm run retell:call -- +34600000000 "María García" "martes 12 a las 10:30" "Clínica Sol" [bench-id]
//
// El último argumento opcional `bench-id` se mete en metadata.bench_id para que
// el harness de medición pueda agrupar runs.

import "dotenv/config";
import Retell from "retell-sdk";

const apiKey = process.env.RETELL_API_KEY;
const fromNumber = process.env.RETELL_FROM_NUMBER;
const agentId = process.env.RETELL_AGENT_ID;

if (!apiKey) throw new Error("Falta RETELL_API_KEY en .env");
if (!fromNumber) throw new Error("Falta RETELL_FROM_NUMBER en .env");
if (!agentId || agentId.startsWith("agent_replace")) {
  throw new Error("Falta RETELL_AGENT_ID en .env. Ejecuta `npm run retell:create-agent` primero.");
}

const [, , toNumber, paciente, cita, negocio, benchId] = process.argv;

if (!toNumber || !paciente || !cita || !negocio) {
  console.error('Uso: npm run retell:call -- <numero> <paciente> <cita> <negocio> [bench-id]');
  process.exit(1);
}

const retell = new Retell({ apiKey });

async function main() {
  const call = await retell.call.createPhoneCall({
    from_number: fromNumber!,
    to_number: toNumber,
    override_agent_id: agentId,
    retell_llm_dynamic_variables: { paciente, cita, negocio },
    metadata: {
      bench_id: benchId ?? `manual-${Date.now()}`,
      provider: "retell",
      paciente_nombre: paciente,
      cita_descripcion: cita,
    },
  });

  console.log("📞 Llamada Retell lanzada.");
  console.log("  call_id:  ", call.call_id);
  console.log("  bench_id: ", benchId ?? "(manual)");
}

main().catch((err) => {
  console.error("Error lanzando llamada Retell:", err);
  process.exit(1);
});
