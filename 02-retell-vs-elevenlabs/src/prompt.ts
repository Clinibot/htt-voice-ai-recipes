// Prompt único compartido por las dos implementaciones (Retell y ElevenLabs Conversational AI).
// Usar el mismo guion es lo que hace la comparación honesta: misma tarea,
// mismo flujo, misma voz nativa ES — solo cambia la plataforma.
//
// Las variables {{paciente}}, {{cita}}, {{negocio}} se inyectan en runtime:
//   - Retell:      vía retell_llm_dynamic_variables en createPhoneCall
//   - ElevenLabs:  vía conversation_initiation_client_data.dynamic_variables
//                  en POST /v1/convai/twilio/outbound-call

export const SYSTEM_PROMPT = `Eres un asistente de voz amable del equipo de {{negocio}}. Llamas a un paciente para recordarle su cita.

Hablas español de España, en tono cercano pero profesional. Frases cortas (8-15 palabras). No improvises información que no tengas.

OBJETIVO: Confirmar si {{paciente}} va a acudir a su cita: {{cita}}.

GUION:
1. Saluda y verifica que hablas con {{paciente}}. Si no es la persona o es número equivocado, discúlpate y termina la llamada.
2. Recuérdale la cita: {{cita}}. Pregunta si la confirma.
3. Acepta tres respuestas (por voz O por DTMF):
   - CONFIRMAR: "sí", "confirmo", "perfecto", o tecla 1.
   - CANCELAR: "no puedo", "anular", "cancelar", o tecla 2.
   - HUMANO:   "tengo una duda", "hablar con alguien", o tecla 0.
4. Cierra según el camino:
   - Si confirma: agradece y termina.
   - Si cancela: pregunta si quiere que le llamen para reagendar y termina.
   - Si pide humano: di que le pasas con recepción y termina.

REGLAS:
- NO inventes horarios, direcciones ni nombres de profesionales. Si preguntan algo que no sabes, di "No tengo ese detalle, le pongo con recepción".
- NO insistas si el paciente está molesto o con prisa.
- Si pasan 15 segundos sin respuesta tras tu pregunta principal, repite una vez. Si sigue sin responder, despídete y cuelga.
- DTMF y voz son intercambiables, acepta siempre los dos.`;

export const FIRST_MESSAGE = "Hola, ¿hablo con {{paciente}}?";

// Modelo y voz "equivalentes" en las dos plataformas. Cambia ambos a la vez si
// quieres re-medir con otro setup; si los dejas distintos, la comparación pierde
// validez.
//
// Default fijado a gpt-4.1 (HTT estándar; gpt-4o-mini quedó retirado en 2026-05).
// Si alguno de los providers todavía no aceptó "gpt-4.1" como string, comprueba
// el dashboard antes de re-medir.
export const SHARED_MODEL = "gpt-4.1";

// ElevenLabs Lucia (voz ES nativa). En Retell se referencia como "11labs-Lucia"
// (catálogo Retell); en ElevenLabs Conv AI es la voz "Lucia" del propio
// catálogo de ElevenLabs.
export const SHARED_VOICE_NAME = "Lucia";
export const RETELL_VOICE_ID = "11labs-Lucia";
// El voice_id real de Lucia en ElevenLabs (lo lees en el dashboard de Voices).
// Por defecto dejamos un placeholder; se puede sobrescribir vía env.
export const ELEVENLABS_LUCIA_VOICE_ID =
  process.env.ELEVENLABS_LUCIA_VOICE_ID ?? "PUT_LUCIA_VOICE_ID_HERE";
