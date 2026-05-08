// Servidor Express único que monta los webhooks de los dos proveedores y
// graba todos los eventos al store del bench.
//
// Local:  npm run dev   → http://localhost:3000
// Expón:  ngrok http 3000   → la URL https://… va a PUBLIC_WEBHOOK_URL
//
// Endpoints:
//   POST /webhooks/retell      ← Retell (call_started/ended/analyzed)
//   POST /webhooks/elevenlabs  ← ElevenLabs Conv AI (post_call_transcription, etc.)

import "dotenv/config";
import express from "express";
import { handleRetellWebhook } from "./retell/webhook.js";
import { handleElevenLabsWebhook } from "./elevenlabs/webhook.js";

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/", (_req, res) =>
  res.send("htt-voice-ai-recipes / 02-retell-vs-elevenlabs ok"),
);

app.post("/webhooks/retell", handleRetellWebhook);
app.post("/webhooks/elevenlabs", handleElevenLabsWebhook);

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.log(`▶ Servidor escuchando en http://localhost:${port}`);
  console.log(`  ngrok http ${port}   ← y pega la URL en PUBLIC_WEBHOOK_URL`);
});
