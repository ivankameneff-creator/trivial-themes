import { chargerDonnees } from './donnees.js';
import { etat, restaurer, enregistrer } from './etat.js';
import {
  grandCamembert, petitCamembert, detacher, lancerAiguille, inclinerAuPointeur, lancerConfettis, pause,
} from './camembert.js';

const POINTS_PAR_THEME = 3;
const EQUIPES_MAX = 6;
const PARTS_MIN = 2;
const PARTS_MAX = 9;
const NIVEAUX = ['', 'l1', 'l2', 'l3'];
const COULEURS_PERSO = ['#a0327a', '#44505e', '#6b4f3a', '#2f2f38']; // thèmes créés par le joueur
const CHAMPS = ['ft', 'fa', 'fq'];

const $ = (id) => document.getElementById(id);
const echapper = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);

let donnees;
let aiguilleTourne = false;
let dernierGain = null; // { equipe, theme } : point à animer au prochain affichage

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
  const liste = donnees.themes.map((t) => ({ id: t.nom.fr, couleur: t.couleur, image: t.image, icone: t.icone }));
  let i = 0;
  for (const { t } of etat.own) {
    if (!liste.some((x) => x.id === t)) {
      liste.push({
        id: t,
        couleur: COULEURS_PERSO[i++ % COULEURS_PERSO.length],
        image: 'images/autre.svg',
        icone: 'images/icones/autre.svg',
      });
    }
  }
  return liste;
}

// Thème de chaque part du camembert, dans l'ordre.
function lesParts() {
  const themes = listeThemes();
  const choisies = (etat.parts ?? []).map((id) => themes.find((t) => t.id === id)).filter(Boolean);
  return choisies.length >= PARTS_MIN ? choisies : themes.slice(0, PARTS_MAX);
}

const idsDesParts = () => lesParts().map((t) => t.id);

function toutesLesQuestions() {
  const perso = etat.own.map((o) => ({ theme: o.t, id: o.q, reponse: o.a }));
  return [...donnees.questions, ...perso];
}

const questionActuelle = () =>
  etat.cur && toutesLesQuestions().find((q) => q.theme === etat.cur.t && q.id === etat.cur.q);

// Texte de la question dans la langue choisie. Les questions du joueur ne sont pas traduites.
const traduire = (q) => q.textes?.[etat.lang] ?? { question: q.id, reponse: q.reponse };

const auHasard = (liste) => liste[Math.floor(Math.random() * liste.length)];

function piocher(theme) {
  let pioche = toutesLesQuestions().filter((q) => q.theme === theme);
  const duNiveau = pioche.filter((q) => !etat.lv || !q.niveau || q.niveau === etat.lv);
  if (duNiveau.length) pioche = duNiveau;

  let restantes = pioche.filter((q) => !etat.used.includes(q.id));
  if (!restantes.length) {
    // Tout a été posé : on remet ces questions dans la pioche, sauf la dernière affichée.
    etat.used = etat.used.filter((id) => !pioche.some((q) => q.id === id));
    restantes = pioche.filter((q) => q.id !== etat.cur?.q);
    if (!restantes.length) restantes = pioche;
  }
  const q = auHasard(restantes);
  etat.cur = { t: q.theme, q: q.id };
  etat.used.push(q.id);
  etat.open = false;
  etat.opts = null;
  afficher();
  animer('carte');
  $('carte').focus({ preventScroll: true });
  if ($('scene').getBoundingClientRect().top < 0) $('scene').scrollIntoView();
}

function revenirAuCamembert() {
  etat.cur = null;
  afficher();
  if ($('scene').getBoundingClientRect().top < 0) $('scene').scrollIntoView();
}

function melanger(liste) {
  for (let i = liste.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [liste[i], liste[j]] = [liste[j], liste[i]];
  }
  return liste;
}

// --- Affichage ----------------------------------------------------------

// Relance l'animation d'entrée d'un élément.
function animer(id) {
  $(id).classList.remove('arrive');
  void $(id).offsetWidth;
  $(id).classList.add('arrive');
}

function afficher() {
  const question = questionActuelle();
  if (!question) etat.cur = null; // aucune, ou supprimée depuis
  const themes = listeThemes();
  afficherTextes();
  afficherCamembert(themes);
  document.body.classList.toggle('question', Boolean(question));
  $('roue').hidden = Boolean(question);
  $('carte').hidden = !question;
  if (question) afficherCarte(question, themes.find((t) => t.id === question.theme));
  afficherScores();
  afficherQuestionsPerso(themes);
  enregistrer();
}

