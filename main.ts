// Gobble Dash — entry program (Node 22, standard library only).
// Hands the game in: copies game/ and screenshots/ from this repository
// into the output directory and writes dossier.json there, built by the
// kit's dossier library from the files actually handed in.
//
// Usage: MAKEFUN_OUTPUT_DIR=out node main.ts
// Runs twice with byte-identical output.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

// The gate caps for this bounty, as the kit's RULES.txt states them:
// dossier text at most 160 KiB, at most 4 screenshots of 256 KiB each,
// game/ at most 993 entries and 48 MiB, paths at most 1000 bytes.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function handIn() {
  mkdirSync(outDir, { recursive: true });
  // Clear only the parts this program owns, never the output folder itself,
  // so a second run writes exactly the same bytes as the first.
  for (const part of ['game', 'screenshots', 'dossier.json']) {
    const p = join(outDir, part);
    if (existsSync(p)) rmSync(p, { recursive: true, force: true });
  }

  const gameSrc = join(here, 'game');
  const shotsSrc = join(here, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('game/ is missing from the repository');
  cpSync(gameSrc, join(outDir, 'game'), { recursive: true });
  if (existsSync(shotsSrc)) cpSync(shotsSrc, join(outDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(outDir, CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`handed in: game/ + screenshots/ + dossier.json (${dossier.length} bytes) -> ${outDir}`);
}

handIn();
