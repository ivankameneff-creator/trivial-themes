// Dessin des camemberts : le grand (fromage, tuiles de verre, aiguille) et ceux des équipes.
// Le repère du grand camembert est un carré de 360 : centre en 180, 180.

const CENTRE = 180;
const RAYON_FROMAGE = 168;
const VERRE = { interieur: 38, exterieur: 153, marge: 7 };
const LETTRES_MAX = 12;

const radians = (degres) => ((degres - 90) * Math.PI) / 180; // 0° = en haut
const enDegres = (rad) => (rad * 180) / Math.PI;
const point = (centre, rayon, degres) => [
  centre + rayon * Math.cos(radians(degres)),
  centre + rayon * Math.sin(radians(degres)),
].map((v) => v.toFixed(1));

function secteur(centre, rayon, debut, fin) {
  const [x1, y1] = point(centre, rayon, debut);
  const [x2, y2] = point(centre, rayon, fin);
  return `M${centre} ${centre}L${x1} ${y1}A${rayon} ${rayon} 0 ${fin - debut > 180 ? 1 : 0} 1 ${x2} ${y2}z`;
}

// Tuile de verre : une part sans sa pointe, à distance constante des coupes.
function tuile(debut, fin, { interieur, exterieur, marge }) {
  const dehors = enDegres(Math.asin(marge / exterieur));
  const dedans = enDegres(Math.asin(marge / interieur));
  const [ax, ay] = point(CENTRE, exterieur, debut + dehors);
  const [bx, by] = point(CENTRE, exterieur, fin - dehors);
  const [cx, cy] = point(CENTRE, interieur, fin - dedans);
  const [dx, dy] = point(CENTRE, interieur, debut + dedans);
  return `M${ax} ${ay}A${exterieur} ${exterieur} 0 0 1 ${bx} ${by}L${cx} ${cy}A${interieur} ${interieur} 0 0 0 ${dx} ${dy}z`;
}

function arc(rayon, debut, fin) {
  const [x1, y1] = point(CENTRE, rayon, debut);
  const [x2, y2] = point(CENTRE, rayon, fin);
  return `M${x1} ${y1}A${rayon} ${rayon} 0 0 1 ${x2} ${y2}`;
}

// Coupe un nom en deux lignes au plus.
function enLignes(nom) {
  const lignes = [''];
  for (const mot of nom.split(' ')) {
    const actuelle = lignes.at(-1);
    if (!actuelle) lignes[lignes.length - 1] = mot;
    else if (`${actuelle} ${mot}`.length <= LETTRES_MAX) lignes[lignes.length - 1] += ` ${mot}`;
    else lignes.push(mot);
  }
  const court = lignes.slice(0, 2).map((l) => (l.length > LETTRES_MAX ? `${l.slice(0, LETTRES_MAX - 1)}…` : l));
  if (lignes.length > 2 && !court[1].endsWith('…')) court[1] += '…';
  return court;
}

// parts : [{ nom, couleur, icone }]
export function grandCamembert(parts, echapper) {
  const angle = 360 / parts.length;
  // Parts étroites : textes plus petits et plus près du bord.
  const etroit = parts.length > 7;
  const rayonTexte = etroit ? 111 : 103;
  const tailleIcone = etroit ? 27 : 34;
  const interligne = etroit ? 14 : 16;

  const formes = parts.map((_, i) => {
    const [debut, fin] = [i * angle, (i + 1) * angle];
    const [dx, dy] = point(0, 8, debut + angle / 2);
    return { debut, fin, portion: secteur(CENTRE, RAYON_FROMAGE, debut, fin), style: `--n:${i};--dx:${dx}px;--dy:${dy}px` };
  });

  // Le côté du fromage est dessiné sous toutes les portions, pour ne jamais en recouvrir une.
  const cotes = formes.map(({ portion, style }, i) =>
    `<g class="cote" data-cote="${i}" style="${style}"><path d="${portion}" transform="translate(0 11)" fill="url(#cote)"/></g>`).join('');

  const portions = parts.map(({ nom, couleur, icone }, i) => {
    const { debut, fin, portion, style } = formes[i];
    const verre = tuile(debut, fin, VERRE);
    const [x, y] = point(CENTRE, rayonTexte, debut + angle / 2).map(Number);
    const lignes = enLignes(nom);
    const haut = y - (tailleIcone + 2 + lignes.length * interligne) / 2;
    const texte = lignes.map((l, n) =>
      `<tspan x="${x}" y="${haut + tailleIcone + interligne + n * interligne}">${echapper(l)}</tspan>`).join('');
    return `<g class="part" data-p="${i}" role="button" tabindex="0" aria-label="${echapper(nom)}" style="${style}">
      <clipPath id="coupe${i}"><path d="${portion}"/></clipPath>
      <image href="images/camembert.webp" x="12" y="12" width="336" height="336" clip-path="url(#coupe${i})"/>
      <path class="pate" d="${portion}"/>
      <path class="ombre-verre" d="${verre}" transform="translate(1 4)"/>
      <g class="verre">
        <path d="${verre}" fill="${couleur}" stroke="${couleur}"/>
        <path d="${verre}" fill="url(#eclat)" stroke="url(#eclat)"/>
      </g>
      <path class="arete" d="${verre}"/>
      <path class="lueur" d="${arc(VERRE.exterieur - 5, debut + angle * 0.28, fin - angle * 0.28)}"/>
      <image href="${icone}" x="${x - tailleIcone / 2}" y="${haut}" width="${tailleIcone}" height="${tailleIcone}"/>
      <text${etroit ? ' class="etroit"' : ''}>${texte}</text>
    </g>`;
  }).join('');
  return cotes + portions;
}

