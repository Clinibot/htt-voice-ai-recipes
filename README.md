# htt-voice-ai-recipes

Recetas pequeñas y reproducibles de **IA de voz para llamadas telefónicas**: outbound, inbound, recordatorios, triage, encuestas, follow-ups. Cada carpeta es una demo autocontenida, comentada en español, lista para clonar y probar.

Repo mantenido por la comunidad [IA al Teléfono](https://www.skool.com/ia-al-telefono).

## Demos

| # | Carpeta | Qué hace | Stack |
|---|---|---|---|
| 01 | [`01-recordatorio-cita`](./01-recordatorio-cita) | Llama al paciente, le lee la fecha de su cita y captura confirmación por DTMF o voz. | Retell + Node/TS |
| 02 | [`02-retell-vs-elevenlabs`](./02-retell-vs-elevenlabs) | Misma tarea outbound implementada en Retell **y** ElevenLabs Conversational AI, con harness reproducible para medir latencia y coste. | Retell + ElevenLabs ConvAI (+ Twilio) + Node/TS |
| 02-tips | [`02-latencia-tips`](./02-latencia-tips) | 7 trucos para bajar la latencia percibida en agentes de voz (snippets sueltos, no demo completa). | TS + bash |

## Posts / tutoriales

- [`posts/01-recordatorio.md`](./posts/01-recordatorio.md) — Tu primer bot de voz que llama y agenda en 30 minutos.
- [`posts/02-latencia.md`](./posts/02-latencia.md) — 7 trucos para bajar la latencia percibida en un agente de voz (acompañado por [`02-latencia-tips/`](./02-latencia-tips)).
- [`posts/skool/2026-05-08-retell-vs-elevenlabs.md`](./posts/skool/2026-05-08-retell-vs-elevenlabs.md) — Retell vs ElevenLabs Conv AI para outbound: comparativa con código y harness de medición (acompañado por [`02-retell-vs-elevenlabs/`](./02-retell-vs-elevenlabs)).
- [`posts/weekly/`](./posts/weekly) — digest semanal de novedades en voz AI para telefonía.

## Cómo usar este repo

1. Clona: `git clone https://github.com/htt-ai/htt-voice-ai-recipes.git`
2. Entra en la demo que te interese (cada una tiene su README con setup específico).
3. Copia `.env.example` a `.env` y rellena tus claves.
4. Sigue los pasos del README de la demo.

## Filosofía

- **Pequeño y copy-pasteable.** Cada demo cabe en la cabeza en 10 minutos.
- **Comentado en español.** Para que cualquiera de la comunidad pueda adaptarlo.
- **Sin claves reales en el repo.** Solo `.env.example` con placeholders.
- **Costes y latencia documentados.** Para que sepas qué esperar antes de llamar a producción.

## Contribuir

¿Tienes una receta? Abre un PR o cuéntalo en el [Skool](https://www.skool.com/ia-al-telefono). Pedimos:

- Una carpeta numerada (`02-...`, `03-...`).
- README en ES con setup, costes aproximados y limitaciones conocidas.
- `.env.example` con placeholders.
- Sin secretos commiteados.

## Licencia

MIT — usa, copia y modifica. Atribución agradecida pero no obligatoria.
