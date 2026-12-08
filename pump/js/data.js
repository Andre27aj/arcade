// Pump Empire — données (tout l'équilibrage est ici)
var PE = globalThis.PE || (globalThis.PE = {});

PE.MUSCLES = {arms:'Bras', chest:'Pecs', back:'Dos', legs:'Jambes', calves:'Mollets', cardio:'Cardio'};

// cat: mach (machine), zone (service), deco · size [w,h] en cases · use [min,max] s · hype · unlock = Hype minimale
PE.ITEMS = [
  {id:'dumb',   cat:'mach', name:'Haltères',            size:[1,1], cost:60,    mus:['arms','chest'],  use:[5,8],  comfort:1,   hype:2,  unlock:0,   col:'#9aa4b5', desc:'Le premier achat de toute salle.'},
  {id:'tread',  cat:'mach', name:'Tapis de course',     size:[1,2], cost:150,   mus:['cardio'],        use:[8,12], comfort:1.5, hype:3,  unlock:0,   col:'#4f5b73', power:1, desc:'Les débutants l’adorent. S’arrête pendant les coupures.'},
  {id:'bench',  cat:'mach', name:'Banc + barre',        size:[2,1], cost:220,   mus:['chest','arms'],  use:[6,9],  comfort:2,   hype:5,  unlock:0,   col:'#b5523b', desc:'Le lundi, tout le monde le veut.'},
  {id:'bike',   cat:'mach', name:'Vélo',                size:[1,1], cost:120,   mus:['cardio','legs'], use:[7,10], comfort:1.5, hype:2,  unlock:5,   col:'#3f8f6a', power:1, desc:'Cardio tranquille.'},
  {id:'calf',   cat:'mach', name:'Machine à mollets',   size:[1,1], cost:160,   mus:['calves'],        use:[5,7],  comfort:1.5, hype:2,  unlock:10,  col:'#7a6aa8', desc:'Personne ne s’en sert… sauf un client légendaire.'},
  {id:'bag',    cat:'mach', name:'Sac de frappe',       size:[1,1], cost:200,   mus:['cardio','arms'], use:[5,8],  comfort:1.5, hype:3,  unlock:10,  col:'#a83a3a', desc:'Pour se défouler.'},
  {id:'cable',  cat:'mach', name:'Poulie vis-à-vis',    size:[2,1], cost:380,   mus:['chest','back'],  use:[6,9],  comfort:2,   hype:6,  unlock:15,  col:'#5a7a9a', desc:'Polyvalente, pecs et dos.'},
  {id:'press',  cat:'mach', name:'Presse à cuisses',    size:[2,2], cost:450,   mus:['legs'],          use:[7,10], comfort:2.5, hype:7,  unlock:20,  col:'#8a6a3a', desc:'Le leg day sans souffrir (trop).'},
  {id:'smith',  cat:'mach', name:'Smith machine',       size:[2,2], cost:400,   mus:['legs','chest'],  use:[6,9],  comfort:2,   hype:4,  unlock:25,  col:'#6a6a7a', smith:1, desc:'Pratique… mais les powerlifters la détestent.'},
  {id:'rack',   cat:'mach', name:'Rack à squat',        size:[2,2], cost:500,   mus:['legs','back'],   use:[7,11], comfort:2.5, hype:9,  unlock:30,  col:'#d6a02a', heavy:1, desc:'Sans rack, les gros ne viennent pas.'},
  {id:'row',    cat:'mach', name:'Rameur',              size:[1,2], cost:260,   mus:['cardio','back'], use:[7,10], comfort:2,   hype:4,  unlock:40,  col:'#3a7a8a', power:1, desc:'Cardio complet.'},
  {id:'dead',   cat:'mach', name:'Plateforme deadlift', size:[2,2], cost:700,   mus:['back','legs'],   use:[7,10], comfort:2,   hype:10, unlock:50,  col:'#3a3a3a', heavy:1, noise:1, desc:'Bruyante : les débutants à côté râlent.'},
  {id:'kettle', cat:'mach', name:'Kettlebells',         size:[1,1], cost:140,   mus:['arms','legs'],   use:[5,8],  comfort:1.5, hype:2,  unlock:8,   col:'#5a5a62', xfit:1, desc:'Les CrossFitteurs ne jurent que par elles.'},
  {id:'pull',   cat:'mach', name:'Barre de traction',   size:[1,1], cost:180,   mus:['back','arms'],   use:[5,8],  comfort:1.5, hype:2,  unlock:12,  col:'#8a8f9a', xfit:1, desc:'Le dos en V, version gratuite.'},
  {id:'stair',  cat:'mach', name:'Stairmaster',         size:[1,2], cost:420,   mus:['cardio','calves'], use:[8,12], comfort:2, hype:4,  unlock:35,  col:'#3a5a7a', power:1, desc:'L’escalier infini. Cardio et mollets.'},
  {id:'hack',   cat:'mach', name:'Hack squat',          size:[2,2], cost:650,   mus:['legs'],          use:[7,10], comfort:2.5, hype:6,  unlock:45,  col:'#7a4a3a', heavy:1, desc:'Des cuisses en béton armé.'},
  {id:'ring',   cat:'mach', name:'Ring de boxe',        size:[3,3], cost:1800,  mus:['cardio','arms'], use:[8,12], comfort:3,   hype:10, unlock:70,  col:'#c0392b', ring:1, desc:'Les boxeurs viennent pour lui. Un vrai spectacle.'},
  {id:'legend', cat:'mach', name:'Barre d’une tonne',   size:[2,2], cost:60000, mus:['legs','back','chest'], use:[10,14], comfort:4, hype:60, unlock:250, col:'#ffd166', heavy:1, legend:1, desc:'Seuls les demi-dieux la soulèvent.'},

  {id:'desk',   cat:'zone', name:'Accueil',             size:[2,1], cost:100,   hype:0,  unlock:0,  col:'#e9b872', desk:1, max:1, desc:'Obligatoire : les clients paient ici.'},
  {id:'locker', cat:'zone', name:'Vestiaires',          size:[2,2], cost:400,   hype:6,  unlock:0,  col:'#6a8ab0', locker:1, desc:'Sans vestiaires, les clients sont moins contents.'},
  {id:'shower', cat:'zone', name:'Douches',             size:[1,2], cost:350,   hype:4,  unlock:5,  col:'#7ad0e0', shower:1, desc:'Après l’effort. Satisfaction en hausse.'},
  {id:'bar',    cat:'zone', name:'Bar à shakers',       size:[2,1], cost:600,   hype:5,  unlock:15, col:'#ff8a3d', bar:1, desc:'Les clients achètent un shaker après la séance.'},
  {id:'mirror', cat:'zone', name:'Coin miroirs',        size:[1,1], cost:150,   hype:3,  unlock:20, col:'#cfe3ff', mirror:1, desc:'Les influenceurs ne viennent pas sans.'},
  {id:'shop',   cat:'zone', name:'Boutique compléments',size:[2,1], cost:900,   hype:3,  unlock:25, col:'#5ee08a', shop:1, desc:'Whey, créatine, t-shirts : un client sur trois achète en partant.'},
  {id:'studio', cat:'zone', name:'Studio de cours',     size:[3,2], cost:2500,  hype:6,  unlock:40, col:'#c49bff', studio:1, desc:'Un cours collectif toutes les 60 s : chaque client présent paie un petit supplément.'},
  {id:'sauna',  cat:'zone', name:'Sauna',               size:[2,2], cost:3000,  hype:5,  unlock:60, col:'#c9965a', sauna:1, desc:'Après la douche : satisfaction +12 et quelques euros de plus.'},
  {id:'pbox',   cat:'zone', name:'Box de coaching privé',size:[2,1], cost:4000, hype:4,  unlock:80, col:'#ff8a3d', pbox:1, desc:'Les clients qui paient ×2 ou plus prennent une séance privée.'},
  {id:'fount',  cat:'zone', name:'Fontaine à eau',      size:[1,1], cost:80,    hype:1,  unlock:0,  col:'#4fd1ff', fount:1, desc:'+20 % de patience pour tout le monde (une seule suffit).'},

  {id:'plant',  cat:'deco', name:'Plante verte',        size:[1,1], cost:40,    hype:1,  unlock:0,  col:'#5ee08a', desc:'Ça fait propre.'},
  {id:'speak',  cat:'deco', name:'Enceinte',            size:[1,1], cost:250,   hype:4,  unlock:5,  col:'#2a2a33', desc:'Du phonk à fond.'},
  {id:'neon',   cat:'deco', name:'Néon « No pain »',    size:[1,1], cost:300,   hype:5,  unlock:30, col:'#ff5d8f', desc:'Motivation garantie.'},
  {id:'chalk',  cat:'deco', name:'Station de craie',    size:[1,1], cost:220,   hype:1,  unlock:30, col:'#eeeeee', chalk:1, desc:'Les powerlifters et bodybuilders sont plus contents.'},
  {id:'tv',     cat:'deco', name:'Écrans TV',           size:[1,1], cost:450,   hype:3,  unlock:15, col:'#2a3a5a', desc:'Clips et chaînes de sport en boucle.'},
  {id:'mural',  cat:'deco', name:'Fresque murale',      size:[2,1], cost:1200,  hype:6,  unlock:45, col:'#ff5d8f', desc:'Un graffeur du quartier a signé ton mur.'},
  {id:'trophy', cat:'deco', name:'Vitrine à trophées',  size:[1,1], cost:2000,  hype:3,  unlock:60, col:'#ffd166', trophy:1, desc:'+2 de Hype par compétition gagnée par tes poulains (max +40).'},
  {id:'statue', cat:'deco', name:'Statue du Champion',  size:[2,2], cost:5000,  hype:30, unlock:100,col:'#c9b27a', desc:'Un colosse en bronze. Les pros adorent.'},
];
PE.I = Object.fromEntries(PE.ITEMS.map(x => [x.id, x]));
PE.CATS = [{id:'mach',name:'Machines'},{id:'zone',name:'Services'},{id:'deco',name:'Déco'}];

