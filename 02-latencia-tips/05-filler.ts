// 05 — Filler en paralelo: tapa el silencio mientras corre la búsqueda/tool.
// Ahorro percibido: el silencio de 1200 ms se convierte en respuesta de ~250 ms.
//
// Uso típico dentro de una function-call:
//   const cita = await withFiller(speak, () => bookingDb.findSlot(req));
//   await speak(`Tengo hueco el ${cita.fecha}.`);

const FILLERS_BUSQUEDA = [
  "Un momento, lo miro.",
  "Voy a comprobarlo.",
  "Déjame revisar eso.",
];

const FILLERS_AGENDA = [
  "Vamos a verlo.",
  "Reviso la agenda.",
];

export async function withFiller<T>(
  speak: (text: string) => Promise<void>,
  work: () => Promise<T>,
  pool: string[] = FILLERS_BUSQUEDA,
): Promise<T> {
  const filler = pool[Math.floor(Math.random() * pool.length)];
  const [, result] = await Promise.all([speak(filler), work()]);
  return result;
}

export const FILLERS = { busqueda: FILLERS_BUSQUEDA, agenda: FILLERS_AGENDA };
