<div align="center">

<sub>**Français** · [English](README.en.md)</sub>

<img src="cover.jpg" alt="Arcade : Pump Empire, Surchauffe et Donkey Dodge" width="100%">

<br>

# 🕹️ Arcade

**Trois jeux dans une borne, à jouer dans le navigateur. Rien à installer.**

<a href="https://ajoaquim.com/arcade/"><img src="https://img.shields.io/badge/▶_Jouer-ajoaquim.com%2Farcade-facc15?style=for-the-badge&labelColor=0b0a10" alt="Jouer sur ajoaquim.com/arcade"></a>

<br>

<img src="https://img.shields.io/badge/JavaScript-pur-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript pur">
<img src="https://img.shields.io/badge/Canvas-2D-ff6a2a" alt="Canvas 2D">
<img src="https://img.shields.io/badge/dépendances-0-4fd1ff" alt="0 dépendance">
<img src="https://img.shields.io/badge/build-aucun-a3e635" alt="Aucun build">

</div>

---

## 🎮 Les jeux

<table>
<tr>
<td width="33%" valign="top">

### 🏋️ Pump Empire
<a href="https://ajoaquim.com/arcade/pump/"><img src="docs/pump.jpg" alt="Pump Empire en partie"></a>

**Gym tycoon.** Monte ta salle de muscu depuis un sous-sol de cité. Pose les machines, embauche, règle le prix de l'entrée et fais grimper la Hype pour attirer des clients plus costauds.

- Clients avec un programme, une patience et des envies
- Campagne de 20 missions, défi de la semaine
- Coop et guerre de quartier en ligne
- **Tout améliorer / tout réparer** en un clic

[▶ Jouer](https://ajoaquim.com/arcade/pump/)

</td>
<td width="33%" valign="top">

### 🔥 Surchauffe
<a href="https://ajoaquim.com/arcade/surchauffe/"><img src="docs/surchauffe.jpg" alt="Surchauffe en partie"></a>

**Data center tycoon.** Empile les serveurs, refroidis-les, signe des contrats. Si une case dépasse 100 °C, elle prend feu.

- Vrai modèle thermique : la chaleur se diffuse case par case
- Contrats Web, Stockage, IA et Crypto, recherche, personnel
- 20 missions, du garage à l'orbite basse
- **Tout améliorer / tout réparer** en un clic

[▶ Jouer](https://ajoaquim.com/arcade/surchauffe/)

</td>
<td width="33%" valign="top">

### 🍌 Donkey Dodge
<a href="https://ajoaquim.com/arcade/dodge/"><img src="docs/dodge.jpg" alt="Donkey Dodge en partie"></a>

**Plateformes en duel.** Le Guerrier saute de plateforme en plateforme, les Singes le bombardent de bananes. Trois cœurs, puis le classement.

- **Solo** contre des singes pilotés par une IA qui vise et accélère avec ton score
- **Duel** à deux sur le même clavier
- Course qui accélère, saut, dash
- Port web du [jeu Pygame d'origine](https://github.com/Andre27aj/Donkey-Dodge)

[▶ Jouer](https://ajoaquim.com/arcade/dodge/)

</td>
</tr>
</table>

## ⌨️ Commandes

| | Pump Empire | Surchauffe | Donkey Dodge |
|---|---|---|---|
| **Construire** | `1`…`9`, `Tab` change de catégorie | `1`…`9`, `Tab`, `R` tourner | — |
| **Améliorer** | `U` · `Maj+U` : tous ceux du même type | `U` · `Maj+U` : en masse | — |
| **Se déplacer** | — | — | `←` `→` courir · `↑` sauter · `↓` descendre · `Shift` dash |
| **Singes (Duel)** | — | — | maintenir puis relâcher `Q` / `D` · `Z` / `S` lanceurs |
| **Divers** | `M` déplacer · clic droit vendre · `−` / `+` prix | `H` carte de chaleur · `M` déplacer | `Espace` pause · `M` musique |

Le bouton **← Arcade**, en haut de chaque jeu, ramène au menu.

## 🌐 Solo partout, multijoueur sur claude.ai

Les trois jeux tournent sur n'importe quel hébergement statique, en solo, avec la sauvegarde dans le navigateur.

Ouverts comme artefact sur claude.ai, ils utilisent en plus la plateforme : salons en temps réel pour la coop et le versus de Pump Empire et Surchauffe, et classements en ligne séparés (`lbp/`, `lbs/`, `lbd/`). Le code le détecte tout seul (`globalThis.claude`) et masque ce qui n'est pas disponible.

## 🚀 Lancer en local

```bash
git clone https://github.com/Andre27aj/arcade.git
cd arcade
python3 -m http.server 8000
# puis ouvre http://localhost:8000
```

Ouvrir `index.html` directement marche aussi. Un serveur local évite seulement les restrictions de certains navigateurs sur `file://`.

## 🗂️ Structure

```
arcade/
├── index.html          # Le menu de la borne (← → puis Entrée)
├── cover.jpg           # Vignette du menu
├── pump/               # Pump Empire
│   ├── js/sim.js       #   simulation pure, sans DOM (testable sous Node)
│   ├── js/ui.js        #   interface, panneaux, raccourcis
│   ├── js/render.js    #   rendu canvas, tout est dessiné en code
│   ├── js/net.js       #   coop, versus, classement
│   └── test/           #   bots joueurs et vérification des missions
├── surchauffe/         # Surchauffe (même architecture)
└── dodge/              # Donkey Dodge
    ├── js/game.js      #   physique du jeu Pygame portée à l'identique, IA des singes
    ├── img/            #   sprites d'origine, redimensionnés pour le web
    └── audio/          #   thème musical
```

## 🧪 Tests

Les simulations de Pump Empire et Surchauffe n'ont aucun accès au DOM : des bots y jouent des heures de partie en quelques secondes pour vérifier l'équilibrage et les missions.

```bash
node pump/test/bot.js        # 2 h simulées : argent, Hype, moment du prestige
node pump/test/mis.js        # chaque mission est-elle faisable ?
node surchauffe/test/bot.js  # 3 h simulées : 1 M$ vers 1 h, premier prestige
node surchauffe/test/mis.js
```

## 👥 Crédits

**Donkey Dodge** est un projet étudiant de **Clément Hebraut**, **Adam Hadj Isa**, **Lisa Martins-Silva**, **André Albuquerque Joaquim** et **Roman Delporte**. Les sprites et la musique viennent du [dépôt d'origine](https://github.com/Andre27aj/Donkey-Dodge).

## 📄 Licence

MIT, voir [LICENSE](LICENSE), **sauf Donkey Dodge** : le dossier `dodge/` et ses images appartiennent aux auteurs du projet étudiant, tous droits réservés.