// archétypes de clients · pay = multiplicateur du prix d'entrée · size = corpulence (visuel) · pat = patience (s)
PE.ARCH = [
  {id:'noob',  name:'Débutant motivé',    hype:0,   pay:1,   size:1,   pat:22, w:5, prog:()=>['cardio','arms','chest'],                 col:'#7ad0e0', think:['C’est quoi cette machine ?','J’ai mal partout.','Je reviens demain… peut-être.']},
  {id:'reg',   name:'Habitué',            hype:0,   pay:1.2, size:1.1, pat:40, w:5, prog:'mix',                                         col:'#5ee08a', think:['Comme d’hab.','Salut l’accueil !','Encore une bonne séance.']},
  {id:'mamie', name:'Mamie active',       hype:10,  pay:1,   size:.9,  pat:60, w:3, prog:()=>['cardio','cardio','legs'],                col:'#d9a6ff', think:['À mon âge, je pédale encore !','Quelle belle salle.','Les jeunes vont trop vite.']},
  {id:'influ', name:'Influenceur·se',     hype:30,  pay:1.5, size:1,   pat:30, w:3, prog:()=>['arms','chest','arms'],    mirror:1,         col:'#ff8ad8', think:['Story !','La lumière est parfaite ici.','Abonnez-vous !']},
  {id:'power', name:'Powerlifter',        hype:50,  pay:2,   size:1.5, pat:45, w:3, prog:()=>['legs','back','chest'],    heavy:1, nosmith:1, col:'#ff8a3d', think:['Qui a mis une Smith machine ici ?!','Nouveau PR !','Craie. Il me faut de la craie.']},
  {id:'bb',    name:'Bodybuilder',        hype:80,  pay:2.5, size:1.7, pat:50, w:3, prog:'split',                                       col:'#ffd166', think:['Leg day, pas négociable.','Le pump est réel.','Trop de monde au banc…']},
  {id:'calf',  name:'Le Gars des Mollets',hype:100, pay:3,   size:1.3, pat:70, w:1, prog:()=>['calves','calves','calves','calves'],     col:'#b48cff', think:['Les mollets, c’est la vie.','Enfin une vraie machine à mollets.','…']},
  {id:'pro',   name:'Pro en prépa',       hype:150, pay:4,   size:1.9, pat:40, w:2, prog:'split', lvl2:1,                            col:'#ff5a6e', think:['Matériel premium ou rien.','Prépa compète dans 6 semaines.','Pas le temps de discuter.']},
  {id:'god',   name:'Demi-dieu',          hype:300, pay:10,  size:2.4, pat:90, w:1, prog:()=>['legs','back','chest'], legend:1,             col:'#fff3b0', think:['Mortel, apporte-moi la barre.','Une tonne ? Pour l’échauffement.','…']},
  {id:'etud',  name:'Étudiant fauché',    hype:5,   pay:.7,  size:.95, pat:28, w:4, prog:'mix',                                         col:'#9ad0ff', think:['C’est la fin du mois…','Je révise entre deux séries.','Y a une réduc étudiante ?']},
  {id:'xfit',  name:'CrossFitteur',       hype:35,  pay:1.8, size:1.3, pat:35, w:3, prog:()=>['arms','legs','back','cardio'], xfit:1,     col:'#ff4f9a', think:['WOD du jour : souffrance.','Il me faut des kettlebells.','Tu fais du CrossFit ? Moi oui.']},
  {id:'boxer', name:'Boxeur',             hype:60,  pay:2.2, size:1.35,pat:40, w:3, prog:()=>['cardio','arms','cardio'], ring:1,            col:'#e04a4a', think:['Un ring, enfin.','Jab, jab, crochet.','Le sac a pris cher.']},
];
PE.A = Object.fromEntries(PE.ARCH.map(a => [a.id, a]));

