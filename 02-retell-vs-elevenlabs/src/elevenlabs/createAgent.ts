// Crea el agente en ElevenLabs Conversational AI.
// Ejecutar una sola vez:  npm run elevenlabs:create-agent
// Imprime el agent_id; cópialo a .env como ELEVENLABS_AGENT_ID.
//
// Notas DX (a tener en cuenta para el README comparativo):
//   - ElevenLabs Conv AI hace el agente; la TELEFONÍA la pone Twilio. Tienes que
//     comprar el número en Twilio e importarlo desde el dashboard de ElevenLabs
//     Conv AI antes de poder llamar (ELEVENLABS_PHONE_NUMBER_ID en .env).
//   - El SDK oficial es @elevenlabs/elevenlabs-js. Cubre create/update agent y
//     listas de voces; las rutas más nuevas (Twilio outbound) se llaman vía
//     fetch directo, ya que la cobertura del SDK depende de la versión.

import "dotenv/config";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import {
  SYSTEM_PROMPT,
  FIRST_MESSAGE,
  SHARED_MODEL,
  ELEVENLABS_LUCIA_VOICE_ID,
} from "../prompt.js";

const apiKey = process.env.ELEVENLABS_API_KEY;
const webhookUrl = process.env.PUBLIC_WEBHOOK_URL;

if (!apiKey) throw new Error("Falta ELEVENLABS_API_KEY en .env");
if (!webhookUrl) throw new Error("Falta PUBLIC_WEBHOOK_URL en .env");
if (ELEVENLABS_LUCIA_VOICE_ID === "PUT_LUCIA_VOICE_ID_HERE") {
  console.warn(
    "⚠️  ELEVENLABS_LUCIA_VOICE_ID no está fijado. Saca el voice_id real de\n" +
      "    https://elevenlabs.io/app/voice-library, ponlo en tu .env como\n" +
      "    ELEVENLABS_LUCIA_VOICE_ID=xxx y vuelve a ejecutar.",
  );
}

const elevenlabs = new ElevenLabsClient({ apiKey });

async function main() {
  // ElevenLabs SDK expone conversationalAi.agents.create. La forma del payload
  // sigue la doc oficial: conversation_config con prompt + first_message + voz
  // + LLM, y platform_settings con webhook url.
  const agent = await elevenlabs.conversationalAi.agents.create({
    name: "HTT bench - Recordatorio ES (ElevenLabs)",
    conversationConfig: {
      agent: {
        prompt: {
          prompt: SYSTEM_PROMPT,
          llm: SHARED_MODEL,
        },
        firstMessage: FIRST_MESSAGE,
        language: "es",
        // Variables que sustituye en runtime con dynamic_variables.
        dynamicVariables: {
          dynamicVariablePlaceholders: {
            paciente: "PACIENTE",
            cita: "CITA",
            negocio: "NEGOCIO",
          },
        },
      },
      tts: {
        voiceId: ELEVENLABS_LUCIA_VOICE_ID,
        modelId: "eleven_turbo_v2_5",
        // Optimiza streaming → reduce TTFA en la fase de TTS.
        optimizeStreamingLatency: 3,
      },
      asr: {
        provider: "elevenlabs",
        quality: "high",
        userInputAudioFormat: "ulaw_8000", // formato Twilio
      },
      turn: {
        // 15s de silencio → cierra como pide el guion.
        turnTimeout: 15,
      },
    },
    platformSettings: {
      // El "post call webhook" es lo que vamos a captar para el bench.
      webhook: {
        url: `${webhookUrl}/webhooks/elevenlabs`,
      },
    },
  } as Parameters<typeof elevenlabs.conversationalAi.agents.create>[0]);

  console.log("\n✅ Agente ElevenLabs Conv AI creado.");
  console.log("Agent ID:  ", agent.agentId);
  console.log("\n👉 Copia esto a tu .env:\n");
  console.log(`ELEVENLABS_AGENT_ID=${agent.agentId}\n`);
  console.log("Recuerda importar tu número de Twilio en");
  console.log("  https://elevenlabs.io/app/conversational-ai/phone-numbers");
  console.log("y poner el agent_phone_number_id en ELEVENLABS_PHONE_NUMBER_ID.");
}

main().catch((err) => {
  console.error("Error creando el agente ElevenLabs Conv AI:", err);
  process.exit(1);
});