// Détache une part du camembert (ou la remet en place).
export function detacher(zone, numero, oui) {
  zone.querySelectorAll(`[data-p="${numero}"], [data-cote="${numero}"]`)
    .forEach((e) => e.classList.toggle('vive', oui));
}

// parts : [{ couleur, avant, apres }], avant et apres entre 0 (vide) et 1 (rempli)
export function petitCamembert(parts) {
  const angle = 360 / parts.length;
  const dessins = parts.map(({ couleur, avant, apres }, i) => {
    const d = secteur(50, 41, i * angle, (i + 1) * angle);
    return `<path d="${d}" fill="${couleur}" fill-opacity=".22"/>
      <path class="plein ${avant === apres ? '' : 'gagne'}" d="${d}" fill="${couleur}" style="--de:${avant};--a:${apres}"/>`;
  }).join('');
  const traits = parts.map((_, i) => {
    const [x, y] = point(50, 42, i * angle);
    return `<path d="M50 50L${x} ${y}" stroke="#f6ead0" stroke-width="2.5"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 104" aria-hidden="true">
    <circle cx="50" cy="55" r="46" fill="#b98a48"/>
    <image href="images/camembert.webp" x="4" y="4" width="92" height="92"/>
    ${dessins}${traits}
    <path d="M14 44a37 37 0 0 1 72 0q-36-20-72 0z" fill="#fff" fill-opacity=".34"/>
  </svg>`;
}

const sansMouvement = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const attendre = (ms) => new Promise((fin) => { setTimeout(fin, ms); });
export const pause = (ms) => attendre(sansMouvement() ? 0 : ms);

let angleAiguille = 0;

// Fait tourner l'aiguille et renvoie le numéro de la part désignée.
// surPassage(numéro) est appelé chaque fois que l'aiguille entre dans une part.
export async function lancerAiguille(aiguille, nombre, surPassage) {
  const angle = 360 / nombre;
  const choisie = Math.floor(Math.random() * nombre);
  const cible = (choisie + 0.2 + Math.random() * 0.6) * angle;
  const depart = angleAiguille;
  angleAiguille += 1440 + ((cible - (angleAiguille % 360) + 360) % 360);
  aiguille.style.transform = `rotate(${angleAiguille}deg)`;
  if (sansMouvement()) return choisie;

  const tour = aiguille.animate(
    [{ transform: `rotate(${depart}deg)` }, { transform: `rotate(${angleAiguille}deg)` }],
    { duration: 3200, easing: 'cubic-bezier(.15,.65,.12,1)' }
  );
  let derniere = -1;
  const suivre = () => {
    const avancement = tour.effect.getComputedTiming().progress;
    if (avancement === null) return;
    const actuelle = Math.floor(((depart + (angleAiguille - depart) * avancement) % 360) / angle);
    if (actuelle !== derniere) surPassage(derniere = actuelle);
    requestAnimationFrame(suivre);
  };
  suivre();
  await attendre(3250);
  return choisie;
}

// Incline le camembert vers le pointeur, comme un objet qu'on tient en main.
export function inclinerAuPointeur(zone, objet) {
  if (sansMouvement()) return;
  zone.addEventListener('pointermove', (e) => {
    const cadre = zone.getBoundingClientRect();
    objet.style.setProperty('--ry', `${(((e.clientX - cadre.left) / cadre.width) - 0.5) * 16}deg`);
    objet.style.setProperty('--rx', `${(0.5 - ((e.clientY - cadre.top) / cadre.height)) * 16}deg`);
  });
  zone.addEventListener('pointerleave', () => {
    objet.style.removeProperty('--ry');
    objet.style.removeProperty('--rx');
  });
}

export function lancerConfettis(zone, couleurs) {
  zone.innerHTML = Array.from({ length: 36 }, (_, i) => {
    const style = `left:${Math.random() * 100}%;--duree:${1.8 + Math.random() * 1.8}s;--tour:${Math.random() * 1440 - 720}deg;animation-delay:${Math.random() * 0.6}s`;
    return `<svg viewBox="0 0 30 30" style="${style}"><path d="M15 27L3 6a24 24 0 0 1 24 0z" fill="${couleurs[i % couleurs.length]}"/><path d="M7 8q8-4 16 0l-3 4q-5-2-10 0z" fill="#fff" fill-opacity=".45"/></svg>`;
  }).join('');
  setTimeout(() => { zone.innerHTML = ''; }, 4500);
}