PE.STAFF = [
  {id:'recep', name:'Réceptionniste',     base:300,  sal:.3,   max:4, desc:l=>`Accueil ${l+1}× plus rapide.`},
  {id:'clean', name:'Agent d’entretien',  base:350,  sal:.4, max:6, desc:l=>`Nettoie la sueur (${l*3}/s).`},
  {id:'tech',  name:'Technicien',         base:600,  sal:.6,   max:4, desc:l=>`Répare les machines en ${Math.max(3,12-l*3)} s.`},
  {id:'coach', name:'Coach',              base:1500, sal:1.2,   max:5, desc:l=>`+${l*15} % sur ce que paient les clients.`},
  {id:'cm',    name:'Community manager',  base:2500, sal:1.5,   max:4, desc:l=>`+${l*10} de Hype en continu.`},
];
PE.S = Object.fromEntries(PE.STAFF.map(s => [s.id, s]));

PE.QUARTERS = [
  {id:'cave',   name:'Sous-sol de cité',  rent:.6,  start:[12,8],  max:[16,11], req:0,   noob:1.5, desc:'Petite surface, loyer bas, beaucoup de débutants.'},
  {id:'campus', name:'Campus',            rent:.9,  start:[14,9],  max:[20,12], req:2,   etud:3,   desc:'Des étudiants par centaines. Ils paient peu, mais ils viennent.'},
  {id:'centre', name:'Centre-ville',      rent:1.6, start:[14,9],  max:[20,13], req:4,   influ:2,  desc:'Influenceurs et débutants, mais loyer élevé.'},
  {id:'indus',  name:'Zone industrielle', rent:.8,  start:[16,10], max:[22,14], req:10,   power:2,  desc:'Grande surface. Les powerlifters adorent.'},
  {id:'chic',   name:'Quartier chic',     rent:2.4, start:[14,10], max:[20,14], req:20,  pay:1.6, clean:2, desc:'Clients qui paient cher, mais exigent la propreté.'},
  {id:'beach',  name:'Plage',             rent:1.2, start:[16,10], max:[22,14], req:35,  cardio:2, desc:'Cardio à gogo, sous le soleil.'},
  {id:'stade',  name:'Quartier du stade', rent:1.8, start:[16,11], max:[24,15], req:55, boxer:2, power:1.5, desc:'Boxeurs et athlètes. Grande surface, gros loyer.'},
  {id:'olymp',  name:'Mont Olympe',       rent:3,   start:[16,11], max:[22,15], req:80, god:1,   desc:'Les demi-dieux viennent s’entraîner ici.'},
  {id:'panth',  name:'Panthéon',          rent:4,   start:[18,12], max:[26,16], req:110, god:1.5, endless:1, desc:'Sans fin : chaque retour au Panthéon monte d’un rang (loyer et exigence en hausse, clients plus riches).'},
];
PE.Q = Object.fromEntries(PE.QUARTERS.map(q => [q.id, q]));

