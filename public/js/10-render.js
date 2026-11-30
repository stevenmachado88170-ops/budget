/* Navigation et rendu général : onglets, menu latéral, cartes de résumé. */

/* Dernier onglet affiché (déclenche l'animation d'entrée au changement d'onglet). */
let lastTab = null;

/* Onglet affiché (fixes, prev, com, proj, cre, epa, cmp ou set pour les paramètres). */
let tab = 'fixes';

/* Liste des onglets : [clé, libellé]. */
const TABS = [
  ['fixes', 'Fixes'],
  ['prev', 'Prévisionnel'],
  ['com', 'Commun'],
  ['proj', 'Projection'],
  ['cre', 'Crédit'],
  ['epa', 'Épargne'],
  ['cmp', 'Comparatif']
];

/* Icônes du menu, une par onglet. */
const NAVI = {
  fixes:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  com: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  proj: '<svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
  cre: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',
  epa: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>'
};

NAVI.cmp =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>';

/* Icônes de Paramètres et de Déconnexion. */
const NAVSET =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  NAVOUT =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';

/* Totaux du mois en cours pour le budget personnel (revenus, charges fixes, budgets variables). */
function monthTotals() {
  syncDiv();
  const key = ymKey(new Date()),
    fx = sum(actv(S.fixes, key)),
    inc = sum(actv(S.revenus, key)),
    vp = sum(S.vars, 1),
    vr = sum(S.vars, 2);
  const st0 = +S.start || 0,
    rp = inc - fx - vp,
    rr = inc - fx - vr;
  return { key, fx, inc, vp, vr, st0, totP: fx + vp, endP: rp + st0, endR: rr + st0 };
}

/* Les quatre cartes de résumé en haut de page (budget personnel). */
function summaryHTML({ inc, fx, vp, st0, totP, endP, endR }) {
  return `<div class="k"><small>Revenus du mois</small><b>${f(inc)}</b></div>
  <div class="k"><small>Total prévu</small><b>${f(totP)}</b><span class="sd">dont fixes ${f(fx)} · variables ${f(vp)}</span></div>
  <div class="k"><small>Reste prévu en fin de mois</small><b class="${cl(endP)}">${f(endP)}</b><span class="sd">${st0 ? 'solde de départ inclus' : 'revenus − total prévu'}</span></div>
  <div class="k"><small>Reste réel</small><b class="${cl(endR)}">${f(endR)}</b><span class="sd">avec les dépenses réelles</span></div>`;
}

/* Onglets (mobile), menu latéral et titre de la page. */
function renderMenus() {
  $('#tabs').innerHTML = TABS.map(
    t => `<button data-tab="${t[0]}" class="${tab == t[0] ? 'on' : ''}">${t[1]}</button>`
  ).join('');
  $('#nav').innerHTML = TABS.map(
    t =>
      `<button class="nv${tab == t[0] ? ' on' : ''}" data-tab="${t[0]}" title="${t[1]}">${NAVI[t[0]]}<span>${t[1]}</span></button>`
  ).join('');
  $('#ptitle').textContent =
    tab == 'set' ? 'Paramètres' : (TABS.find(t => t[0] == tab) || ['', 'Budget'])[1];
  $('#navb').innerHTML =
    `<button class="nv${tab == 'set' ? ' on' : ''}" data-nav="set" title="Paramètres">${NAVSET}<span>Paramètres</span></button><button class="nv" data-nav="out" title="Déconnexion">${NAVOUT}<span>Déconnexion</span></button>`;
}

/* Affiche tout : cartes, menus, puis le contenu de l'onglet courant. */
function render() {
  if (!ready) {
    $('#view').innerHTML = '<p class="note">Chargement…</p>';
    return;
  }
  $('#sum').style.display = tab == 'set' ? 'none' : '';
  $('#gear').classList.toggle('on', tab == 'set');
  $('#sum').classList.toggle('c5', tab === 'com');
  if (tab !== lastTab) {
    lastTab = tab;
    const vw = $('#view');
    vw.classList.remove('enter');
    void vw.offsetWidth;
    vw.classList.add('enter');
  }
  const m = monthTotals();
  $('#sum').innerHTML = tab === 'com' ? comCards() : summaryHTML(m);
  renderMenus();
  const views = {
    fixes: tabFixes,
    prev: () => tabPrev(m),
    com: tabCommun,
    proj: () => tabProjection(m.vp),
    cre: crd,
    epa: gl,
    cmp: cmpHTML
  };
  if (tab !== 'set') $('#view').innerHTML = views[tab] ? views[tab]() : '';
}
