# Tu primer bot de voz que llama y agenda en 30 minutos

> Borrador para publicar en Skool — IA al Teléfono.
> Categoría sugerida: **Recetas / Tutoriales**.
> Imagen de portada: pantallazo del terminal cuando se lanza la llamada.

---

¿Te imaginas levantar el teléfono, oír "Hola, soy de la Clínica Sol, le recordaba su cita del martes a las 10:30", y que sea un bot? Pues ya está aquí, y montarlo cuesta menos café del que parece.

Hoy abrimos el repo público de la comunidad: **[htt-voice-ai-recipes](https://github.com/htt-ai/htt-voice-ai-recipes)**. Recetas pequeñas y reproducibles de IA de voz para llamadas. Cada carpeta es una demo autocontenida, comentada en español, lista para clonar.

Estrenamos con la **Demo #1: recordatorio de cita outbound** con Retell.

## Qué hace la demo

Un bot que:

1. **Llama al paciente** desde tu número.
2. Le **lee la fecha y hora de su cita** ("le recordaba su cita: martes 12 de mayo a las 10:30").
3. **Captura la respuesta** por voz ("sí, confirmo" / "no puedo") **o por DTMF** (1 = confirmar, 2 = cancelar, 0 = pasar a humano).
4. Te **devuelve el resultado por webhook** para que lo metas en tu CRM, Google Sheets, Cal.com o lo que uses.

Todo en español, con voz nativa de ElevenLabs, latencia turn-to-turn de ~800 ms, y un coste de **~10 céntimos por llamada de un minuto**.

## Stack

- **Retell AI** — orquesta llamada + LLM + TTS + STT.
- **GPT-4o-mini** — el cerebro conversacional. Suficiente para esto y barato.
- **ElevenLabs Turbo v2 (voz Lucia, ES)** — la voz.
- **Node + TypeScript + Express** — script para crear el agente, lanzar la llamada y recibir el webhook.
- **ngrok** — para exponer el webhook desde tu portátil mientras pruebas.

Si prefieres Vapi, Demo #2 saldrá con la misma idea pero con esa stack para que compares.

## Cómo probarlo en 30 minutos

1. **Clona el repo** y entra en la carpeta:
   ```bash
   git clone https://github.com/htt-ai/htt-voice-ai-recipes.git
   cd htt-voice-ai-recipes/01-recordatorio-cita
   ```

2. **Saca la API key** en https://app.retellai.com/dashboard/api-keys y compra un número de teléfono dentro de Retell (~1 €/mes).

3. **Configura el `.env`**:
   ```bash
   cp .env.example .env
   # edita RETELL_API_KEY y RETELL_FROM_NUMBER
   ```

4. **Arranca el webhook local** y exponlo con ngrok:
   ```bash
   npm install
   npm run dev
   # en otra terminal:
   ngrok http 3000
   ```
   Copia la URL `https://xxxx.ngrok.app` a `PUBLIC_WEBHOOK_URL` en tu `.env`.

5. **Crea el agente** (una sola vez):
   ```bash
   npm run create-agent
   ```
   Te imprime un `agent_id`. Cópialo a `.env` como `RETELL_AGENT_ID`.

6. **Llama** (¡a tu propio número!):
   ```bash
   npm run call -- +34600000000 "María García" "martes 12 de mayo a las 10:30" "Clínica Sol"
   ```

Tu teléfono suena. El bot saluda, lee la cita, captura tu respuesta, y al colgar verás en tu terminal el resultado del webhook con el `status` (`confirmed` / `cancelled` / `needs_human`) listo para enchufar a lo que quieras.

## Lo que aprendes con esta demo

- Cómo se **separa el "agente" del "LLM"** en Retell (un LLM, varios agentes que lo reusan).
- Cómo definir **tools custom** que el LLM llama en mitad de la llamada para registrar datos.
- Cómo usar **dynamic_variables** para inyectar nombre/cita/negocio en cada llamada sin rehacer el prompt.
- Cómo **mezclar voz y DTMF** en el mismo flujo.
- Cómo manejar **buzón de voz** (`voicemail_option: hangup`) para no malgastar saldo hablándole a un contestador.

## Lo que NO incluye (y te toca a ti)

- Reintentos si no contestan.
- Persistencia: ahora mismo el resultado se imprime en stdout. Engancha tu BBDD.
- Validación de firma del webhook (la dejé comentada en `webhook.ts`, en producción debes activarla).
- Multi-idioma: el agente está fijado a `es-ES`.

## ¿Qué quieres ver en la próxima receta?

Tengo en la cola:

- **Demo #2**: lo mismo pero con **Vapi**, para comparar DX, latencia y precio.
- **Demo #3**: bot **inbound** — recibes llamadas y agendas en Cal.com.
- **Demo #4**: **transferencia a humano** con contexto pasado al recepcionista.

Si te interesa otra cosa, déjame un comentario abajo y la priorizo.

---

🛠️ **Repo:** https://github.com/htt-ai/htt-voice-ai-recipes
📂 **Demo #1:** https://github.com/htt-ai/htt-voice-ai-recipes/tree/main/01-recordatorio-cita

¿Lo has probado? Cuéntalo aquí. Y si te peta algo, abre un issue o pégalo en el hilo — lo arreglamos en directo.

— equipo HTT