PE.EVENTS = [
  {id:'monday', name:'Lundi = pecs',          dur:60, w:3, desc:'Tout le monde veut faire les pecs.'},
  {id:'january',name:'Bonnes résolutions',    dur:50, w:2, desc:'Débutants ×3 pendant 50 s.'},
  {id:'summer', name:'Summer body',           dur:60, w:2, desc:'Tout le monde veut du cardio.'},
  {id:'influ',  name:'Une star passe',        dur:30, w:2, desc:'Si la salle est propre avec des miroirs : Hype ×1,5 pendant 2 min.'},
  {id:'outage', name:'Coupure de courant',    dur:30, w:2, desc:'Tapis, vélos et rameurs à l’arrêt.'},
  {id:'comp',   name:'Compétition de force',  dur:45, w:1, desc:'Avec un rack ET une plateforme deadlift : gros bonus.'},
  {id:'hygiene',name:'Inspection d’hygiène',  dur:1,  w:2, desc:'Salle propre : prime et Hype. Salle sale : amende.'},
  {id:'rival',  name:'Un concurrent ouvre',   dur:150,w:1, desc:'Arrivées -30 % pendant 2 min 30, sauf si ta Hype dépasse 80.'},
  {id:'heat',   name:'Canicule',              dur:90, w:2, desc:'Patience -30 % sans fontaine. Tout le monde veut du cardio.'},
  {id:'water',  name:'Plus d’eau chaude',     dur:60, w:1, desc:'Douches et sauna hors service.'},
  {id:'opendoor',name:'Portes ouvertes',      dur:60, w:2, desc:'Arrivées ×2, mais entrée à moitié prix.'},
  {id:'season', name:'Saison des compétitions',dur:180,w:1, desc:'Compétitions des poulains : inscription gratuite, prix ×1,5.'},
  {id:'squat',  name:'Squatteur de banc',     dur:1,  w:3, desc:'Un client squatte une machine sur son téléphone. Clique dessus pour l’éjecter.'},
];
PE.EV = Object.fromEntries(PE.EVENTS.map(e => [e.id, e]));

PE.ACH = [
  {id:'open',  name:'Ouverture',          desc:'Poser l’accueil.'},
  {id:'c100',  name:'100 séances',        desc:'Accueillir 100 clients.'},
  {id:'c1000', name:'Salle de quartier',  desc:'Accueillir 1 000 clients.'},
  {id:'k10',   name:'Premiers billets',   desc:'Gagner 10 000 € au total.'},
  {id:'m1',    name:'Millionnaire',       desc:'Gagner 1 000 000 € au total.'},
  {id:'h50',   name:'Ça buzze',           desc:'Atteindre 50 de Hype.'},
  {id:'h150',  name:'Temple du fer',      desc:'Atteindre 150 de Hype.'},
  {id:'calf',  name:'La légende',         desc:'Accueillir le Gars des Mollets.'},
  {id:'god',   name:'Olympien',           desc:'Accueillir un demi-dieu.'},
  {id:'pr',    name:'PR !',               desc:'Un client bat son record.'},
  {id:'angry', name:'Ambiance tendue',    desc:'Un client part furieux.'},
  {id:'clean', name:'Nickel',             desc:'Salle impeccable avec 20 clients dedans.'},
  {id:'prest', name:'Franchise',          desc:'Ouvrir une deuxième salle.'},
  {id:'olymp', name:'Mont Olympe',        desc:'Ouvrir une salle sur le mont Olympe.'},
];

