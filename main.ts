// THREADBIND LOOM — hand-in program (Node 22, standard library only).
//
// Copies this repo's game/ and screenshots/ into the output directory and
// writes /output/dossier.json with buildDossier from the vendored make.fun
// library (vendor/makefun-game.ts, placed here unchanged by the coordinator).
// The output directory comes from MAKEFUN_OUTPUT_DIR and defaults to
// /output; the program never removes or renames that directory itself —
// it only writes files inside it, so the grader's sandbox stays happy.
// Two runs must write identical bytes: this program reads only the repo
// files, writes them in a fixed order, and stamps nothing with the clock.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps, mirrored from the kit's gate: at most 4 screenshots,
// each at most 256 KiB; game/ at most 993 entries and 48 MiB; paths under
// game/ at most 1000 bytes; the dossier text at most 160 KiB. These are
// the same caps the sealed scorer enforces, so a local refusal here is a
// refusal the server would make too — fix it before submitting.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(outDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  const shots = join(repoRoot, 'screenshots');
  if (existsSync(shots)) {
    cpSync(shots, join(outDir, 'screenshots'), { recursive: true });
  } else {
    mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  }
  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error('dossier refused: ' + err.message);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  console.log('hand-in written to ' + outDir);
}

handIn();
