// Loamfall's hand-in (Node 22, standard library only). The game itself is the static tree in game/:
// one page and its ES modules, no library, no build step and no network request, so a desktop browser
// opens game/index.html and plays it offline. This program copies that tree and screenshots/ into the
// output directory and writes the dossier the judge reads, using the kit's own dossier library.
//
//   node serve.ts                      play it at http://localhost:8080
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json). The three text caps never shape this game's files;
// the others refuse an entry the scorer would refuse, so it is better to fail here than after hand-in.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });

// The screenshots are optional: an entry may be handed in before its maker has taken them, and the
// scorer's own screenshot row says what is missing.
const shots = join(here, 'screenshots');
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(shots)) cpSync(shots, join(out, 'screenshots'), { recursive: true });

writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
