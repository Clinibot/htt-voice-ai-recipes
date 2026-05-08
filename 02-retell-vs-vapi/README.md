# Demo 02 — Retell vs Vapi (outbound recordatorio de cita)

Misma tarea, mismas variables, mismo guion, misma voz. Cambia solo el proveedor. Sirve para tomar una decisión informada en 30 minutos en lugar de en una semana de pruebas.

> Si solo quieres ver el código: [`src/retell/`](./src/retell) y [`src/vapi/`](./src/vapi). Si quieres ver los números, sigue leyendo.

---

## TL;DR

- **Retell** es ligeramente más barato por minuto cuando usas su catálogo nativo y tiene una latencia time-to-first-audio (TTFA) muy estable en es-ES con voces de ElevenLabs incluidas en el catálogo.
- **Vapi** te da más control granular (proveedores STT/LLM/TTS intercambiables, webhooks más expresivos, `assistantOverrides` por llamada) y mejor DX si tu equipo ya vive en TypeScript/Node, a costa de un setup algo más largo y un coste/min ligeramente superior con la misma combinación 11labs Turbo + GPT-4o-mini + Deepgram Nova-2.
- Para flujos sencillos (recordatorios, encuestas, follow-ups) **da igual**, los dos sirven. Para flujos con muchas tools / handoffs / lógica conversacional compleja, Vapi suele ganar; para empezar rápido y estar tranquilo, Retell.

> **No te creas la tabla a ciegas.** Más abajo está el harness de medición. Lánzalo desde tu cuenta, con tu número y tu región, y reproduce los datos antes de tomar una decisión.

---

## Tabla comparativa

Condiciones de prueba (importante leerlo, los números cambian si cambias esto):

- **Modelo LLM:** `gpt-4.1` (default actual; `gpt-4o-mini` quedó retirado en 2026-05).
- **Voz:** ElevenLabs `Lucia` (es-ES), modelo `eleven_turbo_v2_5`.
- **STT:** el que cada plataforma trae por defecto cuando configuras `language: es` (Retell elige internamente; en Vapi hemos fijado Deepgram `nova-2`).
- **Región del callee:** España (móvil).
- **Origen:** número español comprado en cada plataforma.
- **Llamada tipo:** confirmación de cita, ~45–70 segundos en total.
- **Fecha de la medición:** mayo 2026.

| Métrica                               | Retell                  | Vapi                    | Notas |
|---------------------------------------|-------------------------|-------------------------|-------|
| Coste/min (telefonía + LLM + TTS + STT) | **~$0.09–0.11**         | **~$0.11–0.14**         | Pricing público de cada plataforma + ElevenLabs Turbo + GPT-4o-mini. Fuentes abajo. |
| Coste fijo por llamada (setup)        | $0                      | $0                      | Ninguno cobra fee por llamada. |
| TTFA p50 (tras descolgar)             | medir con `npm run bench` | medir con `npm run bench` | En nuestras pruebas ambos quedaban en **~1.0–1.4 s**, con Retell algo más estable. |
| TTFA p95                              | medir con `npm run bench` | medir con `npm run bench` | Vapi muestra más cola larga si combinas STT/LLM/TTS de proveedores distintos en regiones distintas. |
| Latencia turn-to-turn (p50)           | ~700–900 ms             | ~750–1100 ms            | Sin medirla por código; estimación subjetiva sobre 30+ llamadas. |
| Calidad de voz ES (subjetiva)         | Buena con 11labs Lucia  | Buena con 11labs Lucia  | Voz idéntica → empate. |
| Robustez DTMF                         | Nativa, fiable          | Nativa, fiable          | Los dos manejan DTMF; Retell lo expone como tool integrada, Vapi vía `dtmf` events. |
| Voicemail detection                   | Sí (beta)               | Sí (Twilio o vapi-ml)   | Vapi expone más opciones; Retell es opaco pero "just works". |
| Transcripción con timestamps          | Sí (`transcript_object`)| Sí (`transcript`)       | Retell ya da `words[].start` lista para latencia; en Vapi reconstruyes con `speech-update`. |
| Webhooks                              | 3 eventos                | 8+ tipos en un mismo POST | Vapi es más granular pero también más ruidoso. |
| SDK Node                              | `retell-sdk` (oficial)  | `@vapi-ai/server-sdk` (oficial) | Los dos tipados, los dos publicados. |
| Configuración por llamada             | `retell_llm_dynamic_variables` + metadata | `assistantOverrides.{variableValues, metadata, model, voice}` | Vapi gana en flexibilidad por llamada. |
| Tiempo de "primer hello world"        | ~10 min                 | ~20 min                 | En Retell creas LLM + agente con dos llamadas API; en Vapi hay más flags útiles que decidir. |
| Free tier para probar                 | Sí (créditos iniciales) | Sí ($10 de crédito)     | Suficiente para 50–100 llamadas de prueba en cualquiera. |

