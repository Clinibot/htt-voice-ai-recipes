// Lanza N llamadas al mismo destino (un teléfono que ATIENDE TÚ) usando ambos
// proveedores, esperando entre llamadas para que no se pisen. Genera un bench-id
// común para que el report pueda agrupar runs.
//
// Uso:
//   npm run bench -- --to +34600000000 --paciente "Test" --cita "hoy a las 18:00" --negocio "HTT" --runs 5 [--providers retell,vapi] [--gap 90]
//
// IMPORTANTE: contesta tú la llamada y deja que el bot arranque; cuelga cuando
// quieras (con > 5 segundos basta para tener TTFA limpio).

import "dotenv/config";
import { spawn } from "node:child_process";
import { resolve } from "node:path";

type Args = {
  to: string;
  paciente: string;
  cita: string;
  negocio: string;
  runs: number;
  providers: Array<"retell" | "vapi">;
  gapSec: number;
};

function parseArgs(): Args {
  const argv = process.argv.slice(2);
  const get = (flag: string, fallback?: string) => {
    const idx = argv.indexOf(flag);
    if (idx === -1) return fallback;
    return argv[idx + 1];
  };
  const to = get("--to") ?? "";
  if (!to) {
    console.error('Falta --to <numero>. Ej: npm run bench -- --to +34600000000 --runs 3');
    process.exit(1);
  }
  return {
    to,
    paciente: get("--paciente", "Test")!,
    cita: get("--cita", "hoy a las 18:00")!,
    negocio: get("--negocio", "HTT")!,
    runs: Number(get("--runs", "3")),
    providers: (get("--providers", "retell,vapi")!.split(",") as Args["providers"]),
    gapSec: Number(get("--gap", "90")),
  };
}

function callOnce(provider: "retell" | "vapi", benchId: string, args: Args): Promise<void> {
  return new Promise((resolveProm, rejectProm) => {
    const script = resolve(`src/${provider}/placeCall.ts`);
    const child = spawn(
      "tsx",
      [script, args.to, args.paciente, args.cita, args.negocio, benchId],
      { stdio: "inherit" },
    );
    child.on("exit", (code) => (code === 0 ? resolveProm() : rejectProm(new Error(`${provider} exit ${code}`))));
  });
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const args = parseArgs();
  const benchId = `bench-${new Date().toISOString().replace(/[:.]/g, "-")}`;

  console.log(`▶ Bench id: ${benchId}`);
  console.log(`  destino:    ${args.to}`);
  console.log(`  runs/prov:  ${args.runs}`);
  console.log(`  proveedores:${args.providers.join(", ")}`);
  console.log(`  gap entre llamadas: ${args.gapSec}s`);
  console.log("");

  for (let i = 0; i < args.runs; i++) {
    for (const provider of args.providers) {
      console.log(`──── run ${i + 1}/${args.runs} · ${provider} ────`);
      await callOnce(provider, benchId, args);
      console.log(`(esperando ${args.gapSec}s antes de la siguiente llamada)\n`);
      await sleep(args.gapSec * 1000);
    }
  }

  console.log(`\n✅ Bench acabado. Ejecuta:\n   npm run bench:report -- ${benchId}`);
}

main().catch((err) => {
  console.error("bench falló:", err);
  process.exit(1);
});
