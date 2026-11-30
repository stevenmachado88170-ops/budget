/* Onglets Crédit et Épargne. */

/* Champ de formulaire avec son étiquette. */
const fld = (l, p, v, n, st) =>
  `<label>${l}<input ${n ? 'type="number" step="' + (st || '0.01') + '" inputmode="decimal" data-n ' : 'type="month" '}data-p="${p}" value="${v}"></label>`;

/* Simule le remboursement d'un crédit : nombre de mois et intérêts restants. */
const sim = (bal, p, r, max) => {
  let k = 0,
    it = 0;
  while (bal > 0.005 && k < max) {
    const i = bal * r;
    if (p <= i + 1e-9) return { k: max, it: 0 };
    it += i;
    bal -= Math.min(bal, p - i);
    k++;
  }
  return { k, it };
};

/* Onglet Crédit : une boîte par crédit avec le détail du remboursement. */
const crd = () => {
  let h = '';
  S.credits.forEach((x, i) => {
    const cap = +x.cap || 0,
      n = Math.round(+x.dur || 0),
      r = (+x.rate || 0) / 1200,
      ins = +x.ins || 0,
      ex = +x.ex || 0;
    const cp = cap && n ? (r ? (cap * r) / (1 - Math.pow(1 + r, -n)) : cap / n) : 0,
      p = +x.pay > 0 ? +x.pay : cp;
    let out = '<p class="note">Renseigne le capital, la durée et le taux pour voir le détail.</p>';
    if (cap && n && p) {
      const sp = (x.start || '').split('-').map(Number),
        sy = sp[0],
        sm = sp[1],
        now = new Date();
      const e = sy
        ? Math.max(0, Math.min(n, (now.getFullYear() - sy) * 12 + now.getMonth() + 1 - sm))
        : 0;
      let bal = cap,
        tot = 0,
        paid = 0,
        bn = cap;
      for (let k = 1; k <= n && bal > 0.005; k++) {
        const it = bal * r;
        bal -= Math.min(bal, p - it);
        tot += it;
        if (k <= e) {
          paid += it;
          bn = bal;
        }
      }
      const left = tot - paid,
        rem = n - e,
        L = (a, b) =>
          `<div class="tot" style="border:0;margin:0 0 4px;padding:0;font-weight:400"><span>${a}</span><span>${b}</span></div>`;
      out =
        `<div class="bar"><i style="width:${Math.min(100, (e / n) * 100)}%"></i></div>` +
        L('Mensualité' + (ins ? ' (assurance incluse)' : ''), f(p + ins)) +
        (+x.pay > 0 && cp && Math.abs(cp - p) > 0.5
          ? L('Mensualité calculée (sans assurance)', f(cp))
          : '') +
        L('Intérêts sur la durée', f(tot)) +
        L('Coût des intérêts + assurance', f(tot + ins * n)) +
        L('Échéances payées / restantes', e + ' / ' + rem) +
        L('Total déjà versé', f(e * (p + ins))) +
        L('dont capital remboursé', f(cap - bn)) +
        L('dont intérêts + assurance', f(paid + e * ins)) +
        L('Capital restant dû (estimé)', f(bn)) +
        L('Intérêts restants', f(left)) +
        L('Reste à payer (mensualités)', f(rem * (p + ins))) +
        (sy ? L('Dernière échéance', dt(sy, sm + n - 2)) : '');
      if (ex > 0 && rem > 0) {
        const s2 = sim(Math.max(0, bn - ex), p, r, 600);
        out += `<p class="note" style="margin:8px 0 0">Remboursement anticipé de ${f(ex)} : ${s2.k >= 600 ? 'mensualité trop faible pour solder le reste' : 'tu économises ' + f(Math.max(0, left - s2.it)) + ' d’intérêts et ' + Math.max(0, rem - s2.k) + ' mois'}.</p>`;
      }
    }
    h +=
      `<div class="box"><div class="r"><input data-p="credits.${i}.n" value="${esc(x.n)}" placeholder="Nom du crédit"><button data-del="credits.${i}" aria-label="Supprimer">×</button></div><div class="fg">` +
      fld('Capital emprunté (€)', `credits.${i}.cap`, x.cap, 1) +
      fld('Taux annuel (%)', `credits.${i}.rate`, x.rate, 1, '0.001') +
      fld('Durée (mois)', `credits.${i}.dur`, x.dur, 1, '1') +
      fld('1re mensualité', `credits.${i}.start`, x.start || '', 0) +
      fld('Assurance (€/mois)', `credits.${i}.ins`, x.ins, 1) +
      fld('Mensualité imposée (0 = calculée)', `credits.${i}.pay`, x.pay, 1) +
      fld('Remboursement anticipé (€)', `credits.${i}.ex`, x.ex, 1) +
      `</div>` +
      out +
      `</div>`;
  });
  return (
    h +
    '<button class="add" data-add="credits">+ Ajouter un crédit</button><p class="note">Estimations indicatives : ton tableau d’amortissement fait foi.</p>'
  );
};

/* Onglet Épargne : objectifs et date d'atteinte estimée. */
const gl = () => {
  let h =
      '<div class="box"><h2>Objectifs d’épargne</h2><p class="note">Un objectif, ce que tu as déjà et ce que tu mets de côté chaque mois.</p>',
    tm = 0;
  S.goals.forEach((g, i) => {
    const t = +g.target || 0,
      s = +g.saved || 0,
      m = +g.month || 0,
      left = Math.max(0, t - s);
    tm += m;
    const mo = left === 0 ? 0 : m > 0 ? Math.ceil(left / m) : null,
      d = new Date();
    const end = mo ? dt(d.getFullYear(), d.getMonth() + mo) : '';
    h +=
      `<div style="border-top:1px solid var(--bd);padding-top:8px;margin-top:8px"><div class="r"><input data-p="goals.${i}.n" value="${esc(g.n)}" placeholder="Objectif"><button data-del="goals.${i}" aria-label="Supprimer">×</button></div><div class="fg">` +
      fld('Objectif (€)', `goals.${i}.target`, g.target, 1) +
      fld('Déjà épargné (€)', `goals.${i}.saved`, g.saved, 1) +
      fld('Mis de côté / mois (€)', `goals.${i}.month`, g.month, 1) +
      `</div><div class="bar"><i style="width:${t ? Math.min(100, (s / t) * 100) : 0}%"></i></div><p class="note" style="margin:0">${t && !left ? 'Objectif atteint.' : mo === null ? 'Indique un montant mensuel pour estimer la date.' : 'Reste ' + f(left) + ' · ' + mo + ' mois · vers ' + end}</p></div>`;
  });
  return (
    h +
    `<button class="add" data-add="goals">+ Ajouter un objectif</button><div class="tot"><span>Épargne mensuelle totale</span><span>${f(tm)}</span></div></div>`
  );
};
