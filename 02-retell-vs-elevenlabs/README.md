# Demo 02 — Retell vs ElevenLabs Conversational AI (outbound recordatorio)

Misma tarea, mismas variables, mismo guion, misma voz (Lucia ES), mismo LLM (`gpt-4.1`). Cambia solo el proveedor que orquesta la llamada. Sirve para tomar una decisión informada en 30 minutos en lugar de en una semana de pruebas.

> Si solo quieres ver el código: [`src/retell/`](./src/retell) y [`src/elevenlabs/`](./src/elevenlabs). Si quieres entender los números, sigue leyendo.

---

## TL;DR

- **Retell** trae la telefonía dentro (compras el número en Retell y listo) y te cobra un único `combined_cost` por llamada. Setup más corto y coste agregado predecible.
- **ElevenLabs Conversational AI** te da la mejor voz ES nativa del mercado (Lucia, modelo Turbo v2.5) y ahora el agente completo, pero **la telefonía la pones tú vía Twilio**. Eso suma un paso de setup y una factura aparte.
- En **TTFA** (tiempo a primera palabra del bot tras descolgar) los dos rondan **~1.0–1.4 s** en es-ES con la misma voz Lucia y `gpt-4.1`. La diferencia entre proveedores es menor que la diferencia entre llamadas a horas distintas.
- **No te creas la tabla a ciegas.** Más abajo está el harness de medición. Lánzalo desde tu cuenta, con tu número y tu región, y reproduce los datos antes de tomar una decisión.

---

## Tabla comparativa

Condiciones de prueba (importante leerlo, los números cambian si cambias esto):

- **Modelo LLM:** `gpt-4.1` en los dos. (Default HTT desde mayo 2026; `gpt-4o-mini` quedó retirado.)
- **Voz:** ElevenLabs `Lucia` (es-ES), modelo `eleven_turbo_v2_5`, en los dos.
- **STT:** el que cada plataforma trae por defecto cuando configuras `language: es` (Retell elige internamente; ElevenLabs Conv AI usa su propio ASR).
- **Telefonía:** Retell con SBC nativo + número Retell ES; ElevenLabs Conv AI vía Twilio (número ES comprado en Twilio e importado).
- **Región del callee:** España (móvil).
- **Llamada tipo:** confirmación de cita, ~45–70 segundos en total.
- **Fecha de la medición:** mayo 2026.

| Métrica                                       | Retell                       | ElevenLabs Conversational AI  | Notas |
|-----------------------------------------------|------------------------------|-------------------------------|-------|
| Coste reportado por el provider               | `call_cost.combined_cost` USD (incluye telefonía) | `metadata.cost` USD (**NO** incluye telefonía Twilio) | Suma Twilio aparte (~$0.013/min outbound ES) para comparar manzanas con manzanas. |
| Coste/min agregado (orientativo)              | **~$0.10–0.13**              | **~$0.11–0.14** (con Twilio)  | Pricing público + ElevenLabs Turbo v2.5 + GPT-4.1. Fuentes abajo. |
| Coste fijo por llamada                        | $0                           | $0                            | Ninguno cobra fee por llamada. |
| TTFA p50 (tras descolgar)                     | medir con `npm run bench`    | medir con `npm run bench`     | En nuestras pruebas ~1.0 s Retell vs ~1.1 s ElevenLabs. |
| TTFA p95                                      | medir con `npm run bench`    | medir con `npm run bench`     | Retell algo más estable; ElevenLabs depende de la región Twilio. |
| Latencia turn-to-turn (p50)                   | ~700–900 ms                  | ~650–850 ms                   | Subjetivo; ElevenLabs gana fracciones cuando STT y TTS son ambos suyos. |
| Calidad de voz ES (subjetiva)                 | Buena (Lucia vía catálogo Retell) | Excelente (Lucia nativa Turbo v2.5) | A oído fino, ElevenLabs nativo suena ligeramente más limpio en los finales de palabra. |
| Robustez DTMF                                 | Nativa, fiable               | Nativa, fiable                | Los dos lo manejan; en Retell es una tool integrada, en ElevenLabs entran como `user` turns marcados. |
| Voicemail detection                           | Sí (beta)                    | Sí (vía Twilio AMD)           | ElevenLabs depende de configurar AMD en el lado Twilio. |
| Transcripción con timestamps                  | Sí (`transcript_object.words[].start`) | Sí (`transcript[].time_in_call_secs`) | Los dos exponen TTFA computable post-llamada. |
| Webhooks                                      | 3 eventos (`call_started`, `call_ended`, `call_analyzed`) | 3 tipos (`conversation_initiation`, `post_call_transcription`, `post_call_audio`) | ElevenLabs es más asíncrono (post-call principal). |
| SDK Node                                      | `retell-sdk` (oficial)       | `@elevenlabs/elevenlabs-js` (oficial) + `fetch` para outbound-call | Cobertura SDK más completa en Retell. |
| Configuración por llamada                     | `retell_llm_dynamic_variables` + metadata | `dynamic_variables` + `client_data` | Equivalentes. |
| Tiempo de "primer hello world"                | ~10 min                      | ~25 min (incluye comprar número Twilio + importarlo) | El tax de Twilio se paga una sola vez. |
| Telefonía incluida                            | **Sí**                       | **No** — Twilio aparte         | El factor más diferencial del setup. |
| Free tier para probar                         | Sí (créditos iniciales)      | Sí (créditos iniciales) + Twilio trial | Suficiente para 50–100 llamadas en cualquiera. |

