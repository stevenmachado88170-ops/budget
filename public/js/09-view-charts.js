/* Graphiques SVG (courbe, barres, anneau) et onglet Comparatif. */

/* Courbe en aire sur les mois (pts = [libellé, valeur, cumul]). */
const chartBox = (pts, title) => {
  const W = 600,
    H = 240,
    pl = 46,
    pr = 14,
    pt = 30,
    pb = 30,
    vals = pts.map(p => p[2]),
    mn = Math.min(0, ...vals),
    mx = Math.max(0, ...vals),
    rg = mx - mn || 1;
  const X = i => pl + (W - pl - pr) * (pts.length > 1 ? i / (pts.length - 1) : 0.5),
    Y = v => pt + (H - pt - pb) * (1 - (v - mn) / rg),
    fx = n => n.toFixed(1);
  const line = pts.map((p, i) => (i ? 'L' : 'M') + fx(X(i)) + ',' + fx(Y(p[2]))).join(' ');
  const area =
    line +
    ' L' +
    fx(X(pts.length - 1)) +
    ',' +
    fx(Y(mn)) +
    ' L' +
    fx(X(0)) +
    ',' +
    fx(Y(mn)) +
    ' Z';
  const ticks = [mn, (mn + mx) / 2, mx]
    .map(
      v =>
        `<line class="gl" x1="${pl}" x2="${W - pr}" y1="${fx(Y(v))}" y2="${fx(Y(v))}"/><text x="${pl - 8}" y="${fx(Y(v) + 4)}" text-anchor="end">${Math.round(v)}</text>`
    )
    .join('');
  const dots = pts
    .map(
      (p, i) =>
        `<circle class="dot" cx="${fx(X(i))}" cy="${fx(Y(p[2]))}" r="5"/><text x="${fx(X(i))}" y="${H - 8}" text-anchor="middle">${esc(p[0])}</text>`
    )
    .join('');
  const last = pts[pts.length - 1];
  return `<div class="box"><h2>${title || 'Évolution du reste cumulé'}</h2><svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Reste cumulé sur 6 mois"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--ac);stop-opacity:.5"/><stop offset="1" style="stop-color:var(--ac);stop-opacity:0"/></linearGradient></defs>${ticks}<path d="${area}" fill="url(#cg)"/><path class="ln" d="${line}"/>${dots}<text class="vl" x="${fx(Math.min(X(pts.length - 1), W - pr - 30))}" y="${fx(Y(last[2]) - 12)}" text-anchor="middle">${esc(f(last[2]))}</text></svg></div>`;
};

/* Couleurs des parts du graphique en anneau. */
const PAL = ['#cf9fca', '#8fb8de', '#9bd1b0', '#e6c27a', '#e29b8d', '#a79cd9', '#b8b8b8'];

/* Graphique en barres groupées (une série par couleur). */
const barChart = (labels, series) => {
  const W = 600,
    H = 240,
    pl = 46,
    pr = 10,
    pt = 16,
    pb = 40,
    mx = Math.max(1, ...series.flatMap(s => s.v)),
    n = labels.length,
    gw = (W - pl - pr) / n,
    bw = Math.min(26, (gw - 8) / series.length),
    Y = v => pt + (H - pt - pb) * (1 - v / mx),
    fx = x => x.toFixed(1);
  const grid = [0, mx / 2, mx]
    .map(
      v =>
        `<line class="gl" x1="${pl}" x2="${W - pr}" y1="${fx(Y(v))}" y2="${fx(Y(v))}"/><text x="${pl - 8}" y="${fx(Y(v) + 4)}" text-anchor="end">${Math.round(v)}</text>`
    )
    .join('');
  const bars = labels
    .map((l, i) => {
      const gx = pl + gw * i,
        tw = series.length * bw + (series.length - 1) * 4,
        x0 = gx + (gw - tw) / 2;
      return (
        series
          .map((s, j) => {
            const y = Y(s.v[i]);
            return `<rect class="b${j}" x="${fx(x0 + j * (bw + 4))}" y="${fx(y)}" width="${fx(bw)}" height="${fx(Math.max(0, Y(0) - y))}" rx="5"/>`;
          })
          .join('') +
        `<text x="${fx(gx + gw / 2)}" y="${H - 14}" text-anchor="middle">${esc(l.length > 9 ? l.slice(0, 8) + '…' : l)}</text>`
      );
    })
    .join('');
  return `<div class="lgd">${series.map((s, j) => `<span><i class="b${j}"></i>${esc(s.n)}</span>`).join('')}</div><svg class="chart" viewBox="0 0 ${W} ${H}" role="img">${grid}${bars}</svg>`;
};

