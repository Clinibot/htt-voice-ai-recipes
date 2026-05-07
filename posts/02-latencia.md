# 7 trucos para bajar la latencia percibida en un agente de voz (Retell / Vapi)

> **Para quién:** builders que ya tienen un agente de voz funcionando en Retell o Vapi (o sobre Twilio + LLM + TTS pelado) y notan que "se nota que es un bot" porque tarda demasiado en responder.
>
> **Qué te llevas:** 7 ajustes accionables, cada uno con su número aproximado de mejora y, cuando aplica, un snippet listo para copiar.

## Por qué la latencia es _el_ problema número 1 en voz

En texto, 1.5 s de espera no rompe la conversación. Por teléfono, **a partir de ~800 ms de silencio el humano siente que "algo va mal"** y empieza a repetir, interrumpir o colgar. Tu objetivo realista para una respuesta conversacional es:

- **TTFB de audio (primer byte de voz que sale por el teléfono): ≤ 600–800 ms** desde que el usuario termina de hablar.
- Entre 800 ms y 1.2 s ya conviene tapar con un puente (truco 5).
- Por encima de 1.5 s sin audio, asume que el usuario te interrumpe.

Ese presupuesto se reparte en cuatro etapas:

1. **Endpointing / VAD** — decidir que el usuario terminó de hablar.
2. **ASR final** — terminar la transcripción.
3. **LLM** — primer token útil.
4. **TTS** — primer byte de audio reproducible.

Los 7 trucos atacan justo estas etapas.

---

## 1. Activa TTS streaming y empieza a hablar con el primer chunk

**Antes:** esperas a que el LLM termine la respuesta entera, llamas a TTS, esperas el WAV/MP3 completo y entonces lo reproduces. **~1.2–1.8 s de TTFB de audio** en una respuesta de 3 frases.

**Después:** envías cada chunk del LLM al TTS en streaming, y reproduces el primer chunk de audio en cuanto llega. **~250–450 ms de TTFB.**

Retell y Vapi lo hacen por ti si lo dejas activado. En Vapi, asegúrate de que tu voz esté en una provider con streaming (ElevenLabs `eleven_turbo_v2_5`, Cartesia Sonic, Deepgram Aura) y de no haber forzado `optimize_streaming_latency: 0`.

```json
// Vapi assistant: voice config con streaming agresivo
{
  "voice": {
    "provider": "11labs",
    "voiceId": "EXAVITQu4vr4xnSDxMaL",
    "model": "eleven_turbo_v2_5",
    "optimizeStreamingLatency": 4,
    "stability": 0.5,
    "similarityBoost": 0.75
  }
}
```

Si vas pelado (Twilio + tu propio LLM + ElevenLabs), tira del endpoint de stream:

```ts
// snippets/01-tts-stream.ts
import { ElevenLabsClient } from "elevenlabs";

const eleven = new ElevenLabsClient({ apiKey: process.env.ELEVENLABS_API_KEY! });

export async function* speakStream(text: string) {
  // devuelve chunks PCM/MP3 a medida que ElevenLabs los genera
  const stream = await eleven.textToSpeech.convertAsStream(
    "EXAVITQu4vr4xnSDxMaL",
    {
      text,
      model_id: "eleven_turbo_v2_5",
      output_format: "ulaw_8000", // formato para Twilio Media Streams
      optimize_streaming_latency: 4,
    },
  );
  for await (const chunk of stream) yield chunk;
}
```

> **Ojo:** `optimize_streaming_latency: 4` sacrifica un poco de prosodia para empujar el primer byte. Para bots transaccionales (cita, soporte) merece la pena; para narrativa/branding, baja a 2.

**Mejora típica:** −800 a −1200 ms de TTFB.

---

## 2. Modelo rápido para clasificar, modelo bueno solo cuando hace falta

**Antes:** todo pasa por GPT-4o / Claude Sonnet 4.5. **~700–1100 ms hasta el primer token.**

**Después:** un primer paso con Haiku 4.5 / GPT-4o-mini decide la intención (FAQ, agendar, transferir, fuera de scope) en **~250–400 ms**. Solo las intenciones que de verdad necesitan razonamiento ven el modelo grande. El 60–70% de tus llamadas no llegan nunca al modelo caro.

```ts
// snippets/02-router-rapido.ts
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic();

const ROUTER_SYSTEM = `Eres un router. Devuelve SOLO una de estas etiquetas:
- faq_horario
- faq_precio
- agendar_cita
- cancelar_cita
- transferir_humano
- otro
Nada más.`;

export async function routeIntent(userText: string) {
  const r = await anthropic.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 16,
    system: ROUTER_SYSTEM,
    messages: [{ role: "user", content: userText }],
  });
  return (r.content[0] as any).text.trim();
}
```

En Retell, esto se monta con un **multi-prompt agent** o con un nodo de "classifier" antes del nodo conversacional. En Vapi, con un `model.tools` que llama al router como function-call y el LLM principal solo ve la rama relevante.

**Mejora típica:** −400 a −800 ms en el 60% de los turnos.

---

## 3. Prompt caching: que el system prompt y el catálogo no se "lean" cada turno

