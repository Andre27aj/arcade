# Pump Empire

Gym tycoon en JavaScript pur, sans dépendance ni build. Ouvre `index.html`, ou [joue en ligne](https://ajoaquim.com/arcade/pump/). Fait partie de l'[Arcade](../README.md).

## Structure

| Fichier | Rôle |
|---|---|
| `js/data.js` | Équilibrage : équipements, archétypes de clients, personnel, quartiers, événements, succès, campagne, défi hebdo |
| `js/meta.js` | Méta-progression et contenu long : savoir-faire (arbre de 16 compétences), héritage permanent payé en lauriers, étoiles de quartier, contrats tournants, abonnements, poulains et compétitions, investissement dans les franchises, progression du personnel, Panthéon sans fin |
| `js/sim.js` | Simulation pure : plan de la salle, chemins (BFS depuis chaque cible, mis en cache), clients (machine à états), files d'attente, Hype, saleté, usure, personnel qui se déplace, prix et demande, prestige/franchises, hors-ligne, sauvegarde, état compact réseau |
| `js/render.js` | Rendu canvas : salle, équipements et personnages dessinés en code, bulles de pensée, aperçus |
| `js/ui.js` | Interface, écran titre, campagne, défi, classement, lobby multi |
| `js/net.js` | Multi temps réel (coop hôte/clients, guerre de quartier avec clients VIP et sabotages) et classement |
| `js/main.js` | Boucle, sauvegardes, modes |
| `test/bot.js` | Bot joueur : `node test/bot.js` (2 h simulées) |
| `test/mis.js` | Vérifie que chaque mission est faisable |
| `test/multi.py` + `test/mock-claude.js` | Coop et versus entre deux onglets avec une fausse `room` |

Règle clé : une pose qui couperait l'accès à un équipement ou à l'entrée est refusée (`PE.wouldBlock`).
La Hype récompense la variété : chaque copie d'un même équipement rapporte 25 % de Hype en moins.

## Progression longue
- **Lauriers** (monnaie permanente) : prestige, étoiles de quartier (3 par quartier, 2 lauriers chacune), premiers titres de compétition, parfois les contrats. Ils achètent l'**Héritage** (15 bonus permanents).
- **Savoir-faire** : arbre de 16 compétences acheté avec de l'argent, remis à zéro à chaque quartier (coût en hausse avec les prestiges).
- **Contrats** : 3 objectifs tournants (+1 avec l'héritage), relançables contre de l'argent.
- **Poulains** : clients suivis qui montent de niveau et disputent régional → national → Europe → monde.
- **Panthéon** : dernier quartier, rejouable sans fin, chaque passage monte d'un rang (loyers et revenus en hausse).
- Campagne de 20 missions.

## Rythme mesuré par le bot (jeu optimal, donc plus rapide qu'un humain)
Premier prestige ≈ 45 min, Olympe ≈ 4 h, Panthéon après 5 h, puis mode sans fin.
