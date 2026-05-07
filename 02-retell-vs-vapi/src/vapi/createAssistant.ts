// Crea el assistant de Vapi equivalente al agente Retell.
// Ejecutar una sola vez:  npm run vapi:create-assistant
// Copia el id que imprime a .env como VAPI_ASSISTANT_ID.

import "dotenv/config";
import { VapiClient } from "@vapi-ai/server-sdk";
import { SYSTEM_PROMPT, FIRST_MESSAGE, SHARED_MODEL } from "../prompt.js";

const apiKey = process.env.VAPI_API_KEY;
const webhookUrl = process.env.PUBLIC_WEBHOOK_URL;

if (!apiKey) throw new Error("Falta VAPI_API_KEY en .env");
if (!webhookUrl) throw new Error("Falta PUBLIC_WEBHOOK_URL en .env");

const vapi = new VapiClient({ token: apiKey });

async function main() {
  // Vapi: el "assistant" empaqueta model + voice + transcriber + serverUrl.
  // Mandamos el mismo prompt y modelo que en Retell para que la comparación sea limpia.
  const assistant = await vapi.assistants.create({
    name: "HTT bench - Recordatorio ES (Vapi)",
    firstMessage: FIRST_MESSAGE,
    // Hablamos primero — en outbound siempre conviene.
    firstMessageMode: "assistant-speaks-first",
    model: {
      provider: "openai",
      model: SHARED_MODEL,
      messages: [{ role: "system", content: SYSTEM_PROMPT }],
      // Vapi acepta variables {{paciente}} en el system y firstMessage si las pasas
      // por assistantOverrides.variableValues en call.create.
    },
    voice: {
      provider: "11labs",
      voiceId: "Lucia",
      model: "eleven_turbo_v2_5",
      // Streaming mejora time-to-first-audio en el lado TTS.
      optimizeStreamingLatency: 3,
    },
    transcriber: {
      provider: "deepgram",
      model: "nova-2",
      language: "es",
    },
    serverUrl: `${webhookUrl}/webhooks/vapi`,
    // Backchannels más naturales en español.
    backchannelingEnabled: true,
    // Cortar si parece buzón de voz (equivalente a voicemail_option de Retell).
    voicemailDetection: {
      provider: "twilio",
      enabled: true,
    },
    endCallFunctionEnabled: true,
    silenceTimeoutSeconds: 15,
    maxDurationSeconds: 180,
  });

  console.log("\n✅ Assistant Vapi creado.");
  console.log("Assistant ID:  ", assistant.id);
  console.log("\n👉 Copia esto a tu .env:\n");
  console.log(`VAPI_ASSISTANT_ID=${assistant.id}\n`);
}

main().catch((err) => {
  console.error("Error creando assistant Vapi:", err);
  process.exit(1);
});