PE.TUTO = [
  {k:'desk',  t:'Pose l’Accueil (onglet Services) : sans lui, personne ne peut payer.'},
  {k:'mach',  t:'Pose des Haltères et un Tapis de course (onglet Machines).'},
  {k:'client',t:'Les clients arrivent par la porte en bas à gauche. Clique sur l’un d’eux pour voir ce qu’il pense.'},
  {k:'hype',  t:'Plus de machines et de déco = plus de Hype = des clients plus gros qui paient plus.'},
  {k:'staff', t:'Embauche un agent d’entretien (onglet Équipe) quand la sueur s’accumule.'},
];

// ---------- campagne ----------
const G = {
  money:n=>({t:`Avoir ${n.toLocaleString('fr-FR')} € en caisse`, c:S=>S.money>=n, p:S=>S.money/n}),
  earned:n=>({t:`Gagner ${n.toLocaleString('fr-FR')} € au total`, c:S=>S.stats.earned>=n, p:S=>S.stats.earned/n}),
  hype:n=>({t:`Atteindre ${n} de Hype`, c:S=>(S._d&&S._d.hype||0)>=n, p:S=>(S._d&&S._d.hype||0)/n}),
  served:n=>({t:`Accueillir ${n} clients`, c:S=>S.stats.served>=n, p:S=>S.stats.served/n}),
  inside:n=>({t:`${n} clients en même temps`, c:S=>S.clients.length>=n, p:S=>S.clients.length/n}),
  sat:n=>({t:`Satisfaction moyenne ≥ ${n} %`, c:S=>(S._d&&S._d.sat||0)>=n, p:S=>(S._d&&S._d.sat||0)/n}),
  arch:(id,n)=>({t:`Accueillir ${n} × ${PE.A[id].name}`, c:S=>(S.stats.arch[id]||0)>=n, p:S=>(S.stats.arch[id]||0)/n}),
  net:n=>({t:`Revenu ≥ ${n} €/min`, c:S=>(S._d&&S._d.perMin||0)>=n, p:S=>(S._d&&S._d.perMin||0)/n}),
  subs:n=>({t:`${n} abonnés`, c:S=>(S.subs||0)>=n, p:S=>(S.subs||0)/n}),
  prot:n=>({t:`Un poulain de niveau ${n}`, c:S=>(S.prot||[]).some(x=>PE.protLvl(x)>=n), p:S=>Math.max(0,...(S.prot||[]).map(PE.protLvl))/n}),
  wins:n=>({t:`Gagner ${n} compétitions`, c:S=>(S.stats.wins||0)>=n, p:S=>(S.stats.wins||0)/n}),
  ct:n=>({t:`Remplir ${n} contrats`, c:S=>(S.stats.ct||0)>=n, p:S=>(S.stats.ct||0)/n}),
  know:n=>({t:`Apprendre ${n} savoir-faire`, c:S=>Object.keys(S.know||{}).length>=n, p:S=>Object.keys(S.know||{}).length/n}),
  clean:n=>({t:`Saleté moyenne < ${n}`, c:S=>S._d&&S._d.dirt<n, p:S=>S._d?Math.min(1,n/Math.max(.01,S._d.dirt)):0}),
};
PE.MISSIONS = [
  {id:'g1', name:'Le sous-sol de Momo', q:'cave', boss:'Momo, le proprio', brief:'J’te loue mon sous-sol pas cher. Accueille 30 clients et on est quittes.', start:{money:900}, goals:[G.served(30)], limit:600, stars:[240,400]},
  {id:'g2', name:'Propre sur soi', q:'cave', boss:'Momo, le proprio', brief:'Les voisins se plaignent de l’odeur. 15 clients en même temps ET 65 % de satisfaction pendant 1 minute.', start:{money:2500}, goals:[G.inside(15), G.sat(65)], hold:60, limit:900, stars:[360,600]},
  {id:'g3', name:'Ça buzze', q:'cave', boss:'Léa, community manager', brief:'Je veux que ta salle fasse parler d’elle : 70 de Hype.', start:{money:2500}, goals:[G.hype(70)], limit:900, stars:[300,540]},
  {id:'g4', name:'Les instagrameurs', q:'centre', boss:'Léa, community manager', brief:'Centre-ville : accueille 25 influenceurs. Ils veulent des miroirs et une salle propre.', start:{money:4000}, goals:[G.arch('influ',25)], limit:1200, stars:[480,800]},
  {id:'g5', name:'Le fer et la craie', q:'indus', boss:'Bruno, powerlifter', brief:'Moi et les gars, on veut un vrai temple. 30 powerlifters passés chez toi, et pas de Smith machine.', start:{money:6000}, goals:[G.arch('power',30)], fail:S=>S.items.some(x=>x.id==='smith')?'Une Smith machine ! Bruno est parti.':null, limit:1500, stars:[600,1000]},
  {id:'g6', name:'Le mythe des mollets', q:'indus', boss:'Bruno, powerlifter', brief:'On dit qu’un homme ne travaille que ses mollets. Fais-le venir.', start:{money:8000}, goals:[G.arch('calf',1)], limit:1800, stars:[600,1100]},
  {id:'g7', name:'Clientèle chic', q:'chic', boss:'Madame de Valois', brief:'Ici on paie cher, mais tout doit briller. Fais 3 000 €/min avec 70 % de satisfaction.', start:{money:5000}, goals:[G.net(3000), G.sat(70)], hold:60, limit:2700, stars:[900,1600]},
  {id:'g9', name:'La fac', q:'campus', boss:'Inès, présidente du BDE', brief:'Le campus n’a pas de salle. Accueille 80 étudiants, ils n’ont pas un rond mais ils sont nombreux.', start:{money:3000}, goals:[G.arch('etud',80)], limit:1500, stars:[600,1000]},
  {id:'g10', name:'Abonnés fidèles', q:'cave', boss:'Momo, le proprio', brief:'Les entrées à l’unité, c’est fini. Monte un programme de fidélité et atteins 25 abonnés.', start:{money:6000, know:['k_loyal']}, goals:[G.subs(25)], limit:1800, stars:[700,1200]},
  {id:'g11', name:'WOD du jour', q:'centre', boss:'Kevin, coach CrossFit', brief:'Kettlebells, barre de traction, et du monde qui transpire. Accueille 50 CrossFitteurs.', start:{money:7000}, goals:[G.arch('xfit',50)], limit:1800, stars:[800,1300]},
  {id:'g12', name:'Contrats en série', q:'centre', boss:'Léa, community manager', brief:'Les marques veulent des partenariats. Remplis 10 contrats.', start:{money:6000}, goals:[G.ct(10)], limit:1800, stars:[800,1300]},
  {id:'g13', name:'Le poulain', q:'indus', boss:'Bruno, powerlifter', brief:'Repère un talent et fais-le progresser jusqu’au niveau 4.', start:{money:9000, know:['k_prot']}, goals:[G.prot(4)], limit:2100, stars:[900,1500]},
  {id:'g14', name:'Médailles', q:'indus', boss:'Bruno, powerlifter', brief:'Tes poulains doivent ramener 3 médailles.', start:{money:12000, know:['k_prot']}, goals:[G.wins(3)], limit:2400, stars:[1100,1800]},
  {id:'g15', name:'Nickel chrome', q:'chic', boss:'Madame de Valois', brief:'40 clients en même temps, et pas une trace de sueur (saleté < 3) pendant 2 minutes.', start:{money:9000}, goals:[G.inside(40), G.clean(3)], hold:120, limit:1800, stars:[700,1200]},
  {id:'g16', name:'Le savoir', q:'centre', boss:'Léa, community manager', brief:'Une salle moderne, ça s’apprend. Apprends 6 savoir-faire.', start:{money:10000}, goals:[G.know(6)], limit:2100, stars:[900,1500]},
  {id:'g17', name:'Sur le ring', q:'stade', boss:'Mo, entraîneur de boxe', brief:'Monte un ring et accueille 70 boxeurs.', start:{money:14000}, goals:[G.arch('boxer',70)], limit:2400, stars:[1000,1700]},
  {id:'g18', name:'La concurrence', q:'centre', boss:'Léa, community manager', brief:'Une chaîne low-cost a ouvert en face : arrivées -40 % toute la partie. Gagne quand même 120 000 €.', start:{money:8000}, rules:{rate:.6}, goals:[G.earned(120000)], limit:2700, stars:[1300,2000]},
  {id:'g8', name:'Le mont Olympe', q:'olymp', boss:'Zeus (en survêt)', brief:'Prouve que ta salle est digne des dieux : accueille un demi-dieu.', start:{money:15000}, goals:[G.arch('god',1)], limit:2400, stars:[900,1500]},
  {id:'g19', name:'Les douze travaux', q:'olymp', boss:'Héraclès', brief:'Douze demi-dieux, et un revenu digne de l’Olympe : 12 000 €/min.', start:{money:30000}, goals:[G.arch('god',12), G.net(12000)], limit:3000, stars:[1500,2400]},
  {id:'g20', name:'Le Panthéon', q:'panth', boss:'Zeus (en survêt)', brief:'Dernière épreuve : 300 de Hype, 20 demi-dieux et 30 000 €/min au Panthéon.', start:{money:40000}, goals:[G.hype(300), G.arch('god',20), G.net(30000)], limit:3000, stars:[1500,2400]},
];

