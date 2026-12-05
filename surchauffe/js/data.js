// Surchauffe — définitions de données (équilibrage ici, pas dans le code)
var DC = globalThis.DC || (globalThis.DC = {});

// cat: srv (rapporte), cool (refroidit), power (énergie), util
// heat: °C/s produits sur la case · kw: conso (négatif = production) · cool: capacité de refroidissement (°C/s retirés)
DC.BLOCKS = [
  {id:'pc',     cat:'srv',  name:'Vieux PC',            cost:50,     inc:1.5,    heat:6,   kw:.3, comp:['web',1],     flow:1, desc:'Le tout premier serveur. Il ronronne, il chauffe, il rapporte un peu.'},
  {id:'srv',    cat:'srv',  name:'Serveur 1U',          cost:250,    inc:5,    heat:10,  kw:.5, comp:['web',3],     flow:1, desc:'Le standard. Fiable tant qu’on le garde au frais.'},
  {id:'nas',    cat:'srv',  name:'Baie de stockage',    cost:900,    inc:9,    heat:6,   kw:.6, comp:['storage',5], unlock:'m1', flow:1, desc:'Des disques qui tournent. Chauffe peu, sert aux contrats Stockage.'},
  {id:'gpu',    cat:'srv',  name:'Serveur GPU',         cost:3200,   inc:32,   heat:26,  kw:2,  comp:['ai',4],      unlock:'m2', flow:1, desc:'Indispensable pour les contrats IA. Un radiateur qui fait des maths.'},
  {id:'miner',  cat:'srv',  name:'Mineur crypto',       cost:5500,   inc:55,   heat:40,  kw:3,  comp:['crypto',6],  unlock:'b3', flow:1, desc:'Revenu indexé sur le cours de la crypto. Énormément de chaleur.'},
  {id:'rack',   cat:'srv',  name:'Rack haute densité',  cost:22000,  inc:170,  heat:55,  kw:5,  comp:['web',25],    unlock:'m3', flow:1, desc:'Comme un frigo, mais à l’envers.'},
  {id:'tpu',    cat:'srv',  name:'Cluster IA',          cost:130000, inc:750,  heat:90,  kw:12, comp:['ai',40],     unlock:'m6', flow:1, desc:'Entraîne des modèles qui entraînent des modèles.'},
  {id:'quantum',cat:'srv',  name:'Ordinateur quantique',cost:1500000,inc:5500, heat:12,  kw:20, comp:['ai',120],    unlock:'m7', cold:15, desc:'Ne calcule que sous 15 °C. Au-dessus : décohérence, zéro revenu.'},
  {id:'cont',   cat:'srv',  name:'Conteneur serveur',   cost:90000,  inc:520,  heat:110, kw:11, comp:['web',90], size:2, unlock:'m8', desc:'Bloc 2×2 : un conteneur entier de serveurs. Énorme, chauffe partout à la fois.'},
  {id:'super',  cat:'srv',  name:'Supercalculateur',    cost:4000000,inc:16000,heat:300, kw:70, comp:['ai',500], size:2, unlock:'m9', desc:'Bloc 2×2. Le genre de machine qui a un prénom.'},
  {id:'lab',    cat:'srv',  name:'Labo R&D',            cost:900,    inc:0,    heat:5,   kw:.8, rp:1,           desc:'Produit des points de recherche (1/s).'},

  {id:'fan',    cat:'cool', name:'Ventilateur',         cost:80,     cool:9,   kw:.1, air:true,  desc:'Pas cher. Moins efficace quand l’ambiance est chaude.'},
  {id:'ac',     cat:'cool', name:'Clim',                cost:600,    cool:26,  kw:1.2, air:true, desc:'Tient 2 à 3 serveurs. Souffre en plein désert.'},
  {id:'water',  cat:'cool', name:'Watercooling',        cost:3500,   cool:70,  kw:.8, unlock:'t3', leak:true, desc:'Très puissant. Peut fuir et court-circuiter un voisin.'},
  {id:'aisle',  cat:'cool', name:'Allée froide',        cost:2500,   row:7,    kw:.5, unlock:'t4', desc:'Refroidit toute sa ligne de 7 °C/s par case.'},
  {id:'immer',  cat:'cool', name:'Bac d’immersion',     cost:30000,  cool:60,  kw:2,  immer:.75, unlock:'t5', desc:'Les 8 cases autour produisent 75 % de chaleur en moins.'},
  {id:'recov',  cat:'cool', name:'Récupérateur',        cost:7000,   cool:14,  kw:.5, recov:.6, unlock:'t6', desc:'Revend la chaleur des voisins au chauffage urbain.'},
  {id:'extract',cat:'cool', name:'Extracteur',          cost:1800,   ext:70,   kw:.6, unlock:'t4', desc:'Aspire l’air chaud : plus la case est chaude, plus il refroidit (jusqu’à 70 °C/s). Parfait dans une allée chaude.'},
  {id:'tower',  cat:'cool', name:'Tour de refroidissement',cost:45000,cool:240, kw:5, size:2, unlock:'t9', desc:'Bloc 2×2. Refroidit massivement les 4 cases qu’elle occupe.'},
  {id:'radiat', cat:'cool', name:'Radiateur',           cost:4000,   kw:.2,  rad:5, unlock:'e6', desc:'Multiplie par 5 l’évacuation de chaleur des 9 cases autour. Vital en orbite.'},

  {id:'gen',    cat:'power',name:'Groupe électrogène',  cost:3000,   heat:10,  kw:-8,  fuel:3, unlock:'e1', desc:'+8 kW, mais brûle 3 $/s de gasoil et chauffe.'},
  {id:'solar',  cat:'power',name:'Panneau solaire',     cost:2500,   kw:0, solar:3.5, unlock:'e2', desc:'Jusqu’à +3,5 kW gratuits le jour. Rien la nuit.'},
  {id:'batt',   cat:'power',name:'Batterie',            cost:5000,   kw:0, batt:3000, unlock:'e3', desc:'Se charge la nuit (électricité pas chère), se vide le jour.'},
  {id:'ups',    cat:'power',name:'Onduleur',            cost:1200,   kw:0, ups:30, desc:'Retarde un blackout de 30 s quand tu dépasses la capacité.'},
  {id:'reactor',cat:'power',name:'Mini-réacteur',       cost:400000, heat:45,  kw:-250, unlock:'e5', desc:'+250 kW. S’il prend feu, il emporte tout dans un rayon de 2 cases.'},
];
DC.B = Object.fromEntries(DC.BLOCKS.map(b => [b.id, b]));

