// Test de fumée (aucune dépendance) : charge les fichiers de public/js dans l'ordre de index.html,
// rejoue un scénario complet (saisies, calculs, fenêtres d'ajout, paramètres…) avec un faux DOM,
// puis vérifie qu'aucun écran ne contient « undefined » ou « NaN » et que les totaux clés sont justes.
// Lancer :  node test/smoke.js
const fs = require('fs'), path = require('path');
// Horloge figée : le banc d'essai ne dépend plus de l'heure à laquelle il est lancé.
const RealDate = Date;
global.Date = class extends RealDate {
  constructor(...a) { a.length ? super(...a) : super('2026-11-28T10:00:00'); }
  static now() { return new RealDate('2026-11-28T10:00:00').getTime(); }
};

function run(src) {
  const snaps = [];
  const mk = () => {
    const o = { style: { setProperty() {}, removeProperty() {} }, attrs: {}, cl: new Set(), children: [], value: '', checked: false, textContent: '', offsetWidth: 1, clicked: 0,
      classList: { add(c) { o.cl.add(c); }, remove(c) { o.cl.delete(c); }, toggle(c, f) { f ? o.cl.add(c) : o.cl.delete(c); } },
      removeAttribute() {}, setAttribute(k, v) { o.attrs[k] = v; }, addEventListener() {}, appendChild(c) { o.children.push(c); }, click() { o.clicked++; }, focus() {} };
    let v = '';
    Object.defineProperty(o, 'innerHTML', { get: () => v, set: x => { v = x; o.last = x; } });
    return o;
  };
  const els = {}; const q = s => els[s] || (els[s] = mk()); const L = {};
  global.window = {}; global.document = { querySelector: q, getElementById: q, addEventListener: (t, f) => { (L[t] = L[t] || []).push(f); }, querySelectorAll: () => [], activeElement: null, createElement: mk, documentElement: mk() };
  const store = {}; global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  global.fetch = () => Promise.reject(1); global.setTimeout = () => 0; global.setInterval = () => 0; global.alert = () => {}; global.confirm = () => true; global.prompt = () => null;
  const api = new Function(src + `;return{S:()=>S,setS:v=>{S=v},mig,go:t=>{ready=true;tab=t;render()},setMe:v=>{me=v},hdr,setCfg:v=>{cfg=v},setHTML,crd,gl:typeof gl==='function'?gl:null,ymKey,addM,ymd,setST:v=>{setTab=v},tkTargets:tkT,viewHTML:()=>$('#view').innerHTML,shopPoste,scanBox,shopsHTML,tkApply,tkUndo,setTK:v=>{TK=v},setScan:v=>{scanOK=v}}`)();
  const key = api.ymKey(new Date()), pk = api.addM(key, -1), today = api.ymd(new Date());
  const snap = label => snaps.push({ label, sum: els['#sum'] && els['#sum'].last, view: els['#view'] && els['#view'].last, nav: els['#nav'] && els['#nav'].last, navb: els['#navb'] && els['#navb'].last, tabs: els['#tabs'] && els['#tabs'].last, title: els['#ptitle'] && els['#ptitle'].textContent, state: JSON.stringify(api.S()) });
  const click = (ds, id) => L.click.forEach(f => f({ target: { id: id || '', dataset: ds || {}, closest: sel => (ds && ((sel.includes('data-tab') && (ds.tab || ds.nav)) || (sel === '[data-a]' && ds.a) || (sel === '[data-tip]' && ds.tip) || (sel === '[data-eye]' && ds.eye))) ? { dataset: ds, parentNode: { querySelector: () => els.__pw || (els.__pw = Object.assign(mk(), { type: 'password' })) }, setAttribute() {} } : null } }));
  const change = (dataset, value, checked, id) => L.change.forEach(f => f({ target: { dataset, value, checked, id: id || '' } }));
  const key2 = (k, t) => (L.keydown || []).forEach(f => f({ key: k, target: Object.assign({ tagName: 'BODY', type: 'text', id: '' }, t || {}) }));
  const set = (p, v) => change({ p, calc: '' }, v);
  const reset = () => { for (const k of Object.keys(els)) if (/^(m-|qa-)/.test(k)) { els[k].value = ''; els[k].checked = false; } };
  const U = { n: 1 };
  api.setS({
    revenus: [['Salaire', 1825, '', 2], ['CAF', 250, addM(key, 3), 5, key]], fixes: [['Loyer', 700, '', 1, key], ['Assurance', 59.16, '', 5], ['Hyundai', 334.33, '', 6, '', null], ['Impôt', 142, addM(key, 1), 25], ['Abonnements', 30, '', 18]],
    vars: [['Courses', 300, 64], ['Restos', 40, 0], ['Divers', 0, 0]], start: 98,
    ca: [['Steven', 810], ['Marie', 200]],
    cd: [['Loyer', 700, 0, '', null, key], ['Énergie', 90, 85, key, null, key], ['Courses communes', 300, 120, '', null, key, null, 'v'], ['Sorties', 100, 40, '', null, key, null, 'v']],
    credits: [{ n: 'Test', cap: 15000, rate: 4.9, dur: 60, start: addM(key, -12), ins: 9, pay: 0, ex: 2000 }], goals: [{ n: 'Vacances', target: 1200, saved: 200, month: 100 }],
    divers: [['Cadeau', 35, today], ['Resto prévu', 50, today, false], ['Ancien', 100, pk + '-10']],
    hist: { [pk]: { rev: 1825, fix: 1500, vp: 410, vr: 300, by: { Courses: [300, 180], Restos: [40, 30], Divers: [0, 30] }, cdp: 700, cdr: 650 } }, cur: key
  });
  function addM(k, n) { const p = k.split('-').map(Number); const d = new Date(p[0], p[1] - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  api.mig();
  api.setMe({ name: 'Steven', owner: true, avatar: '', theme: 'auto', accent: '', season: 'auto' }); api.hdr();
  for (const t of ['fixes', 'prev', 'com', 'proj', 'cre', 'epa', 'cmp']) { api.go(t); snap('onglet ' + t); }
  // saisies et calculs
  api.go('prev'); set('vars.0.2', '+50'); snap('vars +50'); set('vars.0.2', '150'); snap('vars 150'); set('vars.0.2', '60+40'); snap('vars 60+40'); set('vars.0.2', 'abc'); snap('vars invalide');
  api.go('com'); set('cd.0.2', '+100'); snap('cd +100'); set('cd.1.1', '95'); snap('cd prévu');
  reset(); els['qa-vars-0'] = Object.assign(mk(), { value: '20' }); api.go('prev'); click({ a: 'qadd', v: 'vars.0' }); snap('qadd vars');
  els['qa-cd-0'] = Object.assign(mk(), { value: '36,5' }); api.go('com'); click({ a: 'qadd', v: 'cd.0' }); snap('qadd cd');
  click({ tip: 'vars.0' }); api.go('prev'); click({ tip: 'vars.0' }); snap('bulle ouverte');
  // cases à cocher
  api.go('fixes'); change({ paid: 'fixes.1' }, null, true); snap('fixe passée'); change({ instchk: 'fixes.4' }, null, true); change({ p: 'fixes.4.5.t', n: '' }, '300'); change({ p: 'fixes.4.5.n', n: '' }, '3'); snap('fixe en 3 fois');
  change({ endchk: 'fixes.1' }, null, true); change({ endchk: 'fixes.1' }, null, false); snap('date de fin');
  api.go('com'); change({ paid: 'cd.0' }, null, true); change({ instchk: 'cd.0' }, null, true); snap('commun en plusieurs fois');
  api.go('prev'); change({ dvpaid: 'divers.1' }, null, true); snap('divers payé'); change({ dvpaid: 'divers.1' }, null, false); snap('divers non payé');
  // fenêtre d'ajout pour chaque type
  const modal = (tab, ds, fill) => { api.go(tab); reset(); click(ds); snap('modale ' + (ds.add || ds.v)); fill(); click({}, 'mok'); snap('ajout ' + (ds.add || ds.v)); };
  modal('fixes', { add: 'fixes' }, () => { q('m-l').value = 'Eau'; q('m-a').value = '30'; q('m-d').value = '12'; q('m-p').checked = true; q('m-m').checked = true; q('m-mt').value = '90'; q('m-mn').value = '3'; q('m-ms').value = key; q('m-e').checked = true; q('m-ef').value = addM(key, 5); });
  modal('fixes', { add: 'revenus' }, () => { q('m-l').value = 'Prime'; q('m-a').value = '100'; q('m-d').value = '9'; });
  modal('com', { add: 'cd' }, () => { q('m-l').value = 'Internet'; q('m-a').value = '40'; q('m-r').value = '39,9'; q('m-p').checked = true; });
  modal('com', { add: 'cdv' }, () => { q('m-l').value = 'Essence commune'; q('m-a').value = '80'; q('m-r').value = '25'; });
  modal('com', { add: 'ca' }, () => { q('m-l').value = 'Papa'; q('m-a').value = '50'; });
  modal('prev', { add: 'divers' }, () => { q('m-l').value = 'Livre'; q('m-a').value = '18'; q('m-dt').value = today; q('m-pd').checked = true; });
  modal('prev', { add: 'vars' }, () => { q('m-l').value = 'Loisirs'; q('m-a').value = '80'; q('m-r').value = '12'; });
  api.go('prev'); reset(); click({ add: 'divers' }); click({}, 'mok'); snap('ajout vide refusé'); key2('Escape'); snap('échap');
  // scan de tickets : boîte, enseignes connues, ajout et annulation
  api.go('prev'); snaps.push({ label: 'scan désactivé', html: api.scanBox() });
  api.setScan(true); snaps.push({ label: 'scan actif', html: api.scanBox() });
  const v0 = api.S().vars[0][2], nDiv = api.S().divers.length;
  api.setTK({ store: 'Carrefour City', kind: 'enseigne connue', date: today, total: 12.5, lines: [{ l: 'Pain', a: 10, p: 0 }, { l: 'Piles', a: 2.5, p: 2 }], canLearn: true, learn: true });
  snaps.push({ label: 'scan relecture', html: api.scanBox() });
  api.tkApply(); snap('ticket ajouté'); snaps.push({ label: 'scan historique', html: api.scanBox() });
  api.tkUndo(0); snap('ticket annulé');
  snaps.push({ label: 'enseignes', html: api.shopsHTML(), v0, nDiv, kp: api.shopPoste('CARREFOUR City'), km: api.shopPoste('Transaction Bar'), kr: api.shopPoste("McDonald's France") });
  // scan de tickets sur le compte commun
  const cdv = ['Courses communes (scan)', 300, 0, '', null, key, null, 'v']; api.S().cd.push(cdv);
  api.go('cmp'); api.setScan(true); snaps.push({ label: 'scan commun', html: api.scanBox('c') });
  api.setTK({ scope: 'c', store: 'Lidl', kind: '', date: today, total: 20, lines: [{ l: 'Courses', a: 20, p: api.tkTargets('c').indexOf(cdv) }] });
  snaps.push({ label: 'scan commun relecture', html: api.scanBox('c'), perso: api.scanBox('p') });
  api.tkApply(); const cdAfter = cdv[2], cdHist = api.scanBox('c'); api.tkUndo(api.S().tickets.length - 1);
  snaps.push({ label: 'scan commun fait', cdAfter, cdHist, cdUndo: cdv[2], cdKey: cdv[5] });
  // menu, profil, paramètres
  click({ nav: 'set' }); click({ tab: 'cmp' }); api.go('set');
  api.setCfg({ me: { id: 's', name: 'Steven', email: 's@x.fr', avatar: '', theme: 'dark', accent: '#2547d0', season: 'noel', admin: true }, users: [{ id: 's', name: 'Steven', email: 's@x.fr', avatar: '', admin: true }, { id: 'm', name: 'Marie', email: '', avatar: '', admin: false }], smtp: { host: 'smtp.x', port: 587, secure: false, user: 'u', from: 'B <b@x>', hasPass: true, base: 'https://b.x', fromEnv: false } });
  ['profil', 'look', 'budget', 'users', 'server'].forEach(t => { api.setST(t); snaps.push({ label: 'paramètres admin ' + t, html: api.setHTML() }); });
  api.setCfg({ me: { id: 's', name: 'Steven', email: '', avatar: '', theme: 'auto', accent: '', season: 'auto', admin: true }, users: [], smtp: { host: '', port: 587, secure: false, user: '', from: '', hasPass: false, base: '', fromEnv: false }, ai: { provider: 'anthropic' } }); api.setST('profil'); click({ a: 'stab', v: 'server' }); snaps.push({ label: 'clic onglet serveur', html: api.viewHTML() });
  api.setCfg({ me: { id: 'm', name: 'Marie', email: '', avatar: '', theme: 'auto', accent: '', season: 'auto', admin: false }, users: [], smtp: null }); ['profil', 'look', 'budget', 'users', 'server'].forEach(t => { api.setST(t); snaps.push({ label: 'paramètres membre ' + t, html: api.setHTML() }); });
  snaps.push({ label: 'crédit seul', html: api.crd() });
  return snaps;
}

// ---- chargement des fichiers dans l'ordre de index.html
const pub = path.join(__dirname, '..', 'public');
const html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
const files = [...html.matchAll(/<script src="(js\/[^"]+)"><\/script>/g)].map(m => m[1]);
const src = files.map(f => fs.readFileSync(path.join(pub, f), 'utf8')).join('\n');
const snaps = run(src);

let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ✔ ' : '  ✘ ') + msg); if (!ok) failed++; };
console.log(files.length + ' fichiers JS chargés, ' + snaps.length + ' écrans rendus');
const bad = snaps.filter(s => /undefined|NaN/.test(JSON.stringify(Object.assign({}, s, { state: '' }))));
check(bad.length === 0, 'aucun « undefined » ni « NaN » à l\'écran' + (bad.length ? ' : ' + bad.map(b => b.label).join(', ') : ''));
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const by = l => snaps.find(s => s.label === l);
check(/Total prévu/.test(strip(by('onglet prev').sum)), 'les cartes affichent le total prévu');
check(/Reste prévu en fin de mois/.test(strip(by('onglet com').sum)), 'l\'onglet Commun a ses propres cartes');
check(by('onglet cmp').view.includes('Comparaison avec le mois précédent'), 'le comparatif s\'affiche');
const st = l => JSON.parse(by(l).state);
check(st('vars 150').vars[0][2] === 150, 'saisir 150 dans le réel donne 150');
check(st('vars 60+40').vars[0][2] === 100, '« 60+40 » donne 100');
check(st('vars invalide').vars[0][2] === 100, 'une saisie invalide ne change rien');
check(st('ajout divers').divers.some(x => x[0] === 'Livre'), 'la fenêtre ajoute une dépense diverse');
check(st('ajout cdv').cd.some(x => x[0] === 'Essence commune' && x[7] === 'v'), 'la fenêtre ajoute un budget variable commun');
check(JSON.stringify(st('ajout vide refusé').divers) === JSON.stringify(st('ajout vars').divers), 'un ajout vide est refusé (rien n\'est créé)');
check(/pas activée/.test(by('scan désactivé').html), 'sans clé API, la boîte scan explique comment l’activer');
check(/Prendre une photo/.test(by('scan actif').html) && /Importer une image/.test(by('scan actif').html), 'avec une clé API, les boutons photo et import s’affichent');
check(/Ajouter aux dépenses/.test(by('scan relecture').html) && /Retenir/.test(by('scan relecture').html), 'la relecture du ticket propose d’ajouter et de retenir l’enseigne');
check(st('ticket ajouté').vars[0][2] === by('enseignes').v0 + 10, 'le ticket ajoute ses articles au réel du bon poste');
check(st('ticket ajouté').divers.length === by('enseignes').nDiv + 1, 'un article classé « Divers » devient une dépense diverse');
check(st('ticket ajouté').shops[0][0] === 'Carrefour City', 'l’enseigne est retenue dans la liste');
check(/Carrefour City/.test(by('scan historique').html), 'le ticket apparaît dans l’historique du mois');
check(st('ticket annulé').vars[0][2] === by('enseignes').v0 && st('ticket annulé').divers.length === by('enseignes').nDiv, 'annuler un ticket retire ses montants');
check(by('enseignes').kp === 0 && by('enseignes').kr === 1 && by('enseignes').km === -1, 'les enseignes sont reconnues par mots entiers (Carrefour, McDonald’s, pas « Transaction »)');
const adm = t => by('paramètres admin ' + t).html, mem = t => by('paramètres membre ' + t).html;
check(/Lecture des tickets/.test(by('clic onglet serveur').html), 'cliquer sur l’onglet Serveur affiche ses rubriques');
check(/Profil/.test(adm('profil')) && /Sécurité/.test(adm('profil')) && /Thème/.test(adm('look')) && /Enseignes connues/.test(adm('budget')) && /Données/.test(adm('budget')), 'les onglets Profil, Apparence et Budget montrent leurs rubriques');
check(/Utilisateurs/.test(adm('users')) && /id="ac"/.test(adm('users')) && /Lecture des tickets/.test(adm('server')) && /Compatible OpenAI/.test(adm('server')) && /id="ac"/.test(adm('server')) && /E-mail/.test(adm('server')), 'les onglets admin (Utilisateurs, Serveur) ont leurs rubriques et le mot de passe admin');
check(/>Serveur</.test(adm('profil')) && !/>Serveur</.test(mem('profil')) && !/>Utilisateurs</.test(mem('profil')), 'seul l’admin voit les onglets Utilisateurs et Serveur');
check(['profil', 'look', 'budget'].every(t => !/Lecture des tickets/.test(mem(t))) && /Enseignes connues/.test(mem('budget')) && !/Lecture des tickets/.test(mem('server')), 'un membre voit les enseignes mais jamais la clé API');
check(/Scanner un ticket · compte commun/.test(by('scan commun').html) && /Prendre une photo/.test(by('scan commun').html) && /data-sc="c"/.test(by('scan commun').html), 'l’onglet Commun a sa boîte de scan');
check(/Ajouter aux dépenses/.test(by('scan commun relecture').html) && !/Ajouter aux dépenses/.test(by('scan commun relecture').perso), 'la relecture d’un ticket commun n’apparaît que dans l’onglet Commun');
check(by('scan commun fait').cdAfter === 20 && /Lidl/.test(by('scan commun fait').cdHist) && by('scan commun fait').cdUndo === 0, 'un ticket commun s’ajoute au réel du budget commun, puis s’annule');
process.exit(failed ? 1 : 0);
