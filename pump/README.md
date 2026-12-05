# Pump Empire — Gym Tycoon

Jeu web en JavaScript pur (aucune dépendance). Ouvre `index.html`.

| Fichier | Rôle |
|---|---|
| `js/data.js` | Équilibrage : équipements, archétypes de clients, personnel, quartiers, événements, succès, campagne, défi hebdo |
| `js/sim.js` | Simulation pure : plan de la salle, chemins (BFS depuis chaque cible, mis en cache), clients (machine à états), files d'attente, Hype, saleté, usure, personnel qui se déplace, prix et demande, prestige/franchises, hors-ligne, sauvegarde, état compact réseau |
| `js/render.js` | Rendu canvas : salle, équipements et personnages dessinés en code, bulles de pensée, aperçus |
| `js/ui.js` | Interface, écran titre, campagne, défi, classement, lobby multi |
| `js/net.js` | Multi temps réel (coop hôte/clients, guerre de quartier avec clients VIP et sabotages) et classement |
| `js/main.js` | Boucle, sauvegardes, modes |
| `test/bot.js` | Bot joueur : `node test/bot.js` (2 h simulées) |
| `test/mis.js` | Vérifie que chaque mission est faisable |
| `test/multi.py` + `test/mock-claude.js` | Coop et versus entre deux onglets avec une fausse `room` |

Règle clé : une pose qui couperait l'accès à un équipement ou à l'entrée est refusée (`PE.wouldBlock`).
La Hype récompense la variété : chaque copie d'un même équipement rapporte 20 % de Hype en moins.
