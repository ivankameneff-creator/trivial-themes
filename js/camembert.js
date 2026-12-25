// Dessin des camemberts : le grand (à lancer) et ceux des équipes.

const LETTRES_MAX = 12;

const radians = (degres) => ((degres - 90) * Math.PI) / 180; // 0° = en haut
const point = (centre, rayon, degres) => [
  centre + rayon * Math.cos(radians(degres)),
  centre + rayon * Math.sin(radians(degres)),
].map((v) => v.toFixed(1));

function secteur(centre, rayon, debut, fin) {
  const [x1, y1] = point(centre, rayon, debut);
  const [x2, y2] = point(centre, rayon, fin);
  return `M${centre} ${centre}L${x1} ${y1}A${rayon} ${rayon} 0 ${fin - debut > 180 ? 1 : 0} 1 ${x2} ${y2}z`;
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
  const rayonTexte = etroit ? 120 : 110;
  const tailleIcone = etroit ? 28 : 34;
  const interligne = etroit ? 14 : 16;
  return parts.map(({ nom, couleur, icone }, i) => {
    const milieu = (i + 0.5) * angle;
    const [x, y] = point(180, rayonTexte, milieu).map(Number);
    const [dx, dy] = point(0, 9, milieu);
    const lignes = enLignes(nom);
    const haut = y - (tailleIcone + 2 + lignes.length * interligne) / 2;
    const texte = lignes.map((l, n) => `<tspan x="${x}" y="${haut + tailleIcone + interligne + n * interligne}">${echapper(l)}</tspan>`).join('');
    return `<g class="part" data-p="${i}" role="button" tabindex="0" aria-label="${echapper(nom)}" style="--n:${i};--dx:${dx}px;--dy:${dy}px">
      <path d="${secteur(180, 164, i * angle, (i + 1) * angle)}" fill="${couleur}"/>
      <image href="${icone}" x="${x - tailleIcone / 2}" y="${haut}" width="${tailleIcone}" height="${tailleIcone}"/>
      <text${etroit ? ' class="etroit"' : ''}>${texte}</text>
    </g>`;
  }).join('');
}

// parts : [{ couleur, avant, apres }], avant et apres entre 0 (vide) et 1 (rempli)
export function petitCamembert(parts) {
  const angle = 360 / parts.length;
  const dessins = parts.map(({ couleur, avant, apres }, i) => {
    const d = secteur(50, 44, i * angle, (i + 1) * angle);
    return `<path d="${d}" fill="${couleur}" fill-opacity=".2"/>
      <path class="plein ${avant === apres ? '' : 'gagne'}" d="${d}" fill="${couleur}" style="--de:${avant};--a:${apres}"/>`;
  }).join('');
  const traits = parts.map((_, i) => {
    const [x, y] = point(50, 46, i * angle);
    return `<path d="M50 50L${x} ${y}" stroke="#f7e8c4" stroke-width="3"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#fffaf0" stroke="#f0dcab" stroke-width="6"/>${dessins}${traits}</svg>`;
}

const sansMouvement = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const attendre = (ms) => new Promise((fin) => { setTimeout(fin, ms); });

let angleAiguille = 0;

// Fait tourner l'aiguille et renvoie le numéro de la part désignée.
export async function lancerAiguille(aiguille, nombre) {
  const angle = 360 / nombre;
  const choisie = Math.floor(Math.random() * nombre);
  const cible = (choisie + 0.2 + Math.random() * 0.6) * angle;
  const avance = (cible - (angleAiguille % 360) + 360) % 360;
  const depart = angleAiguille;
  angleAiguille += 1440 + avance;
  aiguille.style.transform = `rotate(${angleAiguille}deg)`;
  if (!sansMouvement()) {
    aiguille.animate(
      [{ transform: `rotate(${depart}deg)` }, { transform: `rotate(${angleAiguille}deg)` }],
      { duration: 2600, easing: 'cubic-bezier(.12,.7,.15,1)' }
    );
    await attendre(2650);
  }
  return choisie;
}

export const pause = (ms) => attendre(sansMouvement() ? 0 : ms);

export function lancerConfettis(zone, couleurs) {
  zone.innerHTML = Array.from({ length: 36 }, (_, i) => {
    const style = `left:${Math.random() * 100}%;--duree:${1.8 + Math.random() * 1.8}s;--tour:${Math.random() * 1440 - 720}deg;animation-delay:${Math.random() * 0.6}s`;
    return `<svg viewBox="0 0 30 30" style="${style}"><path d="M15 27L3 6a24 24 0 0 1 24 0z" fill="${couleurs[i % couleurs.length]}"/></svg>`;
  }).join('');
  setTimeout(() => { zone.innerHTML = ''; }, 4500);
}