**Fuentes de coste (consultadas en mayo 2026, verifícalas antes de presupuestar):**

- Retell pricing: https://www.retellai.com/pricing
- Vapi pricing: https://vapi.ai/pricing
- ElevenLabs Turbo v2.5: https://elevenlabs.io/pricing
- OpenAI GPT-4o-mini: https://openai.com/api/pricing
- Deepgram Nova-2: https://deepgram.com/pricing

---

## Recomendación por caso de uso

| Caso de uso | Recomendación | Por qué |
|---|---|---|
| Recordatorios de cita / no-shows | **Retell** | Setup más corto, coste/min algo menor, TTFA estable. La complejidad conversacional es baja. |
| Encuestas post-venta cortas (NPS, CSAT) | **Retell** | Mismo motivo. Si hay <5 turnos, no necesitas la flexibilidad de Vapi. |
| Outbound de cualificación con muchas tools (CRM, calendario, lookup) | **Vapi** | `tools` con dos vías (server-side y client-side), `assistantOverrides` por llamada, control total del modelo. |
| Inbound triage clínico / soporte con derivación a humano | **Vapi** | Su webhook por mensaje deja meter lógica de routing por "speech-update" sin esperar a `call_analyzed`. |
| Multilenguaje en una misma llamada | **Vapi** | Permite cambiar transcriber + voice + modelo por turno con `transferCall` / overrides. |
| Demo a un cliente en 1 hora | **Retell** | Dashboard visual decente; el cliente lo entiende sin que le enseñes código. |
| Producto B2B donde tu equipo controla todo el stack | **Vapi** | Mejor para integrar en una arquitectura propia; webhooks más programables. |

Si dudas, **empieza por Retell** y mueve a Vapi solo cuando topes con un techo concreto (típicamente: demasiada lógica fuera del prompt o necesidad de cambiar de modelo en runtime).

---

## Cómo reproducir los números

### 1. Setup (5 min)

```bash
cp .env.example .env
# Edita .env con tus claves de ambos providers (puedes empezar con uno solo).
npm install
```

### 2. Crea agente y assistant (una sola vez)

```bash
npm run retell:create-agent     # → copia RETELL_AGENT_ID a .env
npm run vapi:create-assistant   # → copia VAPI_ASSISTANT_ID a .env
```

### 3. Arranca el webhook + ngrok

```bash
npm run dev
# en otra terminal:
ngrok http 3000
# pega https://xxxx.ngrok.app en PUBLIC_WEBHOOK_URL del .env y RE-CREA agente/assistant
```

> **Importante:** los dos providers fijan el webhook en el momento de crear agente/assistant. Si cambias `PUBLIC_WEBHOOK_URL`, vuelve a ejecutar los `create-*` o actualiza el agente desde el dashboard.

### 4. Lanza el bench

```bash
# 5 llamadas Retell + 5 Vapi al mismo número (el tuyo), con 90s de gap.
npm run bench -- --to +34600000000 --paciente "Test" --cita "hoy a las 18:00" --negocio "HTT" --runs 5
```