// ---------- défi de la semaine ----------
PE.WEEKLY_MODS = [
  {name:'Rush de janvier',    desc:'Deux fois plus de débutants, mais très impatients.', rules:{noob:2, pat:.7}},
  {name:'Loyer qui explose',  desc:'Loyer ×3.',                                          rules:{rent:3}},
  {name:'Sueur collante',     desc:'La saleté s’accumule 2× plus vite.',                 rules:{dirt:2}},
  {name:'Clients exigeants',  desc:'Patience -40 %, mais ils paient 30 % de plus.',       rules:{pat:.6, pay:1.3}},
  {name:'Matériel fragile',   desc:'Les machines cassent 3× plus vite.',                 rules:{wear:3}},
  {name:'Fête du quartier',   desc:'Événements 2× plus fréquents.',                      rules:{ev:2}},
  {name:'Low-cost en face',   desc:'Arrivées -35 %, mais les clients paient 25 % de plus.', rules:{rate:.65, pay:1.25}},
  {name:'Semaine sportive',   desc:'Contrats ×2 en récompense, événements 1,5× plus fréquents.', rules:{ct:2, ev:1.5}},
];
PE.WEEKLY_Q = ['cave','campus','centre','indus','chic'];
PE.WEEKLY_TIME = 900;

// ---------- savoir-faire (acheté avec l'argent, propre à chaque salle) ----------
// cost = coût de base (× 1 + 0,5 par salle déjà ouverte) · req = savoir-faire requis
PE.KNOW = [
  {id:'k_clean',  br:'Accueil',  name:'Protocole d’hygiène',    cost:2000,  desc:'La sueur s’accumule 25 % moins vite.'},
  {id:'k_queue',  br:'Accueil',  name:'Réservation en ligne',   cost:4000,  desc:'Patience +20 %, files d’attente -50 % de pénalité de Hype.'},
  {id:'k_loyal',  br:'Accueil',  name:'Programme de fidélité',  cost:6000,  desc:'Débloque les abonnements : les clients ravis s’abonnent et paient chaque minute.'},
  {id:'k_hours',  br:'Accueil',  name:'Ouvert 24 h/24',         cost:15000, req:'k_queue', desc:'Arrivées +20 %, salaires +20 %.'},
  {id:'k_maint',  br:'Matériel', name:'Maintenance préventive', cost:5000,  desc:'Usure des machines -30 %.'},
  {id:'k_cardio', br:'Matériel', name:'Plateau cardio',         cost:3000,  desc:'Machines cardio : confort +50 %.'},
  {id:'k_heavy',  br:'Matériel', name:'Culture du fer',         cost:8000,  desc:'Powerlifters, bodybuilders et pros paient 20 % de plus.'},
  {id:'k_premium',br:'Matériel', name:'Gamme premium',          cost:25000, req:'k_maint', desc:'Équipement niveau 3 : +50 % de Hype.'},
  {id:'k_social', br:'Image',    name:'Réseaux sociaux',        cost:5000,  desc:'+10 de Hype.'},
  {id:'k_event',  br:'Image',    name:'Événementiel',           cost:10000, req:'k_social', desc:'Bonus des événements ×2 (star, compétition, inspection).'},
  {id:'k_media',  br:'Image',    name:'Chaîne vidéo',           cost:30000, req:'k_event', desc:'+3 de Hype par niveau cumulé de tes poulains (max +60).'},
  {id:'k_price',  br:'Image',    name:'Tarifs dynamiques',      cost:12000, desc:'Le prix « normal » monte de 20 %.'},
  {id:'k_nutri',  br:'Business', name:'Nutritionniste',         cost:6000,  desc:'Bar, boutique et sauna rapportent 50 % de plus.'},
  {id:'k_class',  br:'Business', name:'Coachs certifiés',       cost:10000, desc:'Cours collectifs ×2.'},
  {id:'k_prot',   br:'Business', name:'Détection de talents',   cost:8000,  desc:'Débloque les poulains : tes meilleurs clients deviennent des athlètes.'},
  {id:'k_franch', br:'Business', name:'Réseau de franchises',   cost:20000, desc:'Franchises +25 % et investissements -30 %.'},
];
PE.K = Object.fromEntries(PE.KNOW.map(k => [k.id, k]));
PE.KBR = ['Accueil','Matériel','Image','Business'];

