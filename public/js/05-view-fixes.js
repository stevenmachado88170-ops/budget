/* Onglet Fixes : revenus, charges fixes, paiement en plusieurs fois, calendrier du mois. */

/* Lignes dont le champ « date de fin » est affiché (case cochée). */
const showEnd = new Set();

/* Une ligne éditable (libellé, montant, options) des listes simples. */
const row = (k, i) =>
  `<div class="r${(k == 'fixes' || k == 'revenus') && S[k][i][4] === ymKey(new Date()) ? ' paid' : ''}${(k == 'fixes' || k == 'revenus') && !actv([S[k][i]], ymKey(new Date())).length ? ' off' : ''}" data-row="${k}.${i}"><span class="g" data-g aria-label="Déplacer">⠿</span>${k == 'fixes' || k == 'revenus' ? `<input type="checkbox" class="pd" data-paid="${k}.${i}" ${S[k][i][4] === ymKey(new Date()) ? 'checked' : ''} title="${k == 'fixes' ? 'Passé ce mois' : 'Reçu ce mois'}" aria-label="${k == 'fixes' ? 'Passé ce mois' : 'Reçu ce mois'}">` : ''}<input data-p="${k}.${i}.0" value="${esc(S[k][i][0])}" placeholder="Libellé"><input type="text" inputmode="decimal" data-calc data-p="${k}.${i}.1" value="${S[k][i][1]}" title="Tape +100 pour ajouter, ou 64+100"><button data-del="${k}.${i}" aria-label="Supprimer">×</button>${k == 'fixes' || k == 'revenus' ? `<div class="sub"><label>Le <input type="number" min="1" max="31" inputmode="numeric" data-n data-p="${k}.${i}.3" value="${S[k][i][3] || ''}" aria-label="Jour du mois"> du mois</label><label><input type="checkbox" data-endchk="${k}.${i}" ${S[k][i][2] || showEnd.has(k + '.' + i) ? 'checked' : ''}> Date de fin</label>${S[k][i][2] || showEnd.has(k + '.' + i) ? `<input type="month" data-p="${k}.${i}.2" value="${S[k][i][2] || ''}" aria-label="Date de fin">` : ''}</div>` : ''}${k == 'fixes' ? instUI(k, i) : ''}${k == 'divers' ? `<div class="sub"><label>Date <input type="date" data-p="divers.${i}.2" value="${S[k][i][2] || ''}"></label><label><input type="checkbox" data-dvpaid="divers.${i}" ${S[k][i][3] !== false ? 'checked' : ''}> Déjà payé</label></div>` : ''}</div>`;

/* Phrase d'état d'un paiement en plusieurs fois (échéance 2/4, reste à payer…). */
const instInfo = (i, amt) => {
  if (!i || !i.n || !i.s) return 'Choisis le mois du premier paiement.';
  const q = i.s.split('-').map(Number),
    now = new Date(),
    n = (now.getFullYear() - q[0]) * 12 + now.getMonth() + 1 - q[1] + 1,
    reste = Math.max(0, i.n - Math.max(n, 0));
  const st =
    n < 1 ? 'commence en ' + dt(q[0], q[1] - 1) : n > i.n ? 'terminé' : 'échéance ' + n + '/' + i.n;
  return (
    i.n + ' × ' + f(amt) + ' · ' + st + (n >= 1 && n <= i.n ? ' · reste ' + f(reste * amt) : '')
  );
};

/* Contrôles du paiement en plusieurs fois : total, nombre de fois, mois de départ. */
const instUI = (k, i) => {
  const x = S[k][i],
    ix = k == 'cd' ? 4 : 5,
    v = x[ix],
    p = `${k}.${i}.${ix}`;
  return `<div class="sub"><label><input type="checkbox" data-instchk="${k}.${i}" ${v ? 'checked' : ''}> Paiement en plusieurs fois</label>${v ? `<label>Total <input type="number" step="0.01" inputmode="decimal" data-n data-p="${p}.t" value="${v.t}"></label><label>en <input type="number" min="2" max="60" inputmode="numeric" data-n data-p="${p}.n" value="${v.n}"> fois</label><label>dès <input type="month" data-p="${p}.s" value="${v.s || ''}"></label>` : ''}</div>${v ? `<div class="sub" style="font-size:12px;padding-top:0">${instInfo(v, +x[1] || 0)}</div>` : ''}`;
};

