# trivial-themes

Jeu de questions de culture générale à jouer en équipes, seul ou avec un plateau.

- **5 thèmes, 150 questions :** Campagne, Films, République tchèque, Noël, LFI
- **3 langues :** français, anglais, tchèque
- **3 niveaux**, propositions à choix multiple, scores par équipe
- Ajout de vos propres questions, enregistrées dans le navigateur

## Utilisation

Ouvrez `index.html` dans un navigateur. Il n'y a rien à installer.

## Modifier les questions

Les questions sont dans `index.html` : `RAW` (français), `EN` (anglais) et `CS` (tchèque).
Une question par ligne, dans le même ordre pour les trois langues :

- français : `niveau|question|réponse|fausse 1|fausse 2|précision`
- anglais et tchèque : `question|réponse|fausse 1|fausse 2|précision`
