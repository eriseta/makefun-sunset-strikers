// Sunset Strikers entry program: copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json with
// buildDossier from the kit's vendor library. Deterministic: it only
// copies files and writes what the library writes, so two runs agree.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const botDir = process.env.MAKEFUN_BOT_DIR || process.cwd();
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });
for (const name of ['game', 'screenshots']) {
  const src = join(botDir, name);
  if (existsSync(src)) cpSync(src, join(outDir, name), { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