function afficherTextes() {
  document.documentElement.lang = etat.lang;
  document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = texte(e.dataset.i); });
  $('lg').innerHTML = Object.entries(donnees.textes).map(([code, t]) =>
    `<button data-l="${code}" lang="${code}" aria-label="${echapper(t.langue)}" aria-pressed="${code === etat.lang}">${code.toUpperCase()}</button>`
  ).join('');
}

function afficherCamembert(themes) {
  const parts = lesParts();
  $('parts').innerHTML = grandCamembert(parts.map((t) => ({ ...t, nom: nomTheme(t.id) })), echapper);
  $('choix').innerHTML = parts.map(({ id, couleur }, i) => {
    const options = themes.map((t) =>
      `<option value="${echapper(t.id)}"${t.id === id ? ' selected' : ''}>${echapper(nomTheme(t.id))}</option>`).join('');
    const retirer = parts.length > PARTS_MIN
      ? `<button data-r="${i}" aria-label="${echapper(texte('removePart'))} ${i + 1}">✕</button>` : '';
    return `<div class="ligne" style="--c:${couleur}"><select id="part${i}" data-c="${i}" aria-label="${echapper(texte('part'))} ${i + 1}">${options}</select>${retirer}</div>`;
  }).join('');
  $('plus').hidden = parts.length >= PARTS_MAX;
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
  $('opt').innerHTML = (etat.opts ?? []).map((n, place) =>
    `<li class="${etat.open && n === 0 ? 'juste' : ''}" style="--n:${place}">${echapper(propositions[n])}</li>`
  ).join('');
  $('hint').hidden = Boolean(etat.opts) || !t.fausses;

  $('ans').hidden = !etat.open;
  $('ans').innerHTML = `<b>${echapper(t.reponse)}</b>${echapper(t.precision ?? '')}`;
  $('ask').hidden = etat.open;
  $('who').hidden = !etat.open;
  $('wb').innerHTML = etat.teams.map((e, i) => `<button class="principal" data-w="${i}">${echapper(e.n)}</button>`).join('')
    + `<button data-w="-1">${echapper(texte('nobody'))}</button>`;
}

function afficherScores() {
  const parts = lesParts();
  const rempli = (points) => Math.min(points, POINTS_PAR_THEME) / POINTS_PAR_THEME;
  $('tms').innerHTML = etat.teams.map((equipe, i) => {
    const total = Object.values(equipe.p).reduce((a, b) => a + b, 0);
    const retirer = etat.teams.length > 1
      ? `<button data-x="${i}" aria-label="${echapper(`${texte('remove')} ${equipe.n}`)}">✕</button>` : '';
    const dessin = petitCamembert(parts.map(({ id, couleur }) => {
      const points = equipe.p[id] ?? 0;
      const nouveau = dernierGain?.equipe === i && dernierGain.theme === id;
      return { couleur, avant: rempli(nouveau ? points - 1 : points), apres: rempli(points) };
    }));
    return `<div class="equipe">${dessin}
      <input id="n${i}" data-n="${i}" value="${echapper(equipe.n)}" maxlength="24" aria-label="${echapper(texte('teamName'))} ${i + 1}"><strong>${total}</strong>${retirer}
    </div>`;
  }).join('');

  const gagnants = etat.teams.filter(aGagne);
  $('win').hidden = !gagnants.length;
  $('win').textContent = gagnants.map((e) => e.n).join(texte('and')) + texte(gagnants.length > 1 ? 'winN' : 'win1');
  $('add').hidden = etat.teams.length >= EQUIPES_MAX;
  $('undo').hidden = !etat.hist.length;
}

const aGagne = (equipe) => idsDesParts().every((id) => (equipe.p[id] ?? 0) >= POINTS_PAR_THEME);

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

// Allume la part survolée par l'aiguille.
function eclairer(numero) {
  $('parts').querySelectorAll('.part').forEach((e, i) => e.classList.toggle('passe', i === numero));
}

async function lancer() {
  if (aiguilleTourne) return;
  aiguilleTourne = true;
  $('lancer').disabled = true;
  const theme = idsDesParts();
  const i = await lancerAiguille($('aiguille'), theme.length, eclairer);
  eclairer(-1);
  detacher($('parts'), i, true);
  await pause(550);
  aiguilleTourne = false;
  $('lancer').disabled = false;
  piocher(theme[i]);
}