/* Graphique en anneau avec sa légende. */
const donut = sl => {
  sl = sl.filter(x => x[1] > 0);
  const tot = sl.reduce((t, x) => t + x[1], 0);
  if (!tot) return '<p class="note">Rien à répartir pour l’instant.</p>';
  const R = 78,
    r = 48,
    cx = 90,
    cy = 90,
    P = (a, q) => [(cx + q * Math.cos(a)).toFixed(2), (cy + q * Math.sin(a)).toFixed(2)];
  let a = -Math.PI / 2;
  const arcs = sl
    .map((x, i) => {
      const da = (x[1] / tot) * 2 * Math.PI,
        c = PAL[i % PAL.length];
      if (sl.length === 1)
        return `<circle cx="${cx}" cy="${cy}" r="${(R + r) / 2}" fill="none" stroke="${c}" stroke-width="${R - r}"/>`;
      const a2 = a + da,
        big = da > Math.PI ? 1 : 0,
        p1 = P(a, R),
        p2 = P(a2, R),
        p3 = P(a2, r),
        p4 = P(a, r);
      a = a2;
      return `<path d="M${p1[0]},${p1[1]} A${R},${R} 0 ${big} 1 ${p2[0]},${p2[1]} L${p3[0]},${p3[1]} A${r},${r} 0 ${big} 0 ${p4[0]},${p4[1]} Z" fill="${c}"/>`;
    })
    .join('');
  return `<div class="donutw"><svg class="donut" viewBox="0 0 180 180" role="img" aria-label="Répartition des dépenses prévues">${arcs}<text x="90" y="86" text-anchor="middle" class="dl">Total</text><text x="90" y="104" text-anchor="middle" class="vl">${esc(f(tot))}</text></svg><ul class="lg">${sl.map((x, i) => `<li><span><i style="background:${PAL[i % PAL.length]}"></i>${esc(x[0])}</span><span>${f(x[1])} <small>${Math.round((x[1] / tot) * 100)} %</small></span></li>`).join('')}</ul></div>`;
};