/* Lignes « déjà passé » et « reste à passer » sous une liste. */
const paidLine = k => {
  const key = ymKey(new Date()),
    a = actv(S[k], key),
    done = sum(a.filter(x => x[4] === key)),
    rest = sum(a.filter(x => x[4] !== key)),
    st = 'border:0;margin:3px 0 0;padding:0;font-weight:400;color:var(--mu)';
  return `<div class="tot" style="${st}"><span>${k == 'fixes' ? 'Déjà passé ce mois' : 'Déjà reçu ce mois'}</span><span>${f(done)}</span></div><div class="tot" style="${st}"><span>${k == 'fixes' ? 'Reste à passer' : 'Reste à recevoir'}</span><span>${f(rest)}</span></div>`;
};

/* Boîte complète d'une liste de lignes (revenus, charges fixes, apports). */
const list = (k, title, note) =>
  `<div class="box"><h2>${title}</h2>${note ? `<p class="note">${note}</p>` : ''}${S[k].map((_, i) => row(k, i)).join('')}<button class="add" data-add="${k}">+ Ajouter ${k == 'revenus' ? 'un revenu' : 'une ligne'}</button><div class="tot"><span>Total</span><span>${f(sum(actv(S[k], ymKey(new Date()))))}</span></div>${k == 'fixes' || k == 'revenus' ? paidLine(k) : ''}</div>`;

/* Calendrier du mois : chaque mouvement fixe avec le solde du compte après lui. */
const cal = () => {
  const key = ymKey(new Date()),
    ev = [],
    fa = actv(S.fixes, key),
    ra = actv(S.revenus, key);
  ra.forEach(x => {
    if (+x[3] && (+x[1] || 0)) ev.push([+x[3], x[0] || '—', +x[1] || 0, x[4] === key]);
  });
  fa.forEach(x => {
    if (+x[3] && (+x[1] || 0)) ev.push([+x[3], x[0] || '—', -(+x[1] || 0), x[4] === key]);
  });
  ev.sort((a, b) => a[0] - b[0] || b[2] - a[2]);
  const nod = fa.concat(ra).filter(x => !+x[3] && (+x[1] || 0)).length;
  let bal = +S.start || 0;
  let h = `<div class="box"><h2>Calendrier du mois</h2><p class="note">Solde après chaque mouvement fixe. Les dépenses variables ne sont pas incluses.</p>
  <div class="r" style="margin:0 0 10px"><span style="flex:1">Solde au 1er du mois</span><input type="number" step="0.01" inputmode="decimal" data-n data-p="start" value="${S.start || 0}"></div>`;
  ev.forEach(e => {
    bal += e[2];
    h += `<div class="tot" style="border:0;margin:0 0 6px;padding:0;font-weight:400"><span>${e[3] ? '✓ ' : ''}${e[0]} · ${esc(e[1])}</span><span><span class="${e[2] < 0 ? 'neg' : 'pos'}">${f(e[2])}</span> <small style="color:var(--mu)">→ <span class="${cl(bal)}">${f(bal)}</span></small></span></div>`;
  });
  if (nod) h += `<p class="note">${nod} ligne(s) sans jour ne figurent pas dans le calendrier.</p>`;
  return h + '</div>';
};

/* Contenu de l'onglet Fixes. */
function tabFixes() {
  return (
    list(
      'revenus',
      'Revenus',
      'Salaire, aides (CAF…), pensions… Mets une date de fin pour une aide limitée dans le temps.'
    ) +
    list('fixes', 'Charges fixes', 'Ce qui part chaque mois, quoi qu’il arrive.') +
    cal()
  );
}