DC.CATS = [{id:'srv',name:'Serveurs'},{id:'cool',name:'Refroidissement'},{id:'power',name:'Énergie'}];

// Arbre techno — x/y = position dans l'écran recherche (colonnes = branches)
DC.TECHS = [
  {id:'t1',br:0,y:0,name:'Pâte thermique',   cost:15,   req:[],          fx:{heat:-.10},     desc:'-10 % de chaleur produite.'},
  {id:'t2',br:0,y:1,name:'Clims inverter',   cost:80,   req:['t1'],      fx:{cool:.25},      desc:'+25 % de refroidissement.'},
  {id:'t7',br:0,y:2,name:'Seuils relevés',   cost:450,  req:['t2'],      fx:{thr:10},        desc:'Throttling à 80 °C, incendie à 110 °C.'},
  {id:'t3',br:0,y:2,name:'Watercooling',     cost:220,  req:['t2'],      fx:{},              desc:'Débloque le watercooling.'},
  {id:'t4',br:0,y:3,name:'Allée froide',     cost:350,  req:['t2'],      fx:{},              desc:'Débloque l’allée froide.'},
  {id:'t6',br:0,y:3,name:'Récup. de chaleur',cost:700,  req:['t3'],      fx:{},              desc:'La chaleur devient un revenu.'},
  {id:'t5',br:0,y:4,name:'Immersion',        cost:1800, req:['t3'],      fx:{},              desc:'Débloque le bac d’immersion.'},
  {id:'t10',br:0,y:1,name:'Maintenance prédictive',cost:500,req:['t1'],fx:{wear:-.5},desc:'Le matériel s’use 2× moins vite.'},
  {id:'t9',br:0,y:4,name:'Tours de refroidissement',cost:2200,req:['t4'],fx:{},desc:'Débloque la tour de refroidissement (2×2).'},
  {id:'t8',br:0,y:5,name:'Supraconducteurs', cost:9000, req:['t5','t7'], fx:{heat:-.20,cool:.25}, desc:'-20 % de chaleur, +25 % de froid.'},

  {id:'m1',br:1,y:0,name:'Stockage',         cost:25,   req:[],          fx:{},              desc:'Débloque la baie de stockage.'},
  {id:'m4',br:1,y:1,name:'Firmware optimisé',cost:150,  req:['m1'],      fx:{inc:.15},       desc:'+15 % de revenus.'},
  {id:'m2',br:1,y:1,name:'GPU',              cost:70,   req:['m1'],      fx:{},              desc:'Débloque le serveur GPU.'},
  {id:'m5',br:1,y:2,name:'Overclocking',     cost:900,  req:['m4'],      fx:{inc:.30,heat:.15}, desc:'+30 % de revenus, mais +15 % de chaleur.'},
  {id:'m3',br:1,y:2,name:'Haute densité',    cost:450,  req:['m2'],      fx:{},              desc:'Débloque le rack haute densité.'},
  {id:'m6',br:1,y:3,name:'Clusters IA',      cost:3000, req:['m3'],      fx:{},              desc:'Débloque le cluster IA.'},
  {id:'m8',br:1,y:4,name:'Conteneurs',       cost:4500, req:['m3'],      fx:{},              desc:'Débloque le conteneur serveur (2×2).'},
  {id:'m9',br:1,y:6,name:'Exascale',         cost:80000,req:['m7','m8'], fx:{},              desc:'Débloque le supercalculateur (2×2).'},
  {id:'m7',br:1,y:5,name:'Quantique',        cost:20000,req:['m6','t8'], fx:{},              desc:'Débloque l’ordinateur quantique.'},

  {id:'e1',br:2,y:0,name:'Groupe électrogène',cost:40,  req:[],          fx:{},              desc:'Débloque le groupe électrogène.'},
  {id:'e4',br:2,y:1,name:'Alim. efficace',   cost:300,  req:['e1'],      fx:{kw:-.20},       desc:'-20 % de consommation.'},
  {id:'e2',br:2,y:1,name:'Solaire',          cost:120,  req:['e1'],      fx:{},              desc:'Débloque le panneau solaire.'},
  {id:'e3',br:2,y:2,name:'Batteries',        cost:280,  req:['e2'],      fx:{},              desc:'Débloque la batterie.'},
  {id:'e6',br:2,y:2,name:'Radiateurs',       cost:400,  req:['e4'],      fx:{},              desc:'Débloque le radiateur.'},
  {id:'e5',br:2,y:4,name:'Fission compacte', cost:12000,req:['e3','e4'], fx:{},              desc:'Débloque le mini-réacteur.'},

  {id:'b1',br:3,y:0,name:'Service client',   cost:30,   req:[],          fx:{slots:1},       desc:'+1 contrat actif en même temps.'},
  {id:'b2',br:3,y:1,name:'Négociation',      cost:160,  req:['b1'],      fx:{elec:-.25},     desc:'-25 % sur la facture d’électricité.'},
  {id:'b3',br:3,y:1,name:'Crypto',           cost:220,  req:['b1'],      fx:{},              desc:'Débloque le mineur crypto.'},
  {id:'b4',br:3,y:2,name:'Marketing',        cost:450,  req:['b2'],      fx:{reward:.30},    desc:'+30 % sur les récompenses de contrats.'},
  {id:'b5',br:3,y:3,name:'Lobbying',         cost:1600, req:['b4'],      fx:{slots:2,rep:.5},desc:'+2 contrats actifs, +50 % de réputation gagnée.'},
  {id:'b6',br:3,y:4,name:'Introduction en bourse',cost:15000,req:['b5'],fx:{shares:.5},  desc:'+50 % d’Actions gagnées au prestige.'},
];
DC.T = Object.fromEntries(DC.TECHS.map(t => [t.id, t]));
DC.BRANCHES = ['Thermique','Matériel','Énergie','Business'];

