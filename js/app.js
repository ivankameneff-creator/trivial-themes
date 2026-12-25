import { chargerDonnees } from './donnees.js';
import { etat, restaurer, enregistrer } from './etat.js';

const POINTS_PAR_THEME = 3;
const EQUIPES_MAX = 6;
const NIVEAUX = ['', 'l1', 'l2', 'l3'];
const COULEURS_PERSO = ['#56621f', '#44505e', '#0d6f73', '#8a2560']; // thèmes créés par le joueur
const CHAMPS = ['ft', 'fa', 'fq'];

const $ = (id) => document.getElementById(id);
const echapper = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);

let donnees;

// --- Langue -------------------------------------------------------------

const texte = (cle) => donnees.textes[etat.lang][cle];
const nomEquipe = (numero) => `${texte('team')} ${numero}`;

function nomTheme(id, langue = etat.lang) {
  const theme = donnees.themes.find((t) => t.nom.fr === id);
  return theme ? theme.nom[langue] : id;
}

function changerLangue(langue) {
  // Les équipes qui portent encore leur nom par défaut changent aussi de langue.
  const defauts = Object.values(donnees.textes).map((t) => t.team);
  etat.lang = langue;
  for (const equipe of etat.teams) {
    const [mot, numero, ...reste] = equipe.n.split(' ');
    if (!reste.length && defauts.includes(mot) && /^\d+$/.test(numero)) equipe.n = nomEquipe(numero);
  }
  afficher();
}

// --- Thèmes et questions ------------------------------------------------

function listeThemes() {
  const liste = donnees.themes.map((t) => ({ id: t.nom.fr, couleur: t.couleur, image: t.image }));
  let i = 0;
  for (const { t } of etat.own) {
    if (!liste.some((x) => x.id === t)) {
      liste.push({ id: t, couleur: COULEURS_PERSO[i++ % COULEURS_PERSO.length], image: 'images/autre.svg' });
    }
  }
  return liste;
}

function toutesLesQuestions() {
  const perso = etat.own.map((o) => ({ theme: o.t, id: o.q, reponse: o.a }));
  return [...donnees.questions, ...perso];
}

const questionActuelle = () =>
  etat.cur && toutesLesQuestions().find((q) => q.theme === etat.cur.t && q.id === etat.cur.q);

// Texte de la question dans la langue choisie. Les questions du joueur ne sont pas traduites.
const traduire = (q) => q.textes?.[etat.lang] ?? { question: q.id, reponse: q.reponse };

const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];

function piocher() {
  let pioche = toutesLesQuestions().filter((q) => !etat.sel || q.theme === etat.sel);
  const duNiveau = pioche.filter((q) => !etat.lv || !q.niveau || q.niveau === etat.lv);
  if (duNiveau.length) pioche = duNiveau;

  let restantes = pioche.filter((q) => !etat.used.includes(q.id));
  if (!restantes.length) {
    // Tout a été posé : on remet ces questions dans la pioche, sauf la dernière affichée.
    etat.used = etat.used.filter((id) => !pioche.some((q) => q.id === id));
    restantes = pioche.filter((q) => q.id !== etat.cur?.q);
    if (!restantes.length) restantes = pioche;
  }
  if (!etat.sel) {
    // Tous les thèmes ont la même chance de sortir, quel que soit leur nombre de questions.
    const theme = auHasard([...new Set(restantes.map((q) => q.theme))]);
    restantes = restantes.filter((q) => q.theme === theme);
  }
  const q = auHasard(restantes);
  etat.cur = { t: q.theme, q: q.id };
  etat.used.push(q.id);
  etat.open = false;
  etat.opts = null;
  afficher();
}

function melanger(liste) {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}

// --- Affichage ----------------------------------------------------------

function afficher() {
  const question = questionActuelle();
  if (!question) return piocher(); // question supprimée ou modifiée depuis
  const themes = listeThemes();
  afficherTextes();
  afficherThemes(themes);
  afficherCarte(question, themes.find((t) => t.id === question.theme));
  afficherScores(themes);
  afficherQuestionsPerso(themes);
  enregistrer();
}

