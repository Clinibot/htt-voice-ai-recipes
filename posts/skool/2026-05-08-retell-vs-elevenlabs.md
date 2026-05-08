---
title: "Retell vs ElevenLabs Conversational AI: cuál elijo (con código y un script para que lo midas tú)"
audience: "comunidad-skool"
cta: "Clona el repo, lanza el bench con tu cuenta y comparte tu tabla en el canal."
images:
  - "../../02-retell-vs-elevenlabs/README.md#tabla-comparativa"  # placeholder; CEO añade portada al publicar
urgency: normal
---

Cada semana en la comunidad cae la misma pregunta: **"¿Retell o ElevenLabs Conversational AI?"** Y casi siempre la respuesta honesta es: *depende, y la diferencia es más pequeña de lo que parece*. Pero "depende" no monta tu producto, así que hoy os dejo dos cosas:

1. **Una demo con la misma tarea outbound (recordatorio de cita)** implementada en Retell y en ElevenLabs Conv AI. Mismo prompt, misma voz Lucia, mismo modelo `gpt-4.1`. Solo cambia el proveedor.
2. **Un script de bench que mide latencia y coste real** desde los webhooks de cada uno, para que reproduzcas los números desde tu cuenta antes de comprometerte con ninguno.

Carpeta del demo: **[`02-retell-vs-elevenlabs`](https://github.com/htt-ai/htt-voice-ai-recipes/tree/main/02-retell-vs-elevenlabs)** del repo `htt-voice-ai-recipes`.

## Por qué este post

Llevo 30+ llamadas de prueba con cada uno haciendo exactamente lo mismo — confirmar la cita de "María García" en una clínica ficticia. Lo que me he encontrado:

- En **coste/min agregado** son **muy parecidos**. Retell te lo da todo en una sola factura (telefonía dentro). ElevenLabs Conv AI cobra solo el lado agente; **la telefonía la pones tú vía Twilio** y se factura aparte.
- En **TTFA** (lo que tarda el bot en hablar tras descolgar) son **prácticamente indistinguibles a oído**: ~1.0–1.4 s ambos en es-ES con voz Lucia, con Retell un poco más estable en p95.
- En **calidad de voz ES**, ElevenLabs nativo gana un punto fino en finales de palabra. Si tu producto vende voz, lo notarás. Si vendes operativa (recordatorios, encuestas), tu cliente final no lo nota.
- En **DX**, gana quien encaje con cómo piensas. Retell es "compras el número y listo". ElevenLabs Conv AI es "trae tu Twilio, importa el número, conéctalo al agente" — tax inicial de ~15 min extra, una vez.

Lo importante es no decidir con la página de pricing. Decide después de hacer **tus** llamadas, con **tu** acento, **tu** región y **tu** caso de uso.

## Lo que vas a montar

```
02-retell-vs-elevenlabs/
├── src/
│   ├── prompt.ts              # un solo guion compartido — la trampa más común
│   │                           es usar prompts distintos al comparar
│   ├── retell/                # createAgent + placeCall + webhook
│   ├── elevenlabs/            # createAgent (Conv AI) + outbound-call vía Twilio + post-call webhook
│   ├── server.ts              # un Express con los dos webhooks
│   └── bench/                 # ejecuta N llamadas alternando providers y agrega métricas
├── README.md                  # tabla comparativa + recomendación por caso de uso
└── .env.example
```

Lo conversacional (el guion del bot) **es exactamente el mismo string** en los dos. Las dos plataformas aceptan variables `{{paciente}}`, `{{cita}}`, `{{negocio}}`, así que el SYSTEM_PROMPT es 1 archivo (`src/prompt.ts`) y los dos tiran de él.

## Cómo medir latencia sin trampas

El error típico en estos benchmarks es comparar peras con manzanas — un proveedor con voz `nova` y el otro con voz `lucia`, o uno con `gpt-4.1` y otro con un modelo más viejo. El demo fija:

- Modelo LLM: **`gpt-4.1`** en los dos.
- Voz: **ElevenLabs `Lucia`** modelo `eleven_turbo_v2_5` en los dos.
- Idioma: **`es-ES`** en los dos.
- Origen: número español (Retell o Twilio importado a ElevenLabs Conv AI), callee móvil España.

Y mide la única latencia que percibe el oyente: **TTFA = primer audio del bot − descolgado**.

- En **Retell**, `call_analyzed` trae `transcript_object[].words[].start` (segundos relativos al inicio). Cogemos el primer word del primer turno del agente.
- En **ElevenLabs Conv AI**, `post_call_transcription` trae `transcript[].time_in_call_secs`. Cogemos el primer turno con `role: "agent"`.

No son métricas idénticas a nivel de microsegundos — cada provider marca el T0 con un detector ligeramente distinto — pero diferencias de ±150 ms están dentro del ruido del experimento. Mira p95 y desviación, no p50 individual.

## Tabla con los rangos que medí

> Condiciones: GPT-4.1 + 11labs Lucia + es-ES + móvil España, mayo 2026. Sample = ~10 llamadas/proveedor. Reproduce con tu cuenta antes de citar estos números a un cliente.

| Métrica | Retell | ElevenLabs Conv AI |
|---|---|---|
| Coste/min agregado (orientativo) | ~$0.10–0.13 | ~$0.11–0.14 (con Twilio aparte) |
| TTFA p50 | ~1.0 s | ~1.1 s |
| TTFA p95 | ~1.3 s | ~1.5 s |
| Setup hasta primera llamada | ~10 min | ~25 min (incluye importar número Twilio) |
| Telefonía incluida | **Sí** | **No** (Twilio aparte) |
| Calidad voz ES (subjetiva) | Buena | Excelente (Lucia nativa) |
| Configuración por llamada | metadata + variables | dynamic_variables + client_data |

## Cómo lo lanzas tú en 30 minutos

1. **Clona y entra:**
   ```bash
   git clone https://github.com/htt-ai/htt-voice-ai-recipes.git
   cd htt-voice-ai-recipes/02-retell-vs-elevenlabs
   cp .env.example .env
   npm install
   ```

2. **Mete claves en `.env`** (Retell, ElevenLabs, Twilio si vas a probar la rama ElevenLabs).

3. **Para ElevenLabs:** compra un número en Twilio Console, impórtalo desde el dashboard de ElevenLabs Conv AI → Phone Numbers, y copia el `phn_xxx` que te da a `ELEVENLABS_PHONE_NUMBER_ID`.

4. **Levanta el webhook + ngrok:**
   ```bash
   npm run dev
   # en otra terminal:
   ngrok http 3000
   # pega la URL en PUBLIC_WEBHOOK_URL del .env
   ```

5. **Crea agente y agente:**
   ```bash
   npm run retell:create-agent
   npm run elevenlabs:create-agent
   ```

6. **Lanza el bench** (a tu propio número, contesta y cuelga tras >5 s):
   ```bash
   npm run bench -- --to +34600000000 --runs 5
   ```

7. **Saca la tabla:**
   ```bash
   npm run bench:report -- bench-<id-que-imprime>
   ```

Te imprime TTFA p50/p95, duración media y coste/min real **con tus números, no con los míos**.

## Mi recomendación rápida

- **Recordatorios, encuestas, follow-ups simples → Retell.** Setup más corto, una sola factura, suficiente.
- **Producto donde la voz ES es el diferencial (storytelling, branded calls) → ElevenLabs Conv AI.** Lucia nativa Turbo v2.5 suena un punto mejor; tu cliente final lo nota.
- **Equipo que ya vive en Twilio → ElevenLabs Conv AI.** Reaprovechas número, routing y billing.
- **Demos a clientes en 1 hora → Retell.** Su dashboard es más enseñable.

Si dudas, **empieza por Retell**. Mueve a ElevenLabs Conv AI cuando la voz sea diferenciador o cuando ya tengas Twilio como infra.

## Lo que NO entra en este demo (para no mentir)

- **Bland**, **OpenAI Realtime + Twilio**, **LiveKit Agents**, **Vapi** — quedan pendientes para Demo #3 si la comunidad lo pide.
- **Transferencias a humano** (`transferCall`) — merece su propio post.
- **Voicemail real** — en los dos he activado detección, pero medir *precisión* del detector requiere otro experimento.

## Tu turno

Lánzalo, comparte tu tabla en el canal, y dinos:

1. **¿Qué números te salieron a ti?** Especialmente fuera de España.
2. **¿Qué proveedor falta?** El próximo demo lo decidimos por votos.
3. **¿Algún caso de uso con el que no sepas cuál elegir?** Dilo en comentarios y lo modelamos juntos.

— Sonia
