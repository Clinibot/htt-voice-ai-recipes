// Crea el agente Retell vía API. Ejecutar una sola vez:
//   npm run create-agent
//
// Imprime el agent_id que tienes que copiar a .env como RETELL_AGENT_ID.

import "dotenv/config";
import Retell from "retell-sdk";
import { SYSTEM_PROMPT, FIRST_MESSAGE } from "./agentPrompt.js";

const apiKey = process.env.RETELL_API_KEY;
const webhookUrl = process.env.PUBLIC_WEBHOOK_URL;

if (!apiKey) throw new Error("Falta RETELL_API_KEY en .env");
if (!webhookUrl) throw new Error("Falta PUBLIC_WEBHOOK_URL en .env (URL pública de ngrok o Vercel)");

const retell = new Retell({ apiKey });

async function main() {
  // 1. Creamos el "LLM" (la lógica conversacional).
  //    Retell soporta el formato 'retell-llm' (su engine multi-prompt) o 'custom-llm' (tu endpoint).
  //    Aquí usamos retell-llm con un único state, que es lo más simple.
  const llm = await retell.llm.create({
    model: "gpt-4o-mini",
    general_prompt: SYSTEM_PROMPT,
    begin_message: FIRST_MESSAGE,
    general_tools: [
      {
        type: "end_call",
        name: "end_call",
        description: "Termina la llamada cuando el flujo ha concluido.",
      },
      {
        type: "custom",
        name: "registrar_resultado",
        description: "Registra el resultado de la llamada en el CRM.",
        url: `${webhookUrl}/tools/registrar-resultado`,
        speak_during_execution: false,
        speak_after_execution: false,
        parameters: {
          type: "object",
          properties: {
            status: {
              type: "string",
              enum: ["confirmed", "cancelled", "needs_human"],
              description: "Resultado de la conversación.",
            },
            wantsReschedule: {
              type: "boolean",
              description: "Si status es 'cancelled', si el paciente quiere que le llamen para reagendar.",
            },
          },
          required: ["status"],
        },
      },
    ],
  });

  // 2. Creamos el agente que envuelve al LLM.
  const agent = await retell.agent.create({
    response_engine: { type: "retell-llm", llm_id: llm.llm_id },
    agent_name: "Recordatorio de cita - ES",
    voice_id: "11labs-Lucia", // voz ES nativa de ElevenLabs en el catálogo de Retell
    language: "es-ES",
    webhook_url: `${webhookUrl}/webhooks/retell`,
    // Con esto evitamos que el bot empiece a hablar al contestador automático.
    voicemail_option: { action: { type: "hangup" } },
    // Buen punto medio entre coste y latencia.
    interruption_sensitivity: 0.7,
    enable_backchannel: true,
    backchannel_frequency: 0.6,
  });

  console.log("\n✅ Agente creado.\n");
  console.log("LLM ID:    ", llm.llm_id);
  console.log("Agent ID:  ", agent.agent_id);
  console.log("\n👉 Copia esto a tu .env:\n");
  console.log(`RETELL_AGENT_ID=${agent.agent_id}\n`);
}

main().catch((err) => {
  console.error("Error creando el agente:", err);
  process.exit(1);
});