/* Onglet Comparatif : ce mois-ci face au mois précédent, avec graphiques. */
const cmpHTML = () => {
  const key = ymKey(new Date()),
    pk = addM(key, -1),
    H = S.hist || {},
    cur = snapNow(),
    pre = H[pk],
    res = x => x.rev - x.fix - x.vr;
  const rows = [
      ['Revenus', 'rev', 1],
      ['Charges fixes', 'fix', 0],
      ['Variables dépensés', 'vr', 0],
      ['Dépenses communes (réel)', 'cdr', 0],
      ['Reste réel du mois', null, 1]
    ],
    val = (x, k) => (k ? x[k] || 0 : res(x));
  let t = `<div class="cmph"><span></span><span>${pre ? MNF(pk) : 'Mois précédent'}</span><span>${MNF(key)}</span><span>Écart</span></div>`;
  rows.forEach(r => {
    const c = val(cur, r[1]),
      p = pre ? val(pre, r[1]) : null,
      d = p == null ? null : c - p,
      pc = p ? (d / Math.abs(p)) * 100 : null,
      flat = d == null || Math.abs(d) < 0.005,
      cls = flat ? '' : (r[2] ? d > 0 : d < 0) ? 'pos' : 'neg';
    t += `<div class="cmpr"><span>${r[0]}</span><span>${p == null ? '—' : f(p)}</span><b>${f(c)}</b><span class="${cls}">${d == null ? '—' : (d > 0 ? '+' : '') + f(d) + (pc == null || flat ? '' : ' <small>(' + (pc > 0 ? '+' : '') + Math.round(pc) + ' %)</small>')}</span></div>`;
  });
  let h = `<div class="box"><h2>Comparaison avec le mois précédent</h2>${pre ? '' : '<p class="note">Pas encore de mois précédent enregistré : l’historique se construit à partir d’aujourd’hui, la comparaison apparaîtra dès le mois prochain.</p>'}${t}</div>`;
  const names = [...new Set(Object.keys(cur.by).concat(pre ? Object.keys(pre.by) : []))].filter(
    n => (cur.by[n] && (cur.by[n][0] || cur.by[n][1])) || (pre && pre.by[n] && pre.by[n][1])
  );
  h += `<div class="box"><h2>Prévu et réel par poste</h2>${
    names.length
      ? barChart(names, [
          { n: 'Prévu', v: names.map(n => (cur.by[n] || [0, 0])[0]) },
          { n: 'Réel', v: names.map(n => (cur.by[n] || [0, 0])[1]) }
        ])
      : '<p class="note">Ajoute des budgets variables pour voir ce graphique.</p>'
  }</div>`;
  if (pre && names.length)
    h += `<div class="box"><h2>Dépenses réelles : ${MNF(pk)} et ${MNF(key)}</h2>${barChart(names, [
      { n: MNF(pk), v: names.map(n => (pre.by[n] || [0, 0])[1]) },
      { n: MNF(key), v: names.map(n => (cur.by[n] || [0, 0])[1]) }
    ])}</div>`;
  h += `<div class="box"><h2>Répartition du total prévu</h2>${donut([['Charges fixes', cur.fix]].concat(names.map(n => [n, (cur.by[n] || [0, 0])[0]])))}</div>`;
  const all = Object.assign({}, H, { [key]: cur }),
    ks = Object.keys(all).sort().slice(-6),
    pts = ks.map(k => {
      const v = res(all[k]);
      return [MNS(k), v, v];
    });
  h +=
    pts.length > 1
      ? chartBox(pts, 'Reste réel mois par mois')
      : `<div class="box"><h2>Reste réel mois par mois</h2><p class="note">Le graphique apparaîtra dès que deux mois seront enregistrés.</p></div>`;
  return h;
};

/* Contenu de l'onglet Projection : les 6 prochains mois. */
function tabProjection(vp) {
  let h;
  const d = new Date();
  let y = d.getFullYear(),
    m = d.getMonth(),
    cum = 0,
    pts = [];
  h =
    '<div class="box"><h2>6 prochains mois</h2><p class="note">Revenu − fixes encore actives − variables prévus. Une date de fin sur une ligne fixe (ex. l’impôt) la retire des mois suivants.</p>';
  for (let n = 0; n < 6; n++) {
    const key = y + '-' + String(m + 1).padStart(2, '0');
    const f2 = sum(actv(S.fixes, key));
    const r = sum(actv(S.revenus, key)) - f2 - vp;
    cum += r;
    pts.push([
      new Date(y, m, 1).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', ''),
      r,
      cum
    ]);
    h += `<div class="tot" style="border:0;margin:0 0 6px;padding:0;font-weight:400"><span>${new Date(y, m, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}<small style="color:var(--mu)"> · fixes ${f(f2)}</small></span><span class="${cl(r)}">${f(r)}</span></div>`;
    m++;
    if (m > 11) {
      m = 0;
      y++;
    }
  }
  h += `<div class="tot"><span>Cumul sur 6 mois</span><span class="${cl(cum)}">${f(cum)}</span></div></div>`;
  h = chartBox(pts) + h;
  return h;
}