DC.STAFF = [
  {id:'tech',   name:'Technicien',     base:400,  sal:1.5, max:5, desc:l=>`Éteint les incendies en ${Math.max(1,6-l*1.2).toFixed(1)} s et rebranche ce qui est débranché.`},
  {id:'eng',    name:'Ingénieur clim', base:1500, sal:4,   max:5, desc:l=>`+${l*10} % de refroidissement.`},
  {id:'sales',  name:'Commercial',     base:1000, sal:2.5, max:5, desc:l=>`Accepte tout seul le meilleur contrat faisable. +${l*5} % de récompense.`},
  {id:'manager',name:'Manager',        base:5000, sal:6,   max:5, desc:l=>`Hors-ligne : jusqu’à ${8+l*2} h, à ${50+l*8} % d’efficacité.`},
];
DC.S = Object.fromEntries(DC.STAFF.map(s => [s.id, s]));

// Contrat électrique : capacité réseau (kW) et prix
DC.GRID = [{cap:6,cost:0},{cap:15,cost:800},{cap:35,cost:4500},{cap:80,cost:20000},{cap:180,cost:90000},{cap:420,cost:400000},{cap:1000,cost:1800000}];

DC.SITES = [
  {id:'garage', name:'Garage',          amb:25, diss:1,   sun:1,   price:1,   cool:1,   start:[6,4],  max:[10,7],  req:0,  storm:0, air:1, desc:'Le tutoriel. Petite surface, électricité normale.'},
  {id:'depot',  name:'Entrepôt',        amb:22, diss:1,   sun:.8,  price:1.4, cool:1,   start:[8,6],  max:[14,10], req:1,  storm:0, air:1, desc:'Beaucoup de place, électricité chère.'},
  {id:'iceland',name:'Islande',         amb:5,  diss:1.2, sun:.5,  price:.7,  cool:1.2, start:[8,6],  max:[14,10], req:10, storm:2, air:1, desc:'Froid gratuit et énergie pas chère, mais tempêtes qui coupent le réseau.'},
  {id:'desert', name:'Désert',          amb:40, diss:.9,  sun:2.2, price:.9,  cool:1,   start:[9,6],  max:[16,11], req:30, air:1, storm:0, heatwave:2, desc:'Soleil énorme pour le solaire, mais tout chauffe.'},
  {id:'ocean',  name:'Fond marin',      amb:4,  diss:1.4, sun:0,   price:1.2, cool:1.3, start:[8,8],  max:[16,12], req:80, air:.6, storm:0, shark:true, desc:'Refroidissement record. Les requins mordent les câbles.'},
  {id:'orbit',  name:'Orbite',          amb:10, diss:.12, sun:3,   price:2,   cool:1,   start:[10,8], max:[20,14], req:200, air:.15, storm:0, desc:'La chaleur ne s’évacue presque pas et les ventilos brassent du vide : radiateurs et watercooling obligatoires.'},
];
DC.SITE = Object.fromEntries(DC.SITES.map(s => [s.id, s]));

