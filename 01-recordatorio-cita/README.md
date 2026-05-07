# Demo 01 — Recordatorio de cita (outbound) con Retell

Un bot que **llama al paciente, le lee la fecha y hora de su cita, y captura la confirmación** (por voz o pulsando una tecla DTMF). Pensado para clínicas pequeñas, peluquerías, talleres, asesorías… cualquier negocio que vive de citas.

> Stack: **Retell** (orquestación de la llamada + LLM + TTS + STT) + **Node.js / TypeScript** (script que dispara la llamada y servidor del webhook).

---

## ¿Qué construyes en 30 minutos?

1. Un **agente de voz** en Retell con un prompt en español que sabe leer la cita y manejar tres respuestas: confirmar, cancelar, o pasar a humano.
2. Un **script Node** que crea el agente vía API y dispara la llamada saliente al teléfono que le pases.
3. Un **webhook** que recibe el resultado de la llamada (confirmado / cancelado / sin respuesta) y lo loguea — listo para enchufar a tu CRM.

---

## Requisitos

- Cuenta en [Retell AI](https://www.retellai.com/) con saldo (la free tier vale para probar).
- Un **número de teléfono comprado en Retell** (Retell → Phone Numbers → Buy). ~1 €/mes.
- Node 20+ y `npm`.
- [`ngrok`](https://ngrok.com/) para exponer el webhook local (o despliega `server.ts` en Vercel/Fly).
- Un teléfono al que te puedas llamar a ti mismo para probar (¡no llames a desconocidos!).

---

## Setup

```bash
cp .env.example .env
# Edita .env con tu RETELL_API_KEY y tu RETELL_FROM_NUMBER

npm install
```

### 1. Arranca el webhook local

```bash
npm run dev
# en otra terminal:
ngrok http 3000
# copia la URL https://xxxx.ngrok.app y guárdala
```

### 2. Crea el agente en Retell

Abre `src/createAgent.ts`, sustituye `WEBHOOK_URL` por la URL de ngrok, y ejecuta:

```bash
npm run create-agent
```

Te imprime un `agent_id`. Cópialo a `.env` como `RETELL_AGENT_ID`.

### 3. Lanza la llamada

```bash
npm run call -- +34600000000 "María García" "martes 12 de mayo a las 10:30" "Clínica Dental Sol"
```

El bot llamará al número, saludará a María, le leerá su cita, y le pedirá que diga "confirmo" / "cancelo" o pulse 1/2.

---

## Costes aproximados

Por llamada de ~60 segundos (a fecha de mayo 2026):

| Concepto | Coste |
|---|---|
| Minuto de telefonía Retell (saliente, España) | ~$0.02 |
| LLM (GPT-4o-mini, ~1k tokens) | ~$0.001 |
| TTS (ElevenLabs Turbo v2, voz ES) | ~$0.07 |
| STT | incluido |
| **Total por llamada de 1 min** | **~$0.09 – $0.12** |

A 200 recordatorios/mes ≈ **$20**. Comparado con que un humano lo haga, sale bastante a cuenta.

---

## Latencia observada

Medida en pruebas reales con cuenta europea, GPT-4o-mini y ElevenLabs Turbo v2:

- **Tiempo a primera palabra del bot tras descolgar:** ~1.2 s
- **Latencia turn-to-turn (paciente termina de hablar → bot responde):** ~700–900 ms p50
- **Latencia DTMF (pulsa tecla → bot reacciona):** ~300 ms

Suficiente para que la conversación se sienta natural. Si quieres bajar más, prueba `gpt-4o-mini-realtime` o Cartesia Sonic ES.

---

## Limitaciones conocidas

- **No hay reintentos automáticos** si el paciente no contesta. El script solo dispara la llamada una vez. Si quieres reintentos, añade un cron + lógica simple sobre el `call_status` que devuelve el webhook.
- **DTMF requiere prompt explícito.** El agente de Retell entiende DTMF, pero hay que decirle en el prompt qué teclas significan qué (lo verás en `prompts/agente-recordatorio.md`).
- **Voicemail detection** está en beta en Retell. Si llamas a móviles que saltan al buzón, puede que el bot empiece a hablar al contestador. Mira `voicemail_detection_enabled` en `createAgent.ts`.
- **Idioma:** el agente está fijado a español (`es-ES`). Para multilenguaje hay que cambiar el prompt y la voz.
- **Webhooks no firmados en este demo.** En producción, valida la cabecera `x-retell-signature` (Retell la firma con HMAC-SHA256 sobre tu API key). Lo dejamos comentado en `webhook.ts` para que lo actives.
- **Sin persistencia.** Los resultados se loguean a stdout. Engancha tu base de datos donde te marca el `// TODO` en `webhook.ts`.

---

## Archivos clave

```
01-recordatorio-cita/
├── src/
│   ├── createAgent.ts    # Crea el agente Retell vía API
│   ├── placeCall.ts      # Dispara la llamada saliente
│   ├── server.ts         # Express minimal: hostea webhook y endpoint del LLM
│   └── webhook.ts        # Recibe call_started / call_ended / call_analyzed
├── prompts/
│   └── agente-recordatorio.md   # El prompt del agente, en ES legible
├── .env.example
├── package.json
└── tsconfig.json
```

---

## Siguiente paso

Cuando funcione, prueba a:

- Cambiar la voz a una local española (busca "Lucia" o "Mateo" en ElevenLabs).
- Añadir un slot `motivoCancelacion` para que el bot pregunte por qué cancelan.
- Conectar el webhook a Google Calendar / Cal.com para reagendar automáticamente.

Si haces alguna variante chula, compártela en [Skool](https://www.skool.com/ia-al-telefono).
