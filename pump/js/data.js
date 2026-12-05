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
  {id:'legend', cat:'mach', name:'Barre d’une tonne',   size:[2,2], cost:60000, mus:['legs','back','chest'], use:[10,14], comfort:4, hype:60, unlock:250, col:'#ffd166', heavy:1, legend:1, desc:'Seuls les demi-dieux la soulèvent.'},

  {id:'desk',   cat:'zone', name:'Accueil',             size:[2,1], cost:100,   hype:0,  unlock:0,  col:'#e9b872', desk:1, max:1, desc:'Obligatoire : les clients paient ici.'},
  {id:'locker', cat:'zone', name:'Vestiaires',          size:[2,2], cost:400,   hype:6,  unlock:0,  col:'#6a8ab0', locker:1, desc:'Sans vestiaires, les clients sont moins contents.'},
  {id:'shower', cat:'zone', name:'Douches',             size:[1,2], cost:350,   hype:4,  unlock:5,  col:'#7ad0e0', shower:1, desc:'Après l’effort. Satisfaction en hausse.'},
  {id:'bar',    cat:'zone', name:'Bar à shakers',       size:[2,1], cost:600,   hype:5,  unlock:15, col:'#ff8a3d', bar:1, desc:'Les clients achètent un shaker après la séance.'},
  {id:'mirror', cat:'zone', name:'Coin miroirs',        size:[1,1], cost:150,   hype:3,  unlock:20, col:'#cfe3ff', mirror:1, desc:'Les influenceurs ne viennent pas sans.'},
  {id:'fount',  cat:'zone', name:'Fontaine à eau',      size:[1,1], cost:80,    hype:1,  unlock:0,  col:'#4fd1ff', fount:1, desc:'+20 % de patience pour tout le monde (une seule suffit).'},

  {id:'plant',  cat:'deco', name:'Plante verte',        size:[1,1], cost:40,    hype:1,  unlock:0,  col:'#5ee08a', desc:'Ça fait propre.'},
  {id:'speak',  cat:'deco', name:'Enceinte',            size:[1,1], cost:250,   hype:4,  unlock:5,  col:'#2a2a33', desc:'Du phonk à fond.'},
  {id:'neon',   cat:'deco', name:'Néon « No pain »',    size:[1,1], cost:300,   hype:5,  unlock:30, col:'#ff5d8f', desc:'Motivation garantie.'},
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
  {id:'centre', name:'Centre-ville',      rent:1.6, start:[14,9],  max:[20,13], req:1,   influ:2,  desc:'Influenceurs et débutants, mais loyer élevé.'},
  {id:'indus',  name:'Zone industrielle', rent:.8,  start:[16,10], max:[22,14], req:8,   power:2,  desc:'Grande surface. Les powerlifters adorent.'},
  {id:'chic',   name:'Quartier chic',     rent:2.4, start:[14,10], max:[20,14], req:25,  pay:1.6, clean:2, desc:'Clients qui paient cher, mais exigent la propreté.'},
  {id:'beach',  name:'Plage',             rent:1.2, start:[16,10], max:[22,14], req:60,  cardio:2, desc:'Cardio à gogo, sous le soleil.'},
  {id:'olymp',  name:'Mont Olympe',       rent:3,   start:[16,11], max:[22,15], req:150, god:1,   desc:'Les demi-dieux viennent s’entraîner ici.'},
];
PE.Q = Object.fromEntries(PE.QUARTERS.map(q => [q.id, q]));