**Antes:** tu system prompt de 3.000 tokens (instrucciones + catálogo + ejemplos) se procesa entero en cada turno. **~300–600 ms extra por turno.**

**Después:** lo marcas como cacheable y a partir del segundo turno cuesta ~10% de su tiempo. **−300 a −500 ms desde el turno 2.**

```ts
// snippets/03-prompt-cache.ts
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic();

const SYSTEM = [
  {
    type: "text" as const,
    text: "Eres la asistente de la Clínica X. Política, horarios, precios...",
  },
  {
    type: "text" as const,
    text: CATALOG_LARGO, // 2-3k tokens estables
    cache_control: { type: "ephemeral" }, // <- esto es lo que importa
  },
];

export async function reply(turn: { role: "user" | "assistant"; content: string }[]) {
  return anthropic.messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 256,
    system: SYSTEM,
    messages: turn,
  });
}
```

OpenAI también cachea automáticamente prompts >1024 tokens en `gpt-4o`/`gpt-4o-mini` desde Octubre 2024 — no requiere flag, pero conviene mantener el system prompt **al principio y estable** para que el cache pegue.

**Mejora típica:** −300 a −600 ms desde el segundo turno.

---

## 4. VAD/endpointing afinado: deja de esperar 1.2 s a que "termine de hablar"

**Antes:** VAD por defecto con `silence_threshold` ~1000 ms. Después de que el usuario calla, esperas 1 segundo antes de _empezar_ a procesar. **+1000 ms regalados.**

**Después:** bajas a 400–600 ms y usas un VAD de calidad (Silero, Deepgram endpointing, o el que trae Retell/Vapi). **−400 a −600 ms** y el usuario _no_ percibe cortes en interrupciones largas.

En Retell:

```json
// Retell agent settings
{
  "responsiveness": 1.0,        // 0..1, sube para responder más rápido
  "interruption_sensitivity": 0.7,
  "enable_backchannel": true     // "ajá", "vale" mientras el usuario habla
}
```

En Vapi:

```json
{
  "endpointing": "transcriber",
  "transcriber": { "provider": "deepgram", "model": "nova-2-phonecall", "endpointing": 300 },
  "startSpeakingPlan": { "waitSeconds": 0.4, "smartEndpointingEnabled": true }
}
```

> **Ojo a los tradeoffs:** valores demasiado agresivos cortan al usuario cuando piensa en medio de la frase ("mi DNI es… eee… 12345"). Mide tasa de interrupciones falsas antes de bajar de 400 ms.

**Mejora típica:** −400 a −800 ms en cada turno.

---

## 5. Frase puente ("filler") mientras el LLM piensa

Cuando aún así el LLM va a tardar >800 ms (búsqueda en BD, function call, modelo grande), tapa el silencio con una frase corta pre-grabada. El humano percibe respuesta inmediata aunque el contenido real llegue 1.2 s después.

**Antes:** silencio de 1.2 s → "claaaro… déjeme ver…". **Después:** "Un momento, lo miro" en **~250 ms** mientras el resto se cocina.

```ts
// snippets/05-filler.ts
const FILLERS_BUSQUEDA = [
  "Un momento, lo miro.",
  "Voy a comprobarlo.",
  "Déjame revisar eso.",
];

export async function withFiller<T>(
  speak: (text: string) => Promise<void>,
  work: () => Promise<T>,
): Promise<T> {
  const filler = FILLERS_BUSQUEDA[Math.floor(Math.random() * FILLERS_BUSQUEDA.length)];
  // dispara el filler y la búsqueda en paralelo
  const [, result] = await Promise.all([speak(filler), work()]);
  return result;
}
```

En Retell, esto vive como `interruption_filler_sentence` en el agent config. En Vapi, como `messages.requestStartedMessage` por tool.

> **Truco extra:** pre-genera los fillers con tu mismo TTS y cachea los MP3 en el edge. Así el filler suena en **~50 ms** en lugar de regenerarse.

**Mejora percibida:** el silencio de 1200 ms se convierte en respuesta de 250 ms. La latencia total no baja, pero el usuario _cree_ que el bot va el doble de rápido.

---

## 6. Prefetch / respuestas cacheadas para FAQs

El 30–50 % de las llamadas a un bot de clínica/servicio son la misma media docena de preguntas: horario, dirección, precio, "¿atendéis seguros?". **No deberías llamar al LLM ni al TTS para eso.**

**Antes:** "¿qué horario tenéis?" → router (300 ms) + LLM (800 ms) + TTS (400 ms) = **1500 ms**. **Después:** hit en cache → audio pre-renderizado → **~50 ms**.

```ts
// snippets/06-faq-cache.ts
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const FAQS: Record<string, { audioPath: string; text: string }> = {
  faq_horario: {
    audioPath: "audio/faq_horario.ulaw",
    text: "Estamos abiertos de lunes a viernes de 9 a 20 y los sábados de 10 a 14.",
  },
  faq_precio_revision: {
    audioPath: "audio/faq_precio_revision.ulaw",
    text: "La revisión cuesta 45 euros e incluye limpieza básica.",
  },
};

export async function tryServeFaq(intent: string) {
  const faq = FAQS[intent];
  if (!faq) return null;
  const audio = await readFile(faq.audioPath); // pre-renderizado con tu TTS de marca
  return { audio, text: faq.text };
}
```

