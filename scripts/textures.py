"""Dessine images/camembert.webp (croûte fleurie) et images/plateau.webp (bois).

À relancer seulement pour changer l'aspect du camembert : python3 scripts/textures.py
Demande numpy et opencv-python.
"""
from pathlib import Path

import cv2
import numpy as np

IMAGES = Path(__file__).resolve().parent.parent / "images"
N = 900
rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
x, y = (xx - N / 2) / (N / 2), (yy - N / 2) / (N / 2)
r = np.hypot(x, y)


def bruit(cellules_x, cellules_y=None, octaves=5):
    """Bruit fractal entre 0 et 1."""
    cellules_y = cellules_y or cellules_x
    total, poids = np.zeros((N, N), np.float32), 1.0
    for o in range(octaves):
        taille = (int(cellules_y * 2**o) + 1, int(cellules_x * 2**o) + 1)
        total += poids * cv2.resize(rng.random(taille, np.float32), (N, N), interpolation=cv2.INTER_CUBIC)
        poids *= 0.5
    return (total - total.min()) / (total.max() - total.min())


def seuil(v, bas, haut):
    t = np.clip((v - bas) / (haut - bas), 0, 1)
    return t * t * (3 - 2 * t)


def melange(fond, couleur, masse):
    return fond + (np.array(couleur, np.float32) - fond) * masse[..., None]


def relief(hauteur, force):
    """Lumière venant du haut à gauche."""
    gx, gy = cv2.Sobel(hauteur, cv2.CV_32F, 1, 0), cv2.Sobel(hauteur, cv2.CV_32F, 0, 1)
    return np.clip(1 + force * (gx + gy), 0.72, 1.2)


def enregistrer(nom, rvb, alpha):
    image = np.dstack([np.clip(rvb, 0, 255)[..., ::-1], np.clip(alpha, 0, 1) * 255]).astype(np.uint8)
    cv2.imwrite(str(IMAGES / nom), image, [cv2.IMWRITE_WEBP_QUALITY, 82])


# --- Croûte : duvet blanc, stries de la grille d'affinage, taches ocre et bord doré ---
duvet, grain, taches = bruit(9), bruit(70, octaves=3), bruit(5)
stries = 0.5 + 0.5 * np.sin((x * 0.96 + y * 0.28) * 74 + 1.6 * bruit(4, octaves=2))
croute = np.full((N, N, 3), (250, 243, 226), np.float32)
croute = melange(croute, (236, 217, 178), 0.42 * seuil(stries, 0.55, 1) * seuil(duvet, 0.2, 0.7))
croute = melange(croute, (222, 184, 122), 0.4 * seuil(taches, 0.62, 0.9))
croute = melange(croute, (252, 247, 235), 0.7 * seuil(duvet, 0.56, 0.8))
croute = melange(croute, (214, 166, 98), 0.55 * seuil(r + 0.05 * (duvet - 0.5), 0.93, 1.0))
croute = melange(croute, (255, 252, 243), 0.55 * seuil(grain * seuil(r, 0.8, 0.95), 0.5, 0.75))
hauteur = cv2.GaussianBlur(0.6 * duvet + 0.22 * grain - 0.07 * stries, (0, 0), 1.6)
croute *= (relief(hauteur, 1.1)[..., None] ** np.array((0.7, 0.95, 1.35), np.float32))  # ombres chaudes
croute *= (1 - 0.16 * seuil(r, 0.93, 1.0) + 0.05 * (-x - y))[..., None]  # bord arrondi, côté éclairé
enregistrer("camembert.webp", croute, seuil(1 - r, 0, 0.006))

# --- Plateau de bois : veines, rebord et ombre du fromage ---
veines = bruit(2.2, 26, 5)
lignes = 0.5 + 0.5 * np.sin(veines * 34 + y * 16)
bois = melange(np.full((N, N, 3), (196, 142, 88), np.float32), (150, 98, 54), 0.7 * seuil(lignes, 0.35, 1))
bois = melange(bois, (226, 178, 120), 0.45 * seuil(veines, 0.5, 0.85))
bois *= relief(0.35 * lignes + 0.4 * bruit(8, 90, 3), 0.7)[..., None]
bois *= (1 + 0.16 * seuil(r, 0.955, 0.975) * (-x - y) - 0.28 * np.exp(-((r - 0.952) / 0.007) ** 2))[..., None]
ombre = np.hypot(x - 0.03, y - 0.075)
bois *= (1 - 0.62 * (1 - seuil(ombre, 0.8, 0.97)))[..., None]
enregistrer("plateau.webp", bois, seuil(1 - r, 0, 0.006))
