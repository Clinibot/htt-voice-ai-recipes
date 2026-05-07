// Servidor Express que expone:
//   POST /webhooks/retell             — eventos de la llamada (call_started, call_ended, call_analyzed)
//   POST /tools/registrar-resultado   — la "tool" que llama el agente para registrar el resultado
//
// En local: arranca con `npm run dev` y expón con `ngrok http 3000`.
// En producción: despliega en Vercel/Fly y apunta PUBLIC_WEBHOOK_URL al dominio público.

import "dotenv/config";
import express from "express";
import { handleRetellWebhook, handleRegistrarResultado } from "./webhook.js";

const app = express();
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => res.send("htt-voice-ai-recipes / 01-recordatorio-cita ok"));

app.post("/webhooks/retell", handleRetellWebhook);
app.post("/tools/registrar-resultado", handleRegistrarResultado);

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.log(`▶ Servidor escuchando en http://localhost:${port}`);
  console.log(`  Recuerda exponer con ngrok: ngrok http ${port}`);
});