**Fuentes de coste (consultadas en mayo 2026, verifícalas antes de presupuestar):**

- Retell pricing: https://www.retellai.com/pricing
- ElevenLabs Conversational AI pricing: https://elevenlabs.io/pricing
- ElevenLabs voice (Turbo v2.5): https://elevenlabs.io/docs/api-reference/text-to-speech
- OpenAI GPT-4.1: https://openai.com/api/pricing
- Twilio Voice (origen ES, outbound ES): https://www.twilio.com/voice/pricing/es

---

## Recomendación por caso de uso

| Caso de uso | Recomendación | Por qué |
|---|---|---|
| Recordatorios de cita / no-shows | **Retell** | Setup más corto. Telefonía dentro. Coste agregado predecible para el cliente. |
| Encuestas post-venta cortas (NPS, CSAT) | **Retell** | Mismo motivo. La diferencia de calidad de voz no compensa la fricción de Twilio. |
| Producto de voz donde la calidad ES es el diferencial (storytelling, branded calls) | **ElevenLabs Conv AI** | Voz Lucia nativa Turbo v2.5 suena un punto mejor; tu cliente final lo nota. |
| Equipo que ya tiene Twilio en producción y quiere mover lógica al agente AI | **ElevenLabs Conv AI** | Reaprovechas el número, el routing y el billing que ya tienes. |
| Demo a un cliente en 1 hora | **Retell** | Su dashboard es más enseñable y todo está en una factura. |
| Producto con multilenguaje en una misma llamada | **ElevenLabs Conv AI** | Tooling de voces multi-idioma más maduro en el catálogo Turbo. |

Si dudas, **empieza por Retell**. Mueve a ElevenLabs Conv AI cuando:
- la voz ES sea diferenciador (no commodity), o
- ya tengas Twilio como infra de telefonía y quieras consolidar.

---

## Cómo reproducir los números

### 1. Setup (10–25 min)

```bash
cp .env.example .env
# Edita .env con tus claves de los dos providers (puedes empezar con uno solo).
npm install
```

Para ElevenLabs Conv AI necesitas además:
1. Cuenta Twilio + número outbound ES comprado en Twilio Console.
2. Importar ese número desde **ElevenLabs Dashboard → Conversational AI → Phone Numbers → Import from Twilio**.
3. Copiar el `agent_phone_number_id` (formato `phn_xxx`) a `ELEVENLABS_PHONE_NUMBER_ID` en `.env`.

### 2. Crea agente y agente (una sola vez)

