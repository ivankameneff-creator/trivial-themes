# trivial-themes

Jeu de questions de culture générale à jouer en équipes, seul ou avec un plateau.
Il existe en français, en anglais et en tchèque.

On choisit un thème pour chaque part d'un camembert (de 2 à 9 parts), on lance l'aiguille ou on touche une part, puis on répond.
Chaque équipe remplit son camembert : 3 bonnes réponses par thème.

## Organisation

| Chemin | Contenu |
| --- | --- |
| `index.html` | la page |
| `css/style.css` | l'apparence |
| `js/app.js` | le jeu : pioche, scores, affichage |
| `js/camembert.js` | le dessin des camemberts, l'aiguille et les confettis |
| `js/donnees.js` | le chargement des fichiers de `data/` |
| `js/etat.js` | la partie enregistrée dans le navigateur |
| `data/themes.json` | la liste des thèmes, dans l'ordre d'affichage |
| `data/themes/*.json` | les questions, un fichier par thème |
| `data/interface.json` | les textes des boutons, par langue |
| `images/*.svg` | l'illustration de chaque thème |
| `images/icones/*.svg` | l'icône blanche de chaque part |
| `images/*.webp` | la croûte du camembert et le plateau en bois |
| `scripts/textures.py` | le dessin de ces deux textures (facultatif, demande Python) |
| `scripts/verifier.mjs` | le contrôle des fichiers de questions |

## Lancer le site sur son ordinateur

Le site lit ses questions dans des fichiers séparés : ouvrir `index.html` d'un double-clic ne suffit pas.
Lancez un petit serveur dans le dossier, puis ouvrez <http://localhost:8000> :

```sh
python3 -m http.server
```

Il n'y a rien à installer ni à compiler. GitHub Pages peut servir le dépôt tel quel.

## Ajouter ou corriger une question

Ouvrez le fichier du thème dans `data/themes/`. Chaque question a cette forme :

```json
{
  "niveau": 1,
  "fr": {
    "question": "Quel arbre produit des glands ?",
    "reponse": "Le chêne",
    "fausses": ["Le hêtre", "Le frêne"],
    "precision": "Le hêtre, lui, donne des faînes."
  },
  "en": { "question": "…", "reponse": "…", "fausses": ["…", "…"] },
  "cs": { "question": "…", "reponse": "…", "fausses": ["…", "…"] }
}
```

`niveau` vaut 1 (facile), 2 (moyen) ou 3 (difficile). `precision` est facultatif.

Avant d'envoyer vos changements, vérifiez les fichiers (avec [Node.js](https://nodejs.org)) :

```sh
node scripts/verifier.mjs
```

## Ajouter un thème

1. Créez `data/themes/mon-theme.json` sur le modèle d'un thème existant, avec `nom`, `couleur`, `image`, `icone` et `questions`.
2. Ajoutez `"mon-theme"` dans `data/themes.json`.
3. Mettez une illustration de 700 × 240 dans `images/`, ou utilisez `images/autre.svg`.
4. Mettez une icône blanche de 48 × 48 dans `images/icones/`, ou utilisez `images/icones/autre.svg`.

Prenez une couleur assez foncée : le texte des parts est blanc.

Évitez de changer le nom français d'un thème : il sert à retrouver les points des parties déjà enregistrées.

## Ajouter une langue

1. Ajoutez un bloc dans `data/interface.json` : son bouton apparaîtra tout seul.
2. Ajoutez la même langue dans `nom` et dans chaque question de `data/themes/`.