function afficherTextes() {
  document.documentElement.lang = etat.lang;
  document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = texte(e.dataset.i); });
  $('lg').innerHTML = Object.entries(donnees.textes).map(([code, t]) =>
    `<button data-l="${code}" lang="${code}" aria-pressed="${code === etat.lang}">${echapper(t.langue)}</button>`
  ).join('');
}

function afficherThemes(themes) {
  $('th').innerHTML = [{ id: '' }, ...themes].map(({ id }) =>
    `<button data-t="${echapper(id)}" aria-pressed="${etat.sel === id}">${echapper(id ? nomTheme(id) : texte('allThemes'))}</button>`
  ).join('');
}

function afficherCarte(question, theme) {
  const t = traduire(question);
  document.documentElement.style.setProperty('--t', theme.couleur);
  if ($('art').getAttribute('src') !== theme.image) $('art').src = theme.image;

  const niveau = question.niveau ? texte(NIVEAUX[question.niveau]).toLowerCase() : texte('yours');
  $('meta').textContent = `${nomTheme(question.theme)} · ${niveau}`;
  $('q').textContent = t.question;

  const propositions = [t.reponse, ...(t.fausses ?? [])];
  $('opt').hidden = !etat.opts;
  $('opt').innerHTML = (etat.opts ?? []).map((n) =>
    `<li class="${etat.open && n === 0 ? 'ok' : ''}">${echapper(propositions[n])}</li>`
  ).join('');
  $('hint').hidden = Boolean(etat.opts) || !t.fausses;

  $('ans').hidden = !etat.open;
  $('ans').innerHTML = `<b>${echapper(t.reponse)}</b>${echapper(t.precision ?? '')}`;
  $('ask').hidden = etat.open;
  $('who').hidden = !etat.open;
  $('wb').innerHTML = etat.teams.map((e, i) => `<button class="main" data-w="${i}">${echapper(e.n)}</button>`).join('')
    + `<button class="sec" data-w="-1">${echapper(texte('nobody'))}</button>`;
}

function afficherScores(themes) {
  $('tms').innerHTML = etat.teams.map((equipe, i) => {
    const total = Object.values(equipe.p).reduce((a, b) => a + b, 0);
    const retirer = etat.teams.length > 1
      ? `<button class="x" data-x="${i}" aria-label="${echapper(`${texte('remove')} ${equipe.n}`)}">✕</button>` : '';
    const pastilles = themes.map(({ id, couleur }) => {
      const ronds = Array.from({ length: POINTS_PAR_THEME }, (_, n) =>
        `<i class="${(equipe.p[id] ?? 0) > n ? 'on' : ''}"></i>`).join('');
      return `<span style="--c:${couleur}">${ronds} ${echapper(nomTheme(id))}</span>`;
    }).join('');
    return `<div class="tm">
      <div><input id="n${i}" data-n="${i}" value="${echapper(equipe.n)}" maxlength="24" aria-label="${echapper(texte('teamName'))} ${i + 1}"><strong>${total}</strong>${retirer}</div>
      <div class="pips">${pastilles}</div>
    </div>`;
  }).join('');

  const gagnants = etat.teams.filter((e) => themes.every(({ id }) => (e.p[id] ?? 0) >= POINTS_PAR_THEME));
  $('win').hidden = !gagnants.length;
  $('win').textContent = gagnants.map((e) => e.n).join(texte('and')) + texte(gagnants.length > 1 ? 'winN' : 'win1');
  $('add').hidden = etat.teams.length >= EQUIPES_MAX;
  $('undo').hidden = !etat.hist.length;
}

function afficherQuestionsPerso(themes) {
  $('dl').innerHTML = themes.map(({ id }) => `<option value="${echapper(nomTheme(id))}">`).join('');
  $('mine').innerHTML = etat.own.map((o, i) =>
    `<li><span><b>${echapper(nomTheme(o.t))}</b>${texte('colon')} ${echapper(o.q)}</span><button data-d="${i}">${echapper(texte('del'))}</button></li>`
  ).join('');
}

// --- Actions ------------------------------------------------------------