function marquer(i, theme) {
  const equipe = etat.teams[i];
  const avait = aGagne(equipe);
  equipe.p[theme] = (equipe.p[theme] ?? 0) + 1;
  etat.hist.push([i, theme]);
  dernierGain = { equipe: i, theme };
  if (!avait && aGagne(equipe)) lancerConfettis($('confettis'), lesParts().map((t) => t.couleur));
}

// Panneau « Composez le camembert »
function brancherChoix() {
  const modifier = (action) => {
    if (aiguilleTourne) return afficher(); // on ne change rien pendant le tirage
    const parts = idsDesParts();
    action(parts);
    etat.parts = parts;
    afficher();
  };
  $('choix').addEventListener('change', (e) => {
    const i = Number(e.target.dataset.c);
    const theme = e.target.value;
    modifier((parts) => { parts[i] = theme; });
    $(`part${i}`).focus();
    detacher($('parts'), i, true);
  });
  // La part correspondante se détache quand on touche sa liste.
  $('choix').addEventListener('focusin', (e) => detacher($('parts'), e.target.dataset.c, true));
  $('choix').addEventListener('focusout', (e) => detacher($('parts'), e.target.dataset.c, false));
  auClic('choix', 'r', (i) => modifier((parts) => { parts.splice(Number(i), 1); }));
  $('plus').addEventListener('click', () => modifier((parts) => {
    const absent = listeThemes().find((t) => !parts.includes(t.id));
    parts.push(absent ? absent.id : parts[0]);
  }));
}

function brancher() {
  auClic('lg', 'l', changerLangue);
  $('lv').addEventListener('change', (e) => {
    etat.lv = Number(e.target.value);
    if (etat.cur) piocher(etat.cur.t);
    else enregistrer();
  });

  $('lancer').addEventListener('click', lancer);
  $('moyeu').addEventListener('click', lancer);
  const choisirPart = (i) => { if (!aiguilleTourne) piocher(idsDesParts()[Number(i)]); };
  auClic('parts', 'p', choisirPart);
  $('parts').addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    choisirPart(e.target.dataset.p);
  });
  // La part visée par le pointeur ou le clavier se détache.
  const surPart = (oui) => (e) => {
    const part = e.target.closest('.part');
    if (part && !aiguilleTourne) detacher($('parts'), part.dataset.p, oui);
  };
  for (const evenement of ['pointerover', 'focusin']) $('parts').addEventListener(evenement, surPart(true));
  for (const evenement of ['pointerout', 'focusout']) $('parts').addEventListener(evenement, surPart(false));
  inclinerAuPointeur($('roue'), $('objet'));
  brancherChoix();

  $('show').addEventListener('click', () => { etat.open = true; afficher(); animer('ans'); });
  $('hint').addEventListener('click', () => { etat.opts = melanger([0, 1, 2]); afficher(); animer('opt'); });
  $('skip').addEventListener('click', () => piocher(etat.cur.t));
  $('retour').addEventListener('click', revenirAuCamembert);

  auClic('wb', 'w', (numero) => {
    const i = Number(numero);
    if (i >= 0) marquer(i, etat.cur.t);
    revenirAuCamembert();
    dernierGain = null;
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
    revenirAuCamembert();
  });

  $('f').addEventListener('submit', (e) => {
    e.preventDefault();
    const [theme, a, q] = CHAMPS.map((id) => $(id).value.trim());
    if (!theme || !a || !q) return;
    const connu = listeThemes().find(({ id }) =>
      Object.keys(donnees.textes).some((l) => nomTheme(id, l).toLowerCase() === theme.toLowerCase()));
    const parts = idsDesParts();
    etat.own.push({ t: connu ? connu.id : theme, a, q });
    // Un nouveau thème reçoit sa part, s'il reste de la place.
    if (!connu && parts.length < PARTS_MAX) etat.parts = [...parts, theme];
    $('fa').value = $('fq').value = '';
    afficher();
    $('fq').focus();
  });
  auClic('mine', 'd', (i) => {
    etat.own.splice(Number(i), 1);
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
  $('parts').classList.add('entree');
  afficher();
  setTimeout(() => $('parts').classList.remove('entree'), 1200);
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
  $('aide').textContent = 'Les questions n’ont pas pu être chargées. Rechargez la page.';
}
