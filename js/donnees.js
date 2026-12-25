// Charge les fichiers du dossier data/.

async function lire(chemin) {
  const reponse = await fetch(chemin);
  if (!reponse.ok) throw new Error(`${chemin} : erreur ${reponse.status}`);
  return reponse.json();
}

// Renvoie { textes, themes, questions }.
// Un thème est identifié par son nom français, une question par son texte français.
export async function chargerDonnees() {
  const [textes, ids] = await Promise.all([lire('data/interface.json'), lire('data/themes.json')]);
  const themes = await Promise.all(ids.map((id) => lire(`data/themes/${id}.json`)));
  const questions = themes.flatMap((theme) =>
    theme.questions.map((q) => ({ theme: theme.nom.fr, id: q.fr.question, niveau: q.niveau, textes: q }))
  );
  return { textes, themes, questions };
}
