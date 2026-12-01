// VOIDBREAK hand-in (Node 22, standard library only). The game is this
// directory's game/ folder: plain static files a desktop browser loads
// offline (game/index.html and its ES modules, no library, no network
// request). This program copies game/ and screenshots/ from beside this
// file into the output directory and writes dossier.json there, the summary
// the judge reads, using the vendored make.fun library.
//
// The output directory comes from MAKEFUN_OUTPUT_DIR, defaulting to
// /output; it is never hardcoded anywhere else. The program runs twice and
// both runs write the same bytes: the copy is a plain file copy and the
// dossier is built from the copied files alone.
//
// One safety rule, learned the hard way: never chmod the output directory
// itself (the grader owns it, so chmod fails and the run fails). Any
// subdirectory this program creates inside the output is chmodded 0755
// right after it is made, so the grader can read it while the run is live.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Make the output directory if it is missing, then lay the game and its
// screenshots into it. Subdirectories created here belong to this program,
// so they are set readable (0755) immediately, before anything else runs.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
chmodTree(join(out, 'game'));
mkdirSync(join(out, 'screenshots'), { recursive: true });
chmodSync(join(out, 'screenshots'), 0o755);
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  chmodTree(join(out, 'screenshots'));
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes;
// the rest refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; more than 993 files in game/ or 48 MiB of game files
// in all; a path under game/ over 1000 bytes; index.html over 1 MiB).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first refusal; say what it was, with the
  // measured sizes beside the caps, and exit 1. The grader keeps a run's
  // output from you, so a local run (above) is where you read this first.
  console.error(refusalSummary(out, caps, err));
  process.exitCode = 1;
}

// Set every directory under `root` to 0755, top-down, so the grader can
// read each one while this run is still live. Files are left as copied.
function chmodTree(root: string): void {
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const path = join(root, entry.name);
    chmodSync(path, 0o755);
    chmodTree(path);
  }
}

// A short report of what buildDossier refused: the caps this entry breaks,
// measured from the output directory as it stands.
function refusalSummary(dir: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = ['main.ts: no dossier.json written: ' + err.message];
  try {
    const gameDir = join(dir, 'game');
    const gameFiles = walkFiles(gameDir);
    const gameBytes = gameFiles.reduce((sum, f) => sum + statSync(f).size, 0);
    if (gameFiles.length > (caps.game_max_files ?? Infinity)) {
      lines.push(`  game/ has ${gameFiles.length} files (max ${caps.game_max_files})`);
    }
    if (gameBytes > (caps.game_max_bytes ?? Infinity)) {
      lines.push(`  game/ is ${gameBytes} bytes (max ${caps.game_max_bytes})`);
    }
    const index = join(gameDir, 'index.html');
    if (existsSync(index) && statSync(index).size > INDEX_HTML_MAX_BYTES) {
      lines.push(`  game/index.html is ${statSync(index).size} bytes (max ${INDEX_HTML_MAX_BYTES})`);
    }
    const shotsDir = join(dir, 'screenshots');
    const shots = existsSync(shotsDir)
      ? readdirSync(shotsDir).filter((n) => !n.startsWith('.'))
      : [];
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (shots.length > maxShots) lines.push(`  screenshots/ has ${shots.length} files (max ${maxShots})`);
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > maxShotBytes) lines.push(`  screenshots/${name} is ${size} bytes (max ${maxShotBytes})`);
    }
    const longPaths = gameFiles.filter(
      (f) => Buffer.byteLength(f.slice(gameDir.length + 1)) > GAME_PATH_MAX_BYTES,
    );
    if (longPaths.length > 0) {
      lines.push(`  ${longPaths.length} path(s) under game/ over ${GAME_PATH_MAX_BYTES} bytes`);
    }
  } catch {
    // The output tree changed under us; the first line already says why.
  }
  return lines.join('\n');
}

function walkFiles(root: string): string[] {
  const out: string[] = [];
  const stack = [root];
  while (stack.length > 0) {
    const dir = stack.pop()!;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) out.push(path);
    }
  }
  return out;
}