// ---------- héritage (acheté avec les lauriers, permanent) ----------
PE.HER = [
  {id:'h_hype',  br:'Marketing', name:'Notoriété',            max:5, cost:[2,3,5,8,12], desc:l=>`+${l*5} % de Hype`},
  {id:'h_rate',  br:'Marketing', name:'Bouche-à-oreille',     max:5, cost:[2,3,5,8,12], desc:l=>`+${l*6} % d’arrivées`},
  {id:'h_pay',   br:'Marketing', name:'Image premium',        max:5, cost:[3,5,8,12,18], desc:l=>`+${l*6} % sur ce que paient les clients`},
  {id:'h_cost',  br:'Matériel',  name:'Fournisseur attitré',  max:5, cost:[2,3,5,8,12], desc:l=>`Équipement -${l*6} %`},
  {id:'h_wear',  br:'Matériel',  name:'Matériel robuste',     max:3, cost:[2,4,7],      desc:l=>`Usure -${l*15} %`},
  {id:'h_start', br:'Matériel',  name:'Capital de départ',    max:5, cost:[1,2,4,6,9],  desc:l=>`+${(l*2500).toLocaleString('fr-FR')} € au départ de chaque salle`},
  {id:'h_pat',   br:'Accueil',   name:'Accueil chaleureux',   max:4, cost:[2,3,5,8],    desc:l=>`Patience +${l*8} %`},
  {id:'h_cap',   br:'Accueil',   name:'Grands vestiaires',    max:4, cost:[2,4,6,9],    desc:l=>`Capacité +${l*10} %`},
  {id:'h_staff', br:'Accueil',   name:'École du personnel',   max:3, cost:[3,6,10],     desc:l=>`Le personnel démarre avec ${l} étoile${l>1?'s':''} d’expérience`},
  {id:'h_rent',  br:'Gestion',   name:'Bail négocié',         max:5, cost:[2,3,5,8,12], desc:l=>`Loyer -${l*7} %`},
  {id:'h_sal',   br:'Gestion',   name:'Mutuelle maison',      max:4, cost:[2,3,5,8],    desc:l=>`Salaires -${l*8} %`},
  {id:'h_off',   br:'Gestion',   name:'Gérant de confiance',  max:3, cost:[2,4,7],      desc:l=>`Gains hors-ligne ${50+l*15} %`},
  {id:'h_fr',    br:'Gestion',   name:'Holding',              max:5, cost:[3,5,8,12,18], desc:l=>`Franchises +${l*20} %`},
  {id:'h_ct',    br:'Gestion',   name:'Agent sportif',        max:2, cost:[4,8],        desc:l=>`${3+l} contrats à la fois`},
  {id:'h_know',  br:'Gestion',   name:'Méthode maison',       max:3, cost:[3,6,10],     desc:l=>`Savoir-faire -${l*15} %`},
];
PE.H = Object.fromEntries(PE.HER.map(h => [h.id, h]));
PE.HBR = ['Marketing','Matériel','Accueil','Gestion'];

