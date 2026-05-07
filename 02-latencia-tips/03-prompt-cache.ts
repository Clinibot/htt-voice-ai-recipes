// 03 — Prompt caching en Claude para que el system prompt no se "lea" cada turno
// Ahorro: −300 a −600 ms desde el segundo turno (y baja el coste por turno).
//
// Regla: marca como cache_control el bloque grande y estable (catálogo, ejemplos,
// políticas). El bloque pequeño con instrucciones cambiantes lo dejas sin marcar.

import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic();

const CATALOGO = `Servicios y precios:
- Revisión: 45 EUR (30 min)
- Limpieza profesional: 65 EUR (45 min)
- Empaste: 80 EUR (45 min)
- Endodoncia: desde 250 EUR (60 min)
- Ortodoncia infantil: presupuesto personalizado
Horarios:
- Lunes a viernes: 09:00–20:00
- Sábados: 10:00–14:00
- Domingos: cerrado
Política:
- Anulación gratuita si se avisa con 24h
- Aceptamos Sanitas, Adeslas y DKV
... (resto del catálogo, ~2-3k tokens)`;

export async function reply(messages: Anthropic.MessageParam[]) {
  return anthropic.messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 256,
    system: [
      {
        type: "text",
        text: "Eres la asistente de la Clínica X. Sé breve, cálida y profesional.",
      },
      {
        type: "text",
        text: CATALOGO,
        cache_control: { type: "ephemeral" }, // <- aquí está la magia
      },
    ],
    messages,
  });
}
