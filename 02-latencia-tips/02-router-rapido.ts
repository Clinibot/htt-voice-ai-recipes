// 02 — Router de intención con Haiku 4.5 (modelo rápido para clasificar)
// Ahorro: −400 a −800 ms en el 60% de los turnos que no necesitan razonar.
//
// Patrón: el router decide la rama. Solo "agendar_cita" / "otro" llaman al LLM caro.

import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic();

const ROUTER_SYSTEM = `Eres un router. Devuelve SOLO una de estas etiquetas (sin nada más):
- faq_horario
- faq_precio
- faq_direccion
- agendar_cita
- cancelar_cita
- transferir_humano
- otro`;

export type Intent =
  | "faq_horario"
  | "faq_precio"
  | "faq_direccion"
  | "agendar_cita"
  | "cancelar_cita"
  | "transferir_humano"
  | "otro";

export async function routeIntent(userText: string): Promise<Intent> {
  const r = await anthropic.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 16,
    system: ROUTER_SYSTEM,
    messages: [{ role: "user", content: userText }],
  });
  const label = (r.content[0] as { type: "text"; text: string }).text.trim() as Intent;
  return label;
}
