# Surchauffe — Data Center Tycoon

Jeu web en JavaScript pur (aucune dépendance, aucun build). Ouvre `index.html` dans un navigateur et ça tourne.

## Structure

| Fichier | Rôle |
|---|---|
| `js/data.js` | **Tout l'équilibrage** : blocs, technos, personnel, contrats électriques, sites, clients, événements, succès, tutoriel |
| `js/sim.js` | Simulation pure (aucun DOM) : chaleur, électricité, incendies, contrats, événements, personnel, prestige, hors-ligne, sauvegarde |
| `js/meta.js` | Méta-progression et contenu long : Conseil d'administration payé en brevets, étoiles de site, recherches répétables, défis tournants, marché de l'électricité et vent, assurance, sites secondaires, Essaim de Dyson sans fin |
| `js/render.js` | Rendu canvas : grille, blocs dessinés en code, feu, fumée, heatmap, souris/requin, aperçus |
| `js/ui.js` | Interface : barre de construction, panneaux, modales, entrées souris/clavier, toasts |
| `js/audio.js` | Sons synthétisés en WebAudio (aucun fichier audio) |
| `js/main.js` | Boucle (tick fixe de 100 ms, vitesse ×0/×1/×2/×4), sauvegarde auto, hors-ligne |
| `test/bot.js` | Bot joueur headless : `node test/bot.js` simule 3 h de jeu et affiche la courbe de progression (exporte aussi `step` pour d'autres scripts) |
| `test/heat.js` | Banc d'essai thermique de configurations simples |
| `test/fire.js` | Vérifie qu'un cluster sans refroidissement prend feu |

## Modèle thermique
Chaque case a une température. À chaque tick :
`T += dt × (production − refroidissement − k × (T − ambiance) + 0,8 × Σ(T_voisin − T))`
- La chaleur diffuse vers les 4 voisins. Un refroidisseur retire jusqu'à sa capacité sur **sa propre case**, ce qui en fait un puits de froid, et la chaleur des voisins coule vers lui.
- Une case vide évacue mieux qu'une case occupée (`k` = 0,015 contre 0,006, multiplié par la dissipation du site).
- Throttling à 70 °C (−30 % de revenu), incendie à 100 °C. Ces seuils montent de 10 °C avec la techno « Seuils relevés ».

## Progression longue
- **Brevets** (monnaie permanente) : prestige, étoiles de site (3 par site, 2 brevets chacune), parfois les défis. Ils achètent les 14 bonus du **Conseil d'administration**.
- **Défis** : 2 objectifs tournants (+1 avec Cloud hybride, +2 avec le Conseil) qui rapportent argent et RP.
- **Contrats longs avec SLA** : plus payés, mais une pénalité tombe en cas d'échec ou d'annulation.
- **5e branche de recherche (Logiciel)** et **recherches répétables** une fois 30 technos acquises.
- **Marché de l'électricité** : le cours bouge sans cesse. Les batteries font de l'arbitrage, et le surplus produit est revendu à 40 %.
- **Incendies** : ils peuvent se propager aux voisins. L'assurance (techno Business) rembourse 80 % des blocs brûlés.
- **Sites secondaires** : chaque site quitté rapporte 2 % du meilleur revenu net qu'il a fait.
- **Nouveaux sites** :
  - Lune : sans air, donc ventilos, clims et éoliennes ne servent à rien ; éruptions solaires.
  - Mars : poussière.
  - Essaim de Dyson : sans fin, monte d'un rang à chaque retour.
- **Nouveaux blocs** : edge, stockage à froid, FPGA, processeur photonique 2×2, azote liquide, éolienne, géothermie, fusion 2×2.
- Campagne de 20 missions.

## Rythme mesuré (`scurve` : bot qui prestige dès que possible, donc plus rapide qu'un humain)
Premier prestige ≈ 1 h, Orbite ≈ 3 h 20, Lune ≈ 3 h 45, Mars ≈ 4 h 35, Essaim de Dyson après plusieurs heures de plus, puis mode sans fin.
L'exigence de prestige devient exponentielle après le 4e (`DC.prestigeNeed`), et les Actions rapportent moins au-delà de 200 (`DC.shareMul`).
Un humain met en pratique 2 à 3 fois plus longtemps.

## Prochaines étapes possibles
- Multijoueur : coop sur une grille partagée et versus « marché du cloud » avec Cloudflare Durable Objects. La simulation est déjà séparée du DOM, donc elle peut tourner côté serveur.
- Classement asynchrone avec une graine partagée (passer `Math.random` par un RNG à graine dans `sim.js`).
- Blocs de 1×2 (le rack haute densité du document de conception).
- Assets pixel art pour remplacer les dessins en code (`drawBlock` dans `render.js`).

## v2
- `js/net.js` : multijoueur temps réel (capacité `room` des artefacts claude.ai) et classement (capacité `db`, documents `lb/<id>`).
  - Coop : l'hôte fait tourner la simulation et envoie un instantané compact chaque seconde (`snaph` + `snapc`, messages ≤ 4 Ko). Les clients envoient leurs actions (`act`). Si l'hôte part, le plus petit pair restant reprend la partie.
  - Versus : même graine pour tous, marché de contrats partagé tenu par l'hôte (`market`, `claim`), sabotages (`atk`), scores en présence.
- `DC.doAction` : toutes les actions joueur passent par un seul dispatcher validé (solo, hôte, réseau).
- Nouvelles mécaniques : souffle d'air chaud orienté (touche R), blocs 2×2, améliorations niveau 1-3, usure et pannes.
- Campagne de 10 missions (`DC.MISSIONS`), défi hebdo à graine (`DC.weekly`), écran titre, musique générative.
- Tests : `test/mis.js` (missions), `test/v2.js` (mécaniques), `test/multi.py` + `test/mock-claude.js` (deux onglets avec une fausse `room`).
