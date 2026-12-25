// Vérifie les fichiers du dossier data/. Utilisation : node scripts/verifier.mjs
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const racine = new URL('../', import.meta.url);
const lire = (chemin) => JSON.parse(readFileSync(new URL(chemin, racine), 'utf8'));
const erreurs = [];

const textes = lire('data/interface.json');
const langues = Object.keys(textes);
for (const l of langues) {
  for (const cle of Object.keys(textes.fr)) if (!textes[l][cle]) erreurs.push(`interface.json : « ${cle} » manque en ${l}`);
}

const ids = lire('data/themes.json');
for (const fichier of readdirSync(new URL('data/themes/', racine))) {
  if (!ids.includes(fichier.replace('.json', ''))) erreurs.push(`${fichier} n'est pas dans data/themes.json`);
}

const vues = new Set();
let total = 0;
for (const id of ids) {
  const theme = lire(`data/themes/${id}.json`);
  for (const l of langues) if (!theme.nom?.[l]) erreurs.push(`${id} : nom manquant en ${l}`);
  if (!/^#[0-9a-f]{6}$/i.test(theme.couleur)) erreurs.push(`${id} : couleur invalide`);
  for (const champ of ['image', 'icone']) {
    if (!theme[champ] || !existsSync(new URL(theme[champ], racine))) erreurs.push(`${id} : ${champ} introuvable (${theme[champ]})`);
  }
  theme.questions.forEach((q, i) => {
    const ou = `${id}, question ${i + 1}`;
    if (![1, 2, 3].includes(q.niveau)) erreurs.push(`${ou} : le niveau doit être 1, 2 ou 3`);
    for (const l of langues) {
      const t = q[l];
      if (!t?.question || !t?.reponse) { erreurs.push(`${ou} : question ou réponse manquante en ${l}`); continue; }
      if (t.fausses?.length !== 2) erreurs.push(`${ou} : il faut 2 fausses réponses en ${l}`);
      else if (new Set([t.reponse, ...t.fausses]).size !== 3) erreurs.push(`${ou} : propositions en double en ${l}`);
    }
    if (vues.has(q.fr?.question)) erreurs.push(`${ou} : question en double`);
    vues.add(q.fr?.question);
    total++;
  });
}

if (erreurs.length) {
  console.error(erreurs.join('\n'));
  process.exit(1);
}
console.log(`Tout est bon : ${ids.length} thèmes, ${total} questions, ${langues.length} langues.`);