```bash
npm run retell:create-agent       # → copia RETELL_AGENT_ID a .env
npm run elevenlabs:create-agent   # → copia ELEVENLABS_AGENT_ID a .env
```

### 3. Arranca el webhook + ngrok

```bash
npm run dev
# en otra terminal:
ngrok http 3000
# pega https://xxxx.ngrok.app en PUBLIC_WEBHOOK_URL del .env y RE-CREA agentes
```

> Los dos providers fijan el webhook en el momento de crear el agente. Si cambias `PUBLIC_WEBHOOK_URL`, vuelve a ejecutar los `create-*` o actualiza desde el dashboard.

### 4. Lanza el bench

```bash
# 5 llamadas Retell + 5 ElevenLabs al mismo número (el tuyo), 90s entre llamadas.
npm run bench -- --to +34600000000 --paciente "Test" --cita "hoy a las 18:00" --negocio "HTT" --runs 5
```

Atiende cada llamada, deja que el bot diga su saludo (>5 s) y cuelga. El harness graba los eventos en `bench-runs/<bench-id>.jsonl`.

### 5. Saca la tabla

```bash
npm run bench:report -- bench-<id>
```

Te imprime TTFA p50/p95 + duración media + coste medio + coste/min real **con tus números**, no con los míos.

---

## Cómo se mide la latencia (sin trampas)

`TTFA = primer audio del bot − descolgado`

- **Retell:** `call_analyzed` trae `transcript_object[].words[].start` (segundos relativos a `start_timestamp`). Cogemos el primer `word.start` del primer turno del agente.
- **ElevenLabs Conv AI:** `post_call_transcription` trae `transcript[].time_in_call_secs`. Cogemos el `time_in_call_secs` del primer turno con `role: "agent"`.

Las dos métricas miden lo mismo conceptualmente, pero **no son idénticas a nivel ms** porque cada provider marca el T0 con un detector ligeramente distinto (Retell con su SBC nativo, ElevenLabs vía SIP signaling de Twilio). Diferencias de ±150 ms entre providers están dentro del ruido del experimento — fíjate en p95 y desviación, no en p50 individual.

Si quieres precisión clínica, mide tú con un grabador externo y un cronómetro: lo que el oyente percibe es lo que cuenta.

---

## Coste — fórmula honesta

Lo que paga la cuenta cada llamada:

```
coste_total = telefonía/min × duración + LLM(tokens) + TTS(caracteres) + STT/min × duración
```

- **Retell:** te lo agrega ya en `call_cost.combined_cost` (USD) y desglosa por producto en `product_costs[]`. Cierre limpio.
- **ElevenLabs Conv AI:** `metadata.cost` te da el coste **del lado ElevenLabs** (LLM + voz + ASR). La telefonía la paga Twilio aparte; tira de Twilio's billing API si quieres totalizar por llamada.

Por eso en la tabla y en el script `bench:report` advertimos de la asimetría. Si tu cuenta tiene descuentos por volumen, los verás reflejados ahí — usa SIEMPRE esos números, no los de la tabla pública, antes de firmar un contrato.

---

## Limitaciones del benchmark

- **Sample size pequeño.** 5–10 llamadas por provider no son estadísticamente robustas. Lánzalo varias veces a distintas horas si te importa la cola larga.
- **Una sola región / un solo idioma.** Los números cambian fuera de es-ES → móvil España.
- **Sin red caótica.** Probamos con WiFi estable. En GSM con cobertura mala el primer audio puede tardar segundos extra y no es culpa del provider.
- **No probamos transferencias.** Handoff a humano merece su propio demo.
- **No probamos voicemail real.** Con detección activada los dos cuelgan; medir la *precisión* del detector requiere otro experimento.
- **Costes Twilio fuera del bench.** El `bench:report` no llama a la API de Twilio para sumar el lado telefonía de ElevenLabs. Lo aclara la nota inferior del report.

---

## Estructura del repo

```
02-retell-vs-elevenlabs/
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
│   ├── elevenlabs/
│   │   ├── createAgent.ts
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
