/* État de l'application : données par défaut, migrations, mois en cours, historique mensuel. */

/* Données de départ du profil propriétaire (exemple de budget). */
const DEF = () => ({
  revenus: [['Salaire', 1825, '', 2]],
  start: 0,
  goals: [],
  credits: [{ n: 'Hyundai', cap: 0, rate: 0, dur: 0, start: '', ins: 0, pay: 334.33, ex: 0 }],
  fixes: [
    ['Compte joint', 810, '', 2],
    ['Essence', 220, '', 2],
    ['Hyundai (crédit)', 334.33, '', 6],
    ['Assurance auto', 59.16, '', 5],
    ['Téléphone', 12.99, '', 5],
    ['Abonnements', 30, '', 18],
    ['Impôt', 142, '2026-12', 25]
  ],
  vars: [
    ['Courses', 300, 0],
    ['Restos / fast-food', 40, 0],
    ['Shopping / loisirs', 70, 0]
  ],
  ca: [
    ['Steven', 810],
    ['Marie', 0]
  ],
  cd: []
});

/* S = données du profil connecté, me = profil connecté, ready = vrai après le premier chargement. */
let S = DEF(),
  me = null,
  ready = false;

/* Jour de prélèvement habituel des charges d'origine (sert à compléter les anciennes données). */
const DAYS = {
  'Compte joint': 2,
  Essence: 2,
  'Hyundai (crédit)': 6,
  'Assurance auto': 5,
  Téléphone: 5,
  Abonnements: 18,
  Impôt: 25
};

/* Enseignes connues au départ : [mot du nom du magasin, nom du poste], pour les postes qui existent. */
const seedShops = () => {
  const by = re => {
      const v = S.vars.find(z => re.test(z[0]));
      return v && v[0];
    },
    out = [];
  [
    [by(/course/i), ['Carrefour', 'Lidl', 'Aldi', 'Leclerc', 'Auchan', 'Intermarché', 'Monoprix', 'Picard', 'Netto', 'Match']],
    [by(/resto|fast/i), ["McDonald's", 'Burger King', 'Buffalo Grill', 'KFC', 'Quick', 'Subway', 'Domino’s', 'Pizza Hut', 'Brioche Dorée']],
    [by(/shop|loisir/i), ['Action', 'Gifi', 'Kiabi', 'Decathlon', 'Fnac', 'Leroy Merlin', 'Castorama', 'Ikea', 'La Foir’Fouille', 'Cultura']]
  ].forEach(([p, a]) => {
    if (p) a.forEach(k => out.push([k, p]));
  });
  return out;
};

/* Met les données à niveau : ajoute les champs manquants, change de mois (les réels repartent à 0) et marque les lignes communes. Renvoie true si quelque chose a changé. */
const mig = () => {
  let c = false;
  S.fixes.forEach(x => {
    if (x[2] === undefined) {
      x[2] = '';
      c = true;
    }
    if (x[3] === undefined) {
      x[3] = DAYS[x[0]] || '';
      c = true;
    }
  });
  if (!S.revenus) {
    S.revenus = [['Salaire', +S.income || 0, '', S.incomeDay || 2]];
    c = true;
  }
  S.revenus.forEach(x => {
    if (x[2] === undefined) {
      x[2] = '';
      c = true;
    }
    if (x[3] === undefined) {
      x[3] = '';
      c = true;
    }
  });
  if (!Array.isArray(S.cd)) {
    S.cd = [];
    c = true;
  }
  S.cd.forEach(x => {
    if (x[2] === undefined) {
      x[2] = 0;
      c = true;
    }
  });
  const d0 = new Date(),
    key0 = d0.getFullYear() + '-' + String(d0.getMonth() + 1).padStart(2, '0');
  if (S.cur !== key0) {
    if (S.cur)
      S.vars.forEach(v => {
        if (!/^divers/i.test(v[0])) v[2] = 0;
      });
    S.cur = key0;
    c = true;
  }
  S.cd.forEach(x => {
    if (x[5] === undefined) {
      x[5] = key0;
      c = true;
    }
  });
  if (!S.divers) {
    S.divers = [];
    c = true;
  }
  if (!S.vars.some(x => /^divers/i.test(x[0]))) {
    S.vars.push(['Divers', 0, 0]);
    c = true;
  }
  if (!S.credits) {
    S.credits = [{ n: 'Hyundai', cap: 0, rate: 0, dur: 0, start: '', ins: 0, pay: 334.33, ex: 0 }];
    c = true;
  }
  if (!S.goals) {
    S.goals = [];
    c = true;
  }
  if (!S.shops) {
    S.shops = seedShops();
    c = true;
  }
  return c;
};