DC.CLIENTS = [
  {name:'Le blog de cuisine de tata',        rep:0,  types:['web'],               up:.80},
  {name:'Un serveur Minecraft',              rep:4,  types:['web','storage'],     up:.85},
  {name:'La startup de livraison de kebab',  rep:12, types:['web','storage'],     up:.88},
  {name:'Une ferme de bots TikTok',          rep:24, types:['storage','web','crypto'], up:.90},
  {name:'Une IA qui écrit des poèmes',       rep:38, types:['ai'],                up:.92},
  {name:'Le Gouvernement',                   rep:52, types:['web','storage','ai'],up:.98},
  {name:'Une IA qui veut entraîner une IA',  rep:68, types:['ai','crypto'],       up:.95},
  {name:'Un signal venu de l’espace',        rep:85, types:['ai','storage','crypto','web'], up:.97},
];
DC.CTYPE = {web:{name:'Web',rate:.55,col:'#52b7ff'},storage:{name:'Stockage',rate:.5,col:'#b48cff'},ai:{name:'IA',rate:2,col:'#ff7ab8'},crypto:{name:'Crypto',rate:1.4,col:'#ffcf4d'}};

DC.EVENTS = [
  {id:'heatwave', name:'Canicule',           dur:60, w:3, desc:'+15 °C d’ambiance.'},
  {id:'spike',    name:'Pic de trafic',      dur:40, w:3, desc:'Revenus ×2, chaleur ×1,5.'},
  {id:'outage',   name:'Panne réseau',       dur:45, w:2, desc:'Capacité du réseau à 60 %.'},
  {id:'intern',   name:'Stagiaire en visite',dur:1,  w:2, desc:'Il va débrancher un truc. Clique dessus pour rebrancher.'},
  {id:'inspect',  name:'Inspection',         dur:30, w:2, desc:'Garde toutes les cases sous 80 °C pendant 30 s pour un bonus.'},
  {id:'mouse',    name:'Souris dans les câbles', dur:1, w:3, desc:'Clique dessus avant qu’elle ronge un bloc.'},
  {id:'friday',   name:'Black Friday',       dur:60, w:1, desc:'Revenus ×3 et chaleur ×1,8 pendant 60 s. Tiens bon !'},
  {id:'cboom',    name:'Crypto en folie',    dur:90, w:1, need:'miner', desc:'Cours de la crypto ×2,5.'},
  {id:'ccrash',   name:'Krach crypto',       dur:90, w:1, need:'miner', desc:'Cours de la crypto ×0,3.'},
];
DC.EV = Object.fromEntries(DC.EVENTS.map(e => [e.id, e]));