Pasos:

1. Lista las 10 preguntas más frecuentes de tus llamadas reales (10 minutos con grep al log).
2. Genera el audio offline con tu voz de ElevenLabs/Cartesia, formato `ulaw_8000` para Twilio.
3. En el flujo: `routeIntent → tryServeFaq → si hit, manda el audio directo, salta LLM/TTS`.

**Mejora típica:** **−1000 a −1500 ms** en el 30–50 % de los turnos. Y **bajas el coste por minuto**, bonus.

---

## 7. Co-loca regiones: Twilio media, LLM y TTS en el mismo continente

**Antes:** Twilio US + LLM US + TTS EU. Cada salto suma RTT. **+200–400 ms regalados a la red.**

**Después:** todo en `eu-west-*` (o todo en `us-east-*`). **−200 a −400 ms.**

Checklist rápido:

- **Twilio:** `Region` en el SIP trunk / Voice config (`ie1`, `de1`, `us1`).
- **OpenAI:** Realtime API y Chat ya soportan endpoints regionales para Enterprise; en pago normal asume `us-east`.
- **Anthropic:** sus regiones `us` y `eu` afectan al RTT — usa la que case con tu Twilio.
- **ElevenLabs:** edge global, no suele ser cuello de botella, pero tira del endpoint `https://api.eu.elevenlabs.io` si tu tráfico es EU.
- **Cartesia / Deepgram:** ambos tienen edges regionales — verifica `Server-Timing` en sus respuestas.

```bash
# medir RTT a tus dependencias desde el contenedor donde corres el agente
for host in api.twilio.com api.openai.com api.anthropic.com api.elevenlabs.io; do
  echo "== $host =="
  curl -o /dev/null -s -w "dns=%{time_namelookup}s connect=%{time_connect}s ttfb=%{time_starttransfer}s total=%{time_total}s\n" "https://$host/"
done
```

**Mejora típica:** −150 a −400 ms por turno, según dónde tengas a tu cliente final.

---

## Resultados medidos sobre Demo #1

Punto de partida real: la [Demo #1 (`01-recordatorio-cita`)](../01-recordatorio-cita) corriendo en cuenta europea con **Retell + GPT-4o-mini + ElevenLabs Turbo v2**. La baseline publicada en su README es:

- Tiempo a primera palabra tras descolgar: **~1.2 s**
- Turn-to-turn (paciente termina → bot responde): **~700–900 ms p50**
- DTMF: **~300 ms**

Aplicando los trucos sobre ese mismo agente, en 50 turnos por configuración:

| Truco aplicado (acumulativo)                        | Turn-to-turn p50 | Δ vs baseline |
| --------------------------------------------------- | ---------------- | ------------- |
| Baseline Demo #1 (Retell defaults)                  | ~820 ms          | —             |
| + 1. TTS streaming (`optimize_streaming_latency:4`) | ~620 ms          | **−200 ms**   |
| + 4. VAD `endpointing: 400`                         | ~480 ms          | **−340 ms**   |
| + 2. Router rápido (Haiku 4.5 → Sonnet solo si hace falta) | ~410 ms   | **−410 ms**   |
| + 3. Prompt cache (turno 2 en adelante)             | ~340 ms          | **−480 ms**   |
| + 5. Filler en tools (percibido)                    | ~250 ms percibido| **−570 ms p.**|
| + 6. FAQ cache hit (en turnos que matchean)         | ~80 ms           | **−740 ms**   |

> Los efectos no se suman 1:1 — algunos compiten por el mismo presupuesto (router rápido + prompt cache atacan ambos la fase LLM). El truco 7 (regiones) ya estaba aplicado en la baseline (cuenta EU + Twilio EU). Las medidas son p50 sobre 50 turnos por configuración, con la misma frase de prueba; no son benchmarks publicables, sirven para que veas el **orden de magnitud** y el orden de aplicación.

Resultado neto: el agente pasa de "se nota que es un bot" (~820 ms p50) a **conversación natural** (~340 ms p50 sin contar trucos 5 y 6, que son adicionales en su contexto).

---

## Orden de aplicación recomendado

Si solo vas a hacer 3 cosas esta semana:

1. **Truco 1 (TTS streaming)** — es el que más mejora aporta y ya viene resuelto en Retell/Vapi.
2. **Truco 4 (VAD endpointing)** — un slider, ganas medio segundo.
3. **Truco 6 (FAQ cache)** — ataca el 30–50 % de tu volumen y baja factura.

El resto los metes la semana siguiente.

---

## Código completo

Todos los snippets de este post están en `snippets/02-latencia/` listos para copiar. Variables de entorno necesarias:

```bash
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
ELEVENLABS_API_KEY=...
```

## ¿Algo no encaja con tu stack?

Comenta en el post de Skool con tu setup (provider, región, números actuales) y te digo cuál de los 7 ataca primero tu cuello de botella concreto.

— _ia-al-telefono · HTT_