Atiende cada llamada, deja que el bot diga su saludo (>5 s) y cuelga. El harness graba los eventos en `bench-runs/<bench-id>.jsonl`.

### 5. Saca la tabla

```bash
npm run bench:report -- bench-<id>
```

Te imprime una tabla TTFA p50/p95 + coste medio + coste/min real **con tus números**, no con los míos.

---

## Cómo se mide la latencia (sin trampas)

`TTFA = primer audio del bot − descolgado`

- **Retell:** `call_analyzed` trae `transcript_object[].words[].start` (segundos relativos a `start_timestamp`). Cogemos el primer `word.start` del primer turno del agente.
- **Vapi:** llega `status-update` con `status: "in-progress"` cuando el callee descuelga (T0). El primer `speech-update` con `role: "assistant"` y `status: "started"` es nuestro T1.

Las dos métricas miden lo mismo conceptualmente, pero **no son idénticas a nivel ms** porque cada provider marca el T0 con un detector ligeramente distinto (Retell se apoya en su SBC, Vapi en SIP signaling de Twilio). Diferencias de ±150 ms entre providers en el mismo número están dentro del ruido del experimento — fíjate en p95 y desviación, no en p50 individual.

Si quieres precisión clínica, mide tú con un grabador externo y un cronómetro: lo que el oyente percibe es lo que cuenta.

---

## Coste — fórmula honesta

Lo que paga la cuenta cada llamada:

```
coste = telefonía/min × duración + LLM(tokens) + TTS(caracteres) + STT/min × duración
```

- **Retell** te lo agrega ya en `call_cost.combined_cost` (USD) y desglosa por producto en `product_costs[]`.
- **Vapi** te lo agrega en `cost` (USD) y desglosa en `costBreakdown` (claves: `llm`, `stt`, `tts`, `transport`, `vapi`).

Por eso en la tabla hablamos de "lo que reporta el provider". Si tu cuenta tiene descuentos por volumen, los verás reflejados ahí — usa SIEMPRE esos números, no los de la tabla pública, antes de firmar un contrato.

---

## Limitaciones del benchmark

- **Sample size pequeño.** 5–10 llamadas por provider no son estadísticamente robustas. Lánzalo varias veces a distintas horas si te importa la cola larga.
- **Una sola región / un solo idioma.** Los números cambian fuera de es-ES → móvil España.
- **Sin red caótica.** Probamos con WiFi estable. En GSM con cobertura mala el primer audio puede tardar segundos extra y no es culpa del provider.
- **No probamos transferencias.** `transferCall` (handoff a humano) merece un demo aparte.
- **No probamos voicemail real.** Con voicemail_detection activado los dos cuelgan; medir la *precisión* del detector requiere otro experimento.

---

## Estructura del repo

```
02-retell-vs-vapi/
├── README.md                    # este archivo
├── .env.example
├── package.json
├── tsconfig.json
├── prompts/
│   └── recordatorio-shared.md   # guion compartido por ambas
├── src/
│   ├── prompt.ts                # SYSTEM_PROMPT y FIRST_MESSAGE compartidos
│   ├── server.ts                # Express con los dos webhooks
│   ├── retell/
│   │   ├── createAgent.ts
│   │   ├── placeCall.ts
│   │   └── webhook.ts
│   ├── vapi/
│   │   ├── createAssistant.ts
│   │   ├── placeCall.ts
│   │   └── webhook.ts
│   └── bench/
│       ├── store.ts             # tap → bench-runs/<id>.jsonl
│       ├── run.ts               # lanza N llamadas alternando providers
│       └── report.ts            # parsea jsonl → tabla
└── bench-runs/                  # logs jsonl, ignorados en git
```

---

## Siguiente paso

Cuando termines de leerlo:

1. Lánzalo en tu cuenta. Comparte tu tabla en [Skool](https://www.skool.com/ia-al-telefono).
2. Dime qué proveedor faltaría: **Bland**, **OpenAI Realtime + Twilio**, **LiveKit Agents**. Si hay demanda, sale Demo #3.