DC.ACH = [
  {id:'first', name:'Premier octet',       desc:'Poser ton premier bloc.'},
  {id:'k10',   name:'Startup',             desc:'Gagner 10 000 $ au total.'},
  {id:'m1',    name:'Millionnaire',        desc:'Gagner 1 000 000 $ au total.'},
  {id:'b1',    name:'Licorne',             desc:'Gagner 1 milliard $ au total.'},
  {id:'fire',  name:'Ça sent le cramé',    desc:'Ton premier incendie.'},
  {id:'fire50',name:'Pyromane',            desc:'50 incendies.'},
  {id:'c10',   name:'Fournisseur sérieux', desc:'Réussir 10 contrats.'},
  {id:'gov',   name:'Secret défense',      desc:'Réussir un contrat du Gouvernement.'},
  {id:'space', name:'Premier contact',     desc:'Réussir un contrat venu de l’espace.'},
  {id:'dark',  name:'Noir complet',        desc:'Ton premier blackout.'},
  {id:'full',  name:'Tetris',              desc:'Remplir toute la grille.'},
  {id:'zero',  name:'Zéro absolu',         desc:'Une case sous 0 °C.'},
  {id:'quant', name:'Superposition',       desc:'Faire tourner un ordinateur quantique.'},
  {id:'prest', name:'Nouveau départ',      desc:'Ton premier prestige.'},
  {id:'orbit', name:'Dans les étoiles',    desc:'Ouvrir un site en orbite.'},
  {id:'melt',  name:'Tchernobyl du pauvre',desc:'Faire fondre un réacteur.'},
];

