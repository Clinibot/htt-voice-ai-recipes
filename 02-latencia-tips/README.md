# Snippets — Latencia en agentes de voz

Acompaña al post [`posts/02-latencia.md`](../posts/02-latencia.md). Cada archivo es independiente y copiable.

| Archivo                | Truco del post                          | Lenguaje |
| ---------------------- | --------------------------------------- | -------- |
| `01-tts-stream.ts`     | 1. TTS streaming                        | TS       |
| `02-router-rapido.ts`  | 2. Modelo rápido para clasificar        | TS       |
| `03-prompt-cache.ts`   | 3. Prompt caching (Anthropic)           | TS       |
| `05-filler.ts`         | 5. Frase puente en paralelo             | TS       |
| `06-faq-cache.ts`      | 6. Audio pre-renderizado para FAQs      | TS       |
| `07-rtt-check.sh`      | 7. Medir RTT a dependencias             | bash     |

Trucos 4 (VAD) y 7 (regiones) son **configuración**, no código — viven en los JSON
del post (Retell agent settings, Vapi assistant config, Twilio region).

## Dependencias

```bash
npm i @anthropic-ai/sdk elevenlabs
```

## Variables de entorno

```bash
ANTHROPIC_API_KEY=sk-ant-...
ELEVENLABS_API_KEY=...
```

## Probar el router

```bash
npx tsx -e "import { routeIntent } from './02-router-rapido'; routeIntent('a qué hora cerráis los sábados').then(console.log)"
# -> faq_horario
```
