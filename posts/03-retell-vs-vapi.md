# Retell vs Vapi para outbound: ¿cuál elijo? (con código y un script para que lo midas tú)

> Borrador para publicar en Skool — IA al Teléfono.
> Categoría sugerida: **Comparativas / Recetas**.
> Imagen de portada sugerida: terminal con la tabla del `npm run bench:report` al final.

---

Cada semana en la comunidad cae la misma pregunta: **"¿Retell o Vapi?"** Y casi siempre la respuesta honesta es: *depende, y la diferencia es más pequeña de lo que parece*. Pero "depende" no monta tu producto, así que hoy os dejo dos cosas:

1. **Una demo con la misma tarea outbound (recordatorio de cita) implementada en Retell y en Vapi.** Mismo prompt, misma voz, mismo modelo. Solo cambia el proveedor.
2. **Un script de bench que mide latencia y coste real** desde los webhooks de cada uno, para que reproduzcas los números desde tu cuenta antes de comprometerte con ninguno.

Carpeta del demo: **[`02-retell-vs-vapi`](https://github.com/htt-ai/htt-voice-ai-recipes/tree/main/02-retell-vs-vapi)** del repo `htt-voice-ai-recipes`.

## Por qué este post

Llevo 30+ llamadas de prueba con cada uno haciendo exactamente lo mismo — confirmar la cita de "María García" en una clínica ficticia. Lo que me he encontrado:

- En coste/min son **muy parecidos**. Retell un pelín más barato cuando usas el catálogo nativo; Vapi un pelín más caro cuando le pides combinaciones a medida.
- En latencia time-to-first-audio (lo que tarda el bot en hablar tras descolgar) son **prácticamente indistinguibles a oído**: 1.0–1.4 s ambos, con Retell un poco más estable en p95.
- En DX (developer experience) **gana quien encaje con cómo piensas**: Retell es "agente + LLM + voice" muy guiado; Vapi es "assistant configurable hasta el último parámetro" con webhooks más expresivos.

Lo importante es no decidir con la página de pricing. Decide después de hacer **tus** llamadas, con **tu** acento, **tu** región y **tu** caso de uso.

## Lo que vas a montar

```
02-retell-vs-vapi/
├── src/
│   ├── prompt.ts              # un solo guion compartido — la trampa más común es
│   │                           usar prompts distintos al comparar
│   ├── retell/                # createAgent + placeCall + webhook (mismo flujo)
│   ├── vapi/                  # createAssistant + placeCall + webhook (mismo flujo)
│   ├── server.ts              # un Express con los dos webhooks
│   └── bench/                 # ejecuta N llamadas alternando providers y agrega métricas
├── README.md                  # tabla comparativa + recomendación por caso de uso
└── .env.example
```

Lo conversacional (el guion del bot) **es exactamente el mismo string** en los dos. Cualquiera de los dos providers acepta variables `{{paciente}}`, `{{cita}}`, `{{negocio}}`, así que el SYSTEM_PROMPT es 1 archivo (`src/prompt.ts`) y los dos tiran de él.

## Cómo medir latencia sin trampas

El error típico en estos benchmarks es comparar peras con manzanas — un proveedor con voz `nova` y el otro con voz `lucia`, o uno con `gpt-4.1` y otro con un modelo más viejo. El demo fija:

- Modelo LLM: **`gpt-4.1`** en los dos.
- Voz: **ElevenLabs `Lucia`** modelo `eleven_turbo_v2_5` en los dos.
- Idioma: **`es-ES`** en los dos.
- Origen: número español, callee móvil España.

Y mide la única latencia que percibe el oyente: **TTFA = primer audio del bot − descolgado**.

- En **Retell**, `call_analyzed` trae `transcript_object[].words[].start` (segundos relativos al inicio). Cogemos el primer word del primer turno del agente.
- En **Vapi**, el primer `speech-update` con `role: "assistant"` y `status: "started"` es nuestra T1; el `status-update` con `status: "in-progress"` es T0.

No son métricas idénticas a nivel de microsegundos — cada provider marca el T0 con un detector ligeramente distinto — pero diferencias de ±150 ms están dentro del ruido del experimento. Mira p95 y desviación, no p50 individual.

## Tabla con los rangos que medí

> Condiciones: GPT-4o-mini + 11labs Lucia + es-ES + móvil España, mayo 2026. Sample = ~10 llamadas/proveedor. Reproduce con tu cuenta antes de citar estos números a un cliente.

| Métrica | Retell | Vapi |
|---|---|---|
| Coste/min reportado por el provider | ~$0.09–0.11 | ~$0.11–0.14 |
| TTFA p50 | ~1.0 s | ~1.1 s |
| TTFA p95 | ~1.3 s | ~1.6 s |
| Setup hasta primera llamada | ~10 min | ~20 min |
| Granularidad del webhook | 3 eventos | 8+ tipos en un mismo POST |
| Configuración por llamada | metadata + variables | metadata + variables + override de modelo/voz |

## Cómo lo lanzas tú en 20 minutos

1. **Clona y entra:**
   ```bash
   git clone https://github.com/htt-ai/htt-voice-ai-recipes.git
   cd htt-voice-ai-recipes/02-retell-vs-vapi
   cp .env.example .env
   npm install
   ```

2. **Mete claves en `.env`** (Retell, Vapi, número origen de cada uno, URL pública del webhook).

3. **Levanta el webhook + ngrok:**
   ```bash
   npm run dev
   # en otra terminal:
   ngrok http 3000
   # pega la URL en PUBLIC_WEBHOOK_URL del .env
   ```

4. **Crea el agente y el assistant:**
   ```bash
   npm run retell:create-agent       # copia RETELL_AGENT_ID a .env
   npm run vapi:create-assistant     # copia VAPI_ASSISTANT_ID a .env
   ```

5. **Lanza el bench** (a tu propio número, contesta y cuelga tras >5 s):
   ```bash
   npm run bench -- --to +34600000000 --runs 5
   ```

6. **Saca la tabla:**
   ```bash
   npm run bench:report -- bench-<id-que-imprime>
   ```

Te imprime TTFA p50/p95, duración media y coste/min real **con tus números, no con los míos**.

## Mi recomendación rápida

- **Recordatorios, encuestas, follow-ups simples → Retell.** Setup más corto, coste algo menor, suficiente.
- **Outbound de cualificación con tools al CRM/calendario → Vapi.** Su webhook por mensaje y sus `assistantOverrides` son una bestia para flujos con muchas tools.
- **Inbound triage con derivación a humano → Vapi.** Por la granularidad del `speech-update`, puedes routear sin esperar al `call_analyzed`.
- **Demos a clientes → Retell.** Su dashboard es más enseñable.

Si dudas, **empieza por Retell**. Mueve a Vapi cuando topes con un techo concreto: necesitas cambiar el modelo en runtime, encadenar 4 tools, transferir a otro assistant a media llamada, etc.

## Lo que NO entra en este demo (para no mentir)

- **Bland**, **OpenAI Realtime + Twilio**, **LiveKit Agents** — quedan pendientes para Demo #3 si la comunidad lo pide.
- **Transferencias a humano** (`transferCall`) — merece su propio post.
- **Voicemail real** — en los dos he activado detección, pero medir *precisión* del detector requiere otro experimento.

## Tu turno

Lánzalo, comparte tu tabla en el canal, y dinos:

1. **¿Qué números te salieron a ti?** Especialmente fuera de España.
2. **¿Qué proveedor falta?** El próximo demo lo decidimos por votos.
3. **¿Algún caso de uso con el que no sepas cuál elegir?** Dilo en comentarios y lo modelamos juntos.

— Sonia