DC.TUTO = [
  {k:'place_pc',  t:'Pose un Vieux PC sur la grille (onglet Serveurs, puis clic sur une case).'},
  {k:'place_cool',t:'Il chauffe ! Pose un Ventilateur juste à côté : la chaleur coule vers lui.'},
  {k:'contract',  t:'Ouvre l’onglet Contrats et accepte une offre faisable (en vert).'},
  {k:'lab',       t:'Construis un Labo R&D pour produire des points de recherche.'},
  {k:'tech',      t:'Dépense tes points dans l’onglet Recherche.'},
  {k:'heatmap',   t:'Astuce : touche H pour la carte de chaleur, clic droit pour revendre, M pour déplacer.'},
];

// ---------- campagne ----------
// goals : conditions à remplir EN MÊME TEMPS pendant `hold` secondes · limit : temps max (s de jeu) · stars : [3★ sous X s, 2★ sous Y s]
const G = {
  earned:n=>({t:`Gagner ${n.toLocaleString('fr-FR')} $ au total`, c:S=>S.stats.earned>=n, p:S=>S.stats.earned/n}),
  net:n=>({t:`Revenu net ≥ ${n} $/s`, c:S=>(S._d&&S._d.net||0)>=n, p:S=>(S._d&&S._d.net||0)/n}),
  srv:n=>({t:`${n} serveurs qui tournent`, c:S=>(S._d&&S._d.srv||0)>=n, p:S=>(S._d&&S._d.srv||0)/n}),
  maxT:n=>({t:`Aucune case au-dessus de ${n} °C`, c:S=>(S._d&&S._d.maxT||0)<n}),
  done:n=>({t:`Réussir ${n} contrats`, c:S=>S.stats.done>=n, p:S=>S.stats.done/n}),
  prod:n=>({t:`Produire ${n} kW sur place`, c:S=>(S._d&&S._d.kwProd||0)>=n, p:S=>(S._d&&S._d.kwProd||0)/n}),
  comp:(k,n)=>({t:`${n} de calcul ${k==='ai'?'IA':k==='web'?'Web':k}`, c:S=>(S._d&&S._d.comp[k]||0)>=n, p:S=>(S._d&&S._d.comp[k]||0)/n}),
  block:(id,n)=>({t:`Avoir ${n} × ${DC.B[id].name}`, c:S=>S.cells.filter(c=>c.b&&c.b.id===id).length>=n, p:S=>S.cells.filter(c=>c.b&&c.b.id===id).length/n}),
};
DC.MISSIONS = [
  {id:'m1', name:'Le garage de tonton', site:'garage', boss:'Tonton Gérard', brief:'J’te prête mon garage. Fais tourner deux-trois machines, rapporte-moi 2 000 balles et on en parle plus.',
   start:{money:300}, goals:[G.earned(2000)], hold:0, limit:900, stars:[300,480]},
  {id:'m2', name:'Pas de fumée sans feu', site:'garage', boss:'Tonton Gérard', brief:'Huit serveurs en même temps, et SANS cramer le garage. Pendant 2 minutes. Ta tante surveille.',
   start:{money:3000}, goals:[G.srv(8), G.maxT(70)], hold:120, limit:900, fail:S=>S.stats.fires>0?'Un incendie ! Tata a appelé les pompiers.':null, stars:[240,420]},
  {id:'m3', name:'Le blog de tata', site:'garage', boss:'Tata Josiane', brief:'Mon blog de cuisine explose ! Il me faut un hébergeur sérieux : réussis 4 contrats sans en rater un seul.',
   start:{money:1500,techs:['b1']}, goals:[G.done(4)], hold:0, limit:1200, fail:S=>S.stats.failed>0?'Un contrat raté. Tata est déçue.':null, stars:[480,780]},
  {id:'m4', name:'Allée chaude, allée froide', site:'depot', boss:'Inès, ingénieure', brief:'Ici on fait les choses bien. Oriente tes serveurs (touche R) pour souffler dans une allée chaude, et tiens 100 $/s sans dépasser 65 °C.',
   start:{money:12000,rp:200,techs:['t1','t2','t4']}, goals:[G.net(100), G.maxT(65)], hold:60, limit:1200, stars:[420,720]},
  {id:'m5', name:'Canicule à Lyon', site:'depot', boss:'Inès, ingénieure', brief:'+12 °C dehors toute la journée et des clims qui souffrent. Gagne 60 k$ en moins de 20 minutes, maximum 2 incendies.',
   start:{money:8000,rp:300,techs:['t1','t2']}, rules:{amb:12}, goals:[G.earned(60000)], hold:0, limit:1200, fail:S=>S.stats.fires>2?'Trop d’incendies.':null, stars:[660,960]},
  {id:'m6', name:'Le soleil du désert', site:'desert', boss:'Karim, investisseur', brief:'Électricité hors de prix, soleil gratuit. Produis 30 kW sur place et fais 300 $/s net.',
   start:{money:40000,rp:500,techs:['e1','e2','e3','m1','m2']}, rules:{elec:2}, goals:[G.prod(30), G.net(300)], hold:30, limit:1500, stars:[600,1000]},
  {id:'m7', name:'L’IA des poèmes', site:'iceland', boss:'POÈTE-3000', brief:'JE VEUX 60 DE CALCUL IA. MAINTENANT. LES TEMPÊTES NE SONT PAS MON PROBLÈME.',
   start:{money:60000,rp:800,techs:['m1','m2','t1','t2','t3']}, rules:{evRate:1.8}, goals:[G.comp('ai',60)], hold:60, limit:1500, stars:[540,900]},
  {id:'m8', name:'Le conteneur', site:'depot', boss:'Karim, investisseur', brief:'J’ai acheté un conteneur entier de serveurs. Pose-le, refroidis-le, et fais 1 500 $/s.',
   start:{money:260000,rp:3000,techs:['t1','t2','t3','t4','m1','m2','m3','m8','e1','e4','b1']}, goals:[G.block('cont',1), G.net(1500)], hold:45, limit:1500, stars:[480,840]},
  {id:'m9', name:'Fond marin', site:'ocean', boss:'Capitaine Mireille', brief:'Froid gratuit, mais les requins adorent les câbles. Tiens 5 000 $/s pendant 90 s.',
   start:{money:500000,rp:5000,techs:['t1','t2','t3','t4','t10','m1','m2','m3','m4','e1','e4','b1','b2']}, goals:[G.net(5000)], hold:90, limit:1800, stars:[720,1200]},
  {id:'m10',name:'Orbite basse', site:'orbit', boss:'Agence spatiale', brief:'Pas d’air, pas de ventilos, la chaleur reste là. Fais 15 000 $/s en orbite, zéro incendie.',
   start:{money:1500000,rp:20000,techs:['t1','t2','t3','t4','t5','t10','m1','m2','m3','m4','m6','e1','e2','e3','e4','e6','b1','b2']}, goals:[G.net(15000)], hold:60, limit:2400, fail:S=>S.stats.fires>0?'Un incendie en orbite. Mission perdue.':null, stars:[900,1500]},
];

// ---------- défi de la semaine ----------
DC.WEEKLY_MODS = [
  {name:'Canicule permanente',    desc:'+12 °C d’ambiance tout le temps.',           rules:{amb:12}},
  {name:'Électricité hors de prix',desc:'Facture d’électricité ×2,5.',                 rules:{elec:2.5}},
  {name:'Sans clim',              desc:'Clims interdites : ventilos, eau et extracteurs seulement.', rules:{forbid:['ac']}},
  {name:'Nid à souris',           desc:'Événements 2× plus fréquents.',               rules:{evRate:2}},
  {name:'Matériel d’occasion',    desc:'Le matériel s’use 3× plus vite.',             rules:{wear:3}},
  {name:'Vents frais',            desc:'-8 °C d’ambiance mais électricité ×1,5.',     rules:{amb:-8,elec:1.5}},
];
DC.WEEKLY_SITES = ['garage','depot','iceland','desert'];
DC.WEEKLY_TIME = 900; // 15 min de jeu
