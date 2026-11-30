// Lullock's hand-in (Node 22, standard library only): the game is this directory's
// game/ folder — plain static files a desktop browser loads offline — and this program
// copies game/ and screenshots/ beside it to /output and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library. It runs in the
// grader with no network and nothing installed, within 10 seconds.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others refuse an
// entry the scorer would refuse (more than 4 screenshots or one over 256 KiB; more
// than 993 files in game/ or 48 MiB of game files in all, or a path under game/ over
// 1000 bytes; game/ counts beside /output's own 1000-entry cap, its screenshots/ and
// dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier.json written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

// The grader collects /output as another user than the one this program runs as, so
// leave every file readable and every folder traversable by everyone: files 0644,
// folders 0755, applied after the copy and after the dossier is written.
// Never chmod the output root itself: in the grader it belongs to another user,
// so chmodSync(out) throws EPERM and the program exits 1. Only chmod the entries
// inside it.
if (process.exitCode !== 1) {
  const stack: string[] = [];
  for (const entry of readdirSync(out)) {
    const path = join(out, entry);
    if (statSync(path).isDirectory()) stack.push(path);
    else chmodSync(path, 0o644);
  }
  while (stack.length > 0) {
    const dir = stack.pop()!;
    chmodSync(dir, 0o755);
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) stack.push(path);
      else chmodSync(path, 0o644);
    }
  }
}
