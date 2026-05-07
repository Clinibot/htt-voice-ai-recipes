// 06 — FAQ cache: audio pre-renderizado para las preguntas más frecuentes.
// Ahorro: −1000 a −1500 ms en el 30–50% de los turnos. Y bajas la factura.
//
// Pre-paso (offline, una vez): genera los .ulaw con tu TTS de marca y guárdalos
// en disco/edge.
//
//   for faq, payload in FAQS.items():
//       audio = elevenlabs_tts(payload.text, output_format="ulaw_8000")
//       open(payload.audio_path, "wb").write(audio)

import { readFile } from "node:fs/promises";

type Faq = { audioPath: string; text: string };

const FAQS: Record<string, Faq> = {
  faq_horario: {
    audioPath: "audio/faq_horario.ulaw",
    text: "Estamos abiertos de lunes a viernes de 9 a 20 y los sábados de 10 a 14.",
  },
  faq_precio_revision: {
    audioPath: "audio/faq_precio_revision.ulaw",
    text: "La revisión cuesta 45 euros e incluye limpieza básica.",
  },
  faq_direccion: {
    audioPath: "audio/faq_direccion.ulaw",
    text: "Estamos en Calle Mayor 12, junto al metro Sol.",
  },
};

export async function tryServeFaq(intent: string) {
  const faq = FAQS[intent];
  if (!faq) return null;
  const audio = await readFile(faq.audioPath);
  return { audio, text: faq.text };
}