/* Met à niveau les données de départ au chargement. */
mig();

/* Numéro de révision renvoyé par le serveur : permet de repérer un changement fait par l'autre profil. */
let rev = 0;

/* Lignes encore actives le mois key : date de fin non dépassée et échéancier en cours. */
const actv = (a, key) => a.filter(x => (!x[2] || key <= x[2]) && inWin(x[5], key));

/* Données vides pour un nouveau profil (le compte commun partagé est repris tel quel). */
const BLANK = sh => ({
  revenus: [],
  start: 0,
  goals: [],
  credits: [],
  fixes: [],
  vars: [
    ['Courses', 0, 0],
    ['Restos / fast-food', 0, 0],
    ['Shopping / loisirs', 0, 0]
  ],
  ca: (sh && sh.ca) || [],
  cd: (sh && sh.cd) || []
});

/* Vrai si le mois key tombe dans la période d'un paiement en plusieurs fois (i = {t, n, s}). */
const inWin = (i, key) => !i || !i.n || !i.s || (key >= i.s && key <= addM(i.s, i.n - 1));

/* Total prévu des dépenses diverses du mois en cours. */
const divMonth = () => {
  const key = ymKey(new Date());
  return (S.divers || []).reduce((t, x) => t + ((x[2] || key).startsWith(key) ? +x[1] || 0 : 0), 0);
};

/* Total déjà payé des dépenses diverses du mois en cours. */
const divPaid = () => {
  const key = ymKey(new Date());
  return (S.divers || []).reduce(
    (t, x) => t + ((x[2] || key).startsWith(key) && x[3] !== false ? +x[1] || 0 : 0),
    0
  );
};

/* Recopie ces deux totaux dans le poste « Divers » des budgets variables. */
const syncDiv = () => {
  const dv = S.vars.find(x => /^divers/i.test(x[0]));
  if (dv) {
    dv[1] = Math.round(divMonth() * 100) / 100;
    dv[2] = Math.round(divPaid() * 100) / 100;
  }
};

/* Réel d'une dépense commune pour le mois key (0 si le montant a été saisi un autre mois). */
const cdR = (x, key) => (x[5] === key ? +x[2] || 0 : 0);

/* Photo des totaux du mois en cours (sert à l'historique et au comparatif). */
const snapNow = () => {
  syncDiv();
  const key = ymKey(new Date()),
    cdA = S.cd.filter(x => inWin(x[4], key)),
    by = {};
  S.vars.forEach(x => {
    by[x[0] || '—'] = [+x[1] || 0, +x[2] || 0];
  });
  return {
    rev: sum(actv(S.revenus, key)),
    fix: sum(actv(S.fixes, key)),
    vp: sum(S.vars, 1),
    vr: sum(S.vars, 2),
    by,
    cdp: sum(cdA, 1),
    cdr: cdA.reduce((t, x) => t + cdR(x, key), 0)
  };
};

// Historique : une photo du mois en cours est mise à jour à chaque enregistrement ; celle du mois précédent reste figée.
const snapUpdate = () => {
  if (!S.hist) S.hist = {};
  const key = ymKey(new Date()),
    n = snapNow(),
    o = JSON.stringify(S.hist[key]);
  S.hist[key] = n;
  const ks = Object.keys(S.hist).sort();
  while (ks.length > 14) delete S.hist[ks.shift()];
  return JSON.stringify(n) !== o;
};

/* Lit une valeur des données avec un chemin comme « cd.0.2 ». */
const getP = p => p.split('.').reduce((o, k) => (o == null ? o : o[k]), S);

/* Écrit une valeur des données avec un chemin comme « cd.0.2 ». */
function setP(p, v) {
  const a = p.split('.');
  let o = S;
  for (let i = 0; i < a.length - 1; i++) o = o[a[i]];
  o[a[a.length - 1]] = v;
}