PE.EVENTS = [
  {id:'monday', name:'Lundi = pecs',          dur:60, w:3, desc:'Tout le monde veut faire les pecs.'},
  {id:'january',name:'Bonnes résolutions',    dur:50, w:2, desc:'Débutants ×3 pendant 50 s.'},
  {id:'summer', name:'Summer body',           dur:60, w:2, desc:'Tout le monde veut du cardio.'},
  {id:'influ',  name:'Une star passe',        dur:30, w:2, desc:'Si la salle est propre avec des miroirs : Hype ×1,5 pendant 2 min.'},
  {id:'outage', name:'Coupure de courant',    dur:30, w:2, desc:'Tapis, vélos et rameurs à l’arrêt.'},
  {id:'comp',   name:'Compétition de force',  dur:45, w:1, desc:'Avec un rack ET une plateforme deadlift : gros bonus.'},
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
};
PE.MISSIONS = [
  {id:'g1', name:'Le sous-sol de Momo', q:'cave', boss:'Momo, le proprio', brief:'J’te loue mon sous-sol pas cher. Accueille 30 clients et on est quittes.', start:{money:900}, goals:[G.served(30)], limit:600, stars:[240,400]},
  {id:'g2', name:'Propre sur soi', q:'cave', boss:'Momo, le proprio', brief:'Les voisins se plaignent de l’odeur. 15 clients en même temps ET 65 % de satisfaction pendant 1 minute.', start:{money:2500}, goals:[G.inside(15), G.sat(65)], hold:60, limit:900, stars:[360,600]},
  {id:'g3', name:'Ça buzze', q:'cave', boss:'Léa, community manager', brief:'Je veux que ta salle fasse parler d’elle : 70 de Hype.', start:{money:2500}, goals:[G.hype(70)], limit:900, stars:[300,540]},
  {id:'g4', name:'Les instagrameurs', q:'centre', boss:'Léa, community manager', brief:'Centre-ville : accueille 25 influenceurs. Ils veulent des miroirs et une salle propre.', start:{money:4000}, goals:[G.arch('influ',25)], limit:1200, stars:[480,800]},
  {id:'g5', name:'Le fer et la craie', q:'indus', boss:'Bruno, powerlifter', brief:'Moi et les gars, on veut un vrai temple. 30 powerlifters passés chez toi, et pas de Smith machine.', start:{money:6000}, goals:[G.arch('power',30)], fail:S=>S.items.some(x=>x.id==='smith')?'Une Smith machine ! Bruno est parti.':null, limit:1500, stars:[600,1000]},
  {id:'g6', name:'Le mythe des mollets', q:'indus', boss:'Bruno, powerlifter', brief:'On dit qu’un homme ne travaille que ses mollets. Fais-le venir.', start:{money:8000}, goals:[G.arch('calf',1)], limit:1800, stars:[600,1100]},
  {id:'g7', name:'Clientèle chic', q:'chic', boss:'Madame de Valois', brief:'Ici on paie cher, mais tout doit briller. Fais 3 000 €/min avec 70 % de satisfaction.', start:{money:5000}, goals:[G.net(3000), G.sat(70)], hold:60, limit:1800, stars:[700,1200]},
  {id:'g8', name:'Le mont Olympe', q:'olymp', boss:'Zeus (en survêt)', brief:'Prouve que ta salle est digne des dieux : accueille un demi-dieu.', start:{money:15000}, goals:[G.arch('god',1)], limit:2400, stars:[900,1500]},
];

// ---------- défi de la semaine ----------
PE.WEEKLY_MODS = [
  {name:'Rush de janvier',    desc:'Deux fois plus de débutants, mais très impatients.', rules:{noob:2, pat:.7}},
  {name:'Loyer qui explose',  desc:'Loyer ×3.',                                          rules:{rent:3}},
  {name:'Sueur collante',     desc:'La saleté s’accumule 2× plus vite.',                 rules:{dirt:2}},
  {name:'Clients exigeants',  desc:'Patience -40 %, mais ils paient 30 % de plus.',       rules:{pat:.6, pay:1.3}},
  {name:'Matériel fragile',   desc:'Les machines cassent 3× plus vite.',                 rules:{wear:3}},
  {name:'Fête du quartier',   desc:'Événements 2× plus fréquents.',                      rules:{ev:2}},
];
PE.WEEKLY_Q = ['cave','centre','indus','chic'];
PE.WEEKLY_TIME = 900;
