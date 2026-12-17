/* Onglet Prévisionnel : budgets variables, dépenses diverses, bilan du mois. */

/* Boîte des dépenses diverses du mois. */
const dvBox = () => {
  const key = ymKey(new Date()),
    all = S.divers || [],
    idx = all.map((_, i) => i).filter(i => (all[i][2] || key).startsWith(key)),
    old = all.length - idx.length;
  return `<div class="box"><h2>Dépenses diverses</h2><p class="note">Achats ponctuels du mois (cadeaux, réparations, sorties…). Chaque dépense alimente le poste « Divers » ci-dessus : le prévu compte toutes les dépenses du mois, le réel seulement celles déjà payées.</p>${idx.map(i => row('divers', i)).join('')}<button class="add" data-add="divers">+ Ajouter une dépense</button><div class="tot"><span>Total prévu du mois</span><span>${f(divMonth())}</span></div><div class="tot" style="border:0;margin:3px 0 0;padding:0;font-weight:400;color:var(--mu)"><span>Dont déjà payé (réel)</span><span>${f(divPaid())}</span></div>${old ? `<p class="note" style="margin:8px 0 0">${old} dépense(s) des mois précédents conservée(s).</p>` : ''}</div>`;
};

/* Bilan du mois du budget personnel, ligne par ligne. */
const bilanBox = (inc, fx, vp, vr, st0) => {
  const L = (a, b, c, w) =>
      `<div class="tot" style="margin:${w ? '8px' : '0'} 0 0;padding:${w ? '8px' : '0'} 0 0;${w ? '' : 'border:0;'}font-weight:${w ? 600 : 400}"><span>${a}</span><span class="${c || ''}">${b}</span></div>`,
    tp = fx + vp,
    ep = st0 + inc - tp,
    er = st0 + inc - fx - vr;
  return (
    `<div class="box"><h2>Bilan du mois</h2>` +
    (st0 ? L('Solde au 1er du mois', f(st0)) : '') +
    L('Revenus du mois', '+ ' + f(inc)) +
    L('Charges fixes', '− ' + f(fx)) +
    L('Budgets variables prévus', '− ' + f(vp)) +
    L('Total prévu des dépenses', f(tp), '', 1) +
    L('Reste prévu en fin de mois', f(ep), cl(ep), 1) +
    L('Avec les dépenses réelles (' + f(vr) + ' de variables)', f(er), cl(er)) +
    `</div>`
  );
};

/* Contenu de l'onglet Prévisionnel (reçoit les totaux du mois calculés par monthTotals). */
function tabPrev({ inc, fx, vp, vr, st0 }) {
  let h;
  h = `<div class="box"><h2>Budgets variables</h2><p class="note">Fixe un plafond, puis saisis ce que tu as déjà dépensé ce mois-ci. Astuce : tape +100 dans un montant pour l’ajouter au total, ou 64+100 pour additionner.</p><div class="hd"><span>Prévu</span><span>Réel</span></div>`;
  S.vars.forEach((v, i) => {
    const p = +v[1] || 0,
      r = +v[2] || 0,
      w = p ? Math.min(100, (r / p) * 100) : r ? 100 : 0;
    h += `<div class="r" data-row="vars.${i}"><span class="g" data-g aria-label="Déplacer">⠿</span><input data-p="vars.${i}.0" value="${esc(v[0])}" placeholder="Poste"><input type="text" inputmode="decimal" data-calc title="Tape +100 pour ajouter, ou 64+100" data-p="vars.${i}.1" value="${v[1]}"${/^divers/i.test(v[0]) ? ' readonly title="Calculé depuis Dépenses diverses"' : ''}><input type="text" inputmode="decimal" data-calc title="${hTitle('vars', v)}" data-p="vars.${i}.2" value="${v[2]}"${/^divers/i.test(v[0]) ? ' readonly title="Calculé depuis Dépenses diverses"' : ''}><button data-del="vars.${i}" aria-label="Supprimer">×</button>${/^divers/i.test(v[0]) ? '' : qa('vars', i)}</div><div class="bar"><i class="${r > p ? 'over' : ''}" style="width:${w}%"></i></div>`;
  });
  h += `<button class="add" data-add="vars">+ Ajouter un poste</button><div class="tot"><span>Prévu / réel</span><span>${f(vp)} / ${f(vr)}</span></div></div>${dvBox()}${scanBox()}
    <div class="box"><h2>Importer un relevé</h2><p class="note">Fichier CSV exporté depuis BoursoBank : les dépenses par carte du mois en cours remplissent la colonne Réel (essence et virements exclus).</p><input type="file" accept=".csv,text/csv" id="csv"></div>${bilanBox(inc, fx, vp, vr, st0)}`;
  return h;
}