// Appelle action(valeur) quand on clique sur un bouton portant data-<nom> dans la zone.
function auClic(zone, nom, action) {
  $(zone).addEventListener('click', (e) => {
    const bouton = e.target.closest(`[data-${nom}]`);
    if (bouton) action(bouton.dataset[nom]);
  });
}

function brancher() {
  auClic('lg', 'l', changerLangue);
  auClic('th', 't', (theme) => { etat.sel = theme; piocher(); });
  $('lv').addEventListener('change', (e) => { etat.lv = Number(e.target.value); piocher(); });

  $('show').addEventListener('click', () => { etat.open = true; afficher(); });
  $('hint').addEventListener('click', () => { etat.opts = melanger([0, 1, 2]); afficher(); });
  $('skip').addEventListener('click', piocher);

  auClic('wb', 'w', (numero) => {
    const i = Number(numero);
    if (i >= 0) {
      const points = etat.teams[i].p;
      points[etat.cur.t] = (points[etat.cur.t] ?? 0) + 1;
      etat.hist.push([i, etat.cur.t]);
    }
    piocher();
  });

  $('tms').addEventListener('input', (e) => {
    const i = Number(e.target.dataset.n);
    etat.teams[i].n = e.target.value;
    $('wb').querySelector(`[data-w="${i}"]`).textContent = e.target.value || nomEquipe(i + 1);
    enregistrer();
  });
  $('tms').addEventListener('change', (e) => {
    const i = Number(e.target.dataset.n);
    if (e.target.value.trim()) return;
    etat.teams[i].n = e.target.value = nomEquipe(i + 1);
    enregistrer();
  });
  auClic('tms', 'x', (i) => { etat.teams.splice(Number(i), 1); etat.hist = []; afficher(); });
  $('add').addEventListener('click', () => {
    etat.teams.push({ n: nomEquipe(etat.teams.length + 1), p: {} });
    afficher();
  });
  $('undo').addEventListener('click', () => {
    const [i, theme] = etat.hist.pop();
    etat.teams[i].p[theme]--;
    afficher();
  });

  // « Nouvelle partie » demande un second clic dans les 3 secondes.
  let attente = 0;
  $('reset').addEventListener('click', (e) => {
    const bouton = e.currentTarget;
    const annuler = () => { clearTimeout(attente); attente = 0; bouton.textContent = texte('reset'); };
    if (!attente) {
      attente = setTimeout(annuler, 3000);
      bouton.textContent = texte('clear');
      return;
    }
    annuler();
    etat.teams.forEach((equipe) => { equipe.p = {}; });
    etat.hist = [];
    piocher();
  });

  $('f').addEventListener('submit', (e) => {
    e.preventDefault();
    const [theme, a, q] = CHAMPS.map((id) => $(id).value.trim());
    if (!theme || !a || !q) return;
    const connu = listeThemes().find(({ id }) =>
      Object.keys(donnees.textes).some((l) => nomTheme(id, l).toLowerCase() === theme.toLowerCase()));
    etat.own.push({ t: connu ? connu.id : theme, a, q });
    $('fa').value = $('fq').value = '';
    afficher();
    $('fq').focus();
  });
  auClic('mine', 'd', (i) => {
    etat.own.splice(Number(i), 1);
    if (etat.sel && !listeThemes().some((t) => t.id === etat.sel)) etat.sel = '';
    afficher();
  });
}

// --- Démarrage ----------------------------------------------------------

function demarrer(copie) {
  restaurer(copie?.S);
  if (!donnees.textes[etat.lang]) etat.lang = 'fr';
  copie?.f?.forEach((valeur, i) => { $(CHAMPS[i]).value = valeur; });
  $('lv').value = etat.lv;
  brancher();
  afficher();
}

try {
  donnees = await chargerDonnees();
  // claude.hot n'existe que sur claude.ai : il garde la partie quand la page est mise à jour.
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ S: etat, f: CHAMPS.map((id) => $(id).value) }));
  if (hot?.ready) hot.ready(demarrer);
  else demarrer(hot?.data);
} catch (erreur) {
  console.error(erreur);
  $('q').textContent = 'Les questions n’ont pas pu être chargées. Rechargez la page.';
}
