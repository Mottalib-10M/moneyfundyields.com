#!/usr/bin/env node
/**
 * date-maj.mjs — écrit src/data/date-maj.json = date du dernier vrai changement du contenu (MASTERFACTORY IV.8.2).
 *
 * Pourquoi (2026-12-10) : 354 sites sur 379 affichaient une date « mis à jour le » posée à la main dans
 * site-config (LAST_UPDATED) et jamais rebougée, alors que leur contenu changeait. Google (consignes du 2026-12-10)
 * classe une date qui ne suit pas le contenu parmi les « fausses dates ». La date vient désormais de git.
 *
 * Lancé avant chaque build (« prebuild »). Dépôt complet : date du dernier commit qui touche src/, data/ ou
 * public/data/, ce fichier exclu. Clone superficiel (CI, fetch-depth 1) ou pas de git : on garde la date déjà
 * enregistrée, faute de mieux ; elle a été écrite au dernier build local.
 * Usage : node scripts/date-maj.mjs [--test]
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const FICHIER = 'src/data/date-maj.json';
const sh = (c) => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; } };

export function dateGit() {
  if (sh('git rev-parse --is-shallow-repository') !== 'false') return '';
  const chemins = ['src', 'data', 'public/data'].filter(existsSync);
  if (!chemins.length) return '';
  return sh(`git log -1 --format=%cs -- ${chemins.join(' ')} ':!${FICHIER}'`);
}

if (process.argv.includes('--test')) {
  const d = dateGit();
  console.assert(d === '' || /^\d{4}-\d\d-\d\d$/.test(d), `date mal formée : ${d}`);
  console.log(`date-maj : ${d || '(pas de git complet ici)'}`);
} else {
  const ancienne = existsSync(FICHIER) ? JSON.parse(readFileSync(FICHIER, 'utf8')).date : '';
  const date = dateGit() || ancienne;
  if (!date) { console.error('date-maj : ni historique git ni date enregistrée'); process.exit(1); }
  mkdirSync('src/data', { recursive: true });
  if (date !== ancienne) writeFileSync(FICHIER, JSON.stringify({ date }) + '\n');
  console.log(`date-maj : ${date}${date === ancienne ? ' (inchangée)' : ''}`);
}
