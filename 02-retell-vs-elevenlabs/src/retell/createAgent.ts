// Crea el agente Retell equivalente al de ElevenLabs.
// Ejecutar una sola vez:  npm run retell:create-agent
// Imprime el agent_id; cópialo a .env como RETELL_AGENT_ID.

import "dotenv/config";
import Retell from "retell-sdk";
import { SYSTEM_PROMPT, FIRST_MESSAGE, SHARED_MODEL, RETELL_VOICE_ID } from "../prompt.js";

const apiKey = process.env.RETELL_API_KEY;
const webhookUrl = process.env.PUBLIC_WEBHOOK_URL;

if (!apiKey) throw new Error("Falta RETELL_API_KEY en .env");
if (!webhookUrl) throw new Error("Falta PUBLIC_WEBHOOK_URL en .env");

const retell = new Retell({ apiKey });

async function main() {
  const llm = await retell.llm.create({
    model: SHARED_MODEL,
    general_prompt: SYSTEM_PROMPT,
    begin_message: FIRST_MESSAGE,
    general_tools: [
      { type: "end_call", name: "end_call", description: "Termina la llamada cuando el flujo ha concluido." },
    ],
  });

  const agent = await retell.agent.create({
    response_engine: { type: "retell-llm", llm_id: llm.llm_id },
    agent_name: "HTT bench - Recordatorio ES (Retell)",
    voice_id: RETELL_VOICE_ID,
    language: "es-ES",
    webhook_url: `${webhookUrl}/webhooks/retell`,
    voicemail_option: { action: { type: "hangup" } },
    interruption_sensitivity: 0.7,
    enable_backchannel: true,
    backchannel_frequency: 0.6,
  });

  console.log("\n✅ Agente Retell creado.");
  console.log("LLM ID:    ", llm.llm_id);
  console.log("Agent ID:  ", agent.agent_id);
  console.log("\n👉 Copia esto a tu .env:\n");
  console.log(`RETELL_AGENT_ID=${agent.agent_id}\n`);
}

main().catch((err) => {
  console.error("Error creando el agente Retell:", err);
  process.exit(1);
});
