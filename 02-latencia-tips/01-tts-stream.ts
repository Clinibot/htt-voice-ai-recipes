// 01 — TTS streaming con ElevenLabs para Twilio Media Streams
// Ahorro: −800 a −1200 ms de TTFB de audio.
//
// Uso:
//   for await (const chunk of speakStream("Hola, soy la asistente.")) {
//     twilioMediaStream.write(chunk); // PCM µ-law 8 kHz, listo para Twilio
//   }

import { ElevenLabsClient } from "elevenlabs";

const eleven = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY! });

export async function* speakStream(text: string, voiceId = "EXAVITQu4vr4xnSDxMaL") {
  const stream = await eleven.textToSpeech.convertAsStream(voiceId, {
    text,
    model_id: "eleven_turbo_v2_5",
    output_format: "ulaw_8000",
    optimize_streaming_latency: 4,
    voice_settings: { stability: 0.5, similarity_boost: 0.75 },
  });
  for await (const chunk of stream) yield chunk as Uint8Array;
}