// ---------- étoiles de quartier (permanentes, 3 par quartier, rapportent des lauriers) ----------
// k: type de mesure dans la salle actuelle · n: seuil
PE.QSTARS = {
  cave:   [{k:'hype',n:60},  {k:'net',n:2500},   {k:'served',n:1500}],
  campus: [{k:'hype',n:70},  {k:'arch',a:'etud',n:400}, {k:'subs',n:40}],
  centre: [{k:'hype',n:90},  {k:'arch',a:'influ',n:150}, {k:'ct',n:10}],
  indus:  [{k:'hype',n:110}, {k:'arch',a:'power',n:200}, {k:'wins',n:3}],
  chic:   [{k:'hype',n:130}, {k:'net',n:15000}, {k:'satHold',n:80}],
  beach:  [{k:'hype',n:150}, {k:'net',n:25000}, {k:'arch',a:'mamie',n:400}],
  stade:  [{k:'hype',n:170}, {k:'arch',a:'boxer',n:200}, {k:'wins',n:8}],
  olymp:  [{k:'hype',n:200}, {k:'arch',a:'god',n:25}, {k:'net',n:60000}],
  panth:  [{k:'hype',n:260}, {k:'arch',a:'god',n:80}, {k:'net',n:150000}],
};

// ---------- contrats (objectifs courts qui tournent) ----------
PE.CONTRACTS = [
  {id:'served', name:'Afflux',          brand:['Club des étudiants','Mairie','Association du quartier']},
  {id:'arch',   name:'Clientèle ciblée',brand:['Marque de whey','Magazine fitness','Influenceuse']},
  {id:'mus',    name:'Programme',       brand:['Kiné du coin','Club de foot','Fédération']},
  {id:'earn',   name:'Chiffre',         brand:['Banque','Investisseur','Comptable']},
  {id:'pr',     name:'Records',         brand:['Marque de ceintures','Chaîne de sport']},
  {id:'sat',    name:'Clients ravis',   brand:['Guide des salles','Site d’avis']},
  {id:'clean',  name:'Hygiène',         brand:['Service d’hygiène','Marque de lingettes']},
];

// ---------- compétitions des poulains ----------
PE.COMPS = [
  {id:'reg',  name:'Open régional',      lvl:3,  prize:2500,   hype:10, laurel:0},
  {id:'nat',  name:'Championnat national',lvl:8, prize:15000,  hype:25, laurel:1},
  {id:'eur',  name:'Championnat d’Europe',lvl:14, prize:80000, hype:50, laurel:2},
  {id:'world',name:'Championnats du monde',lvl:20, prize:400000,hype:90, laurel:4},
];
PE.PNAMES = ['Yanis','Sofia','Malik','Jade','Bastien','Inès','Théo','Leïla','Hugo','Nora','Karim','Chloé','Lucas','Amina','Enzo','Maëlle','Rayan','Zoé','Moussa','Lina'];
