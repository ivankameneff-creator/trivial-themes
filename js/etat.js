// État de la partie, enregistré dans le navigateur du joueur.

// Ne pas renommer la clé ni les champs : les parties déjà enregistrées seraient perdues.
const CLE = 'pioche1';

export const etat = {
  lang: 'fr',
  parts: null,   // thème de chaque part du camembert, null = une part par thème de data/
  lv: 0,         // niveau choisi, 0 = tous
  teams: [{ n: 'Équipe 1', p: {} }, { n: 'Équipe 2', p: {} }], // n : nom, p : points par thème
  own: [],       // questions ajoutées par le joueur : { t: thème, q: question, a: réponse }
  used: [],      // questions déjà posées
  hist: [],      // points attribués : [équipe, thème], pour « Annuler le point »
  cur: null,     // question affichée : { t: thème, q: question }, null = camembert
  open: false,   // réponse visible ?
  opts: null,    // ordre des propositions (0 = bonne réponse), null = masquées
};

export function restaurer(copie) {
  let sauvegarde = copie;
  if (!sauvegarde) {
    try { sauvegarde = JSON.parse(localStorage.getItem(CLE)); } catch { /* stockage indisponible */ }
  }
  if (sauvegarde) Object.assign(etat, sauvegarde);
  // Ancien format : les propositions étaient enregistrées en toutes lettres.
  if (etat.opts && etat.opts.some((o) => typeof o !== 'number')) etat.opts = null;
}

export function enregistrer() {
  try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch { /* stockage indisponible */ }
}
