/* Onglet Commun : apports, dépenses communes, budgets variables communs, bilan. */

/* Boîte des dépenses communes (kind « fix ») ou des budgets variables communs (kind « v »). */
const cdBox = kind => {
  const v2 = kind === 'v',
    key = ymKey(new Date()),
    on = x => inWin(x[4], key),
    L = S.cd.filter(x => (x[7] === 'v') === v2),
    A = L.filter(on),
    P = sum(A, 1),
    R = A.reduce((t, x) => t + cdR(x, key), 0),
    done = sum(
      A.filter(x => x[3] === key),
      1
    ),
    rest = sum(
      A.filter(x => x[3] !== key),
      1
    ),
    st = 'border:0;margin:3px 0 0;padding:0;font-weight:400;color:var(--mu)';
  let h = `<div class="box"><h2>${v2 ? 'Budgets variables communs' : 'Dépenses communes'}</h2><p class="note">${v2 ? 'Un plafond par poste (courses, sorties, essence…) et ce qui est déjà dépensé. Le réel repart à 0 chaque mois. Astuce : tape +100 dans le réel pour l’ajouter, ou utilise « Ajouter au réel ». Partagé entre vos deux profils.' : 'Loyer, énergie… Fixe le prévu, saisis le réel, coche ce qui est passé. Astuce : tape +100 dans un montant pour l’ajouter au total, ou utilise « Ajouter au réel ». Partagé entre vos deux profils.'}</p><div class="hd"><span>Prévu</span><span>Réel</span></div>`;
  S.cd.forEach((v, i) => {
    if ((v[7] === 'v') !== v2) return;
    const p = +v[1] || 0,
      r = cdR(v, key),
      w = p ? Math.min(100, (r / p) * 100) : r ? 100 : 0,
      paid = !v2 && v[3] === key;
    h += `<div class="r${paid ? ' paid' : ''}${on(v) ? '' : ' off'}" data-row="cd.${i}"><span class="g" data-g aria-label="Déplacer">⠿</span>${v2 ? '' : `<input type="checkbox" class="pd" data-paid="cd.${i}" ${paid ? 'checked' : ''} title="Passé ce mois" aria-label="Passé ce mois">`}<input data-p="cd.${i}.0" value="${esc(v[0])}" placeholder="${v2 ? 'Budget' : 'Dépense'}"><input type="text" inputmode="decimal" data-calc title="Tape +100 pour ajouter, ou 64+100" data-p="cd.${i}.1" value="${v[1] || 0}"><input type="text" inputmode="decimal" data-calc title="${hTitle('cd', v)}" data-p="cd.${i}.2" value="${r}"><button data-del="cd.${i}" aria-label="Supprimer">×</button>${qa('cd', i)}${v2 ? '' : instUI('cd', i)}</div><div class="bar"><i class="${r > p ? 'over' : ''}" style="width:${w}%"></i></div>`;
  });
  if (v2 && !L.length) h += '<p class="note">Aucun budget variable commun pour l’instant.</p>';
  return (
    h +
    `<button class="add" data-add="${v2 ? 'cdv' : 'cd'}">+ Ajouter ${v2 ? 'un budget variable' : 'une dépense'}</button><div class="tot"><span>Prévu / réel</span><span>${f(P)} / ${f(R)}</span></div>` +
    (v2
      ? `<div class="tot" style="${st}"><span>Reste du budget</span><span class="${cl(P - R)}">${f(P - R)}</span></div>`
      : `<div class="tot" style="${st}"><span>Déjà passé ce mois</span><span>${f(done)}</span></div><div class="tot" style="${st}"><span>Reste à passer</span><span>${f(rest)}</span></div>`) +
    `</div>`
  );
};

/* Totaux du compte commun : apports, prévu, réel et restes. */
const comT = () => {
  const key = ymKey(new Date()),
    a = sum(S.ca),
    A = S.cd.filter(x => inWin(x[4], key)),
    F = A.filter(x => x[7] !== 'v'),
    V = A.filter(x => x[7] === 'v'),
    rr = l => l.reduce((t, x) => t + cdR(x, key), 0),
    Pf = sum(F, 1),
    Pv = sum(V, 1),
    Rf = rr(F),
    Rv = rr(V),
    R = Rf + Rv;
  return { a, Pf, Pv, P: Pf + Pv, Rf, Rv, R, ep: a - Pf - Pv, er: a - R };
};

/* Cartes de résumé de l'onglet Commun. */
const comCards = () => {
  const T = comT();
  return `<div class="k"><small>Apports du mois</small><b>${f(T.a)}</b></div>
  <div class="k"><small>Total prévu</small><b>${f(T.P)}</b><span class="sd">dont dépenses ${f(T.Pf)} · variables ${f(T.Pv)}</span></div>
  <div class="k"><small>Total réel</small><b>${f(T.R)}</b><span class="sd">dont dépenses ${f(T.Rf)} · variables ${f(T.Rv)}</span></div>
  <div class="k"><small>Reste prévu en fin de mois</small><b class="${cl(T.ep)}">${f(T.ep)}</b><span class="sd">apports − total prévu</span></div>
  <div class="k"><small>Reste réel</small><b class="${cl(T.er)}">${f(T.er)}</b><span class="sd">apports − total réel</span></div>`;
};

/* Bilan du mois du compte commun. */
const comBilan = () => {
  const T = comT(),
    L = (a, b, c, w) =>
      `<div class="tot" style="margin:${w ? '8px' : '0'} 0 0;padding:${w ? '8px' : '0'} 0 0;${w ? '' : 'border:0;'}font-weight:${w ? 600 : 400}"><span>${a}</span><span class="${c || ''}">${b}</span></div>`;
  return (
    `<div class="box"><h2>Bilan du mois · compte commun</h2>` +
    L('Apports du mois', '+ ' + f(T.a)) +
    L('Dépenses communes prévues', '− ' + f(T.Pf)) +
    L('Budgets variables communs prévus', '− ' + f(T.Pv)) +
    L('Total prévu des dépenses', f(T.P), '', 1) +
    L('Reste prévu en fin de mois', f(T.ep), cl(T.ep), 1) +
    L('Dépenses communes réelles', '− ' + f(T.Rf)).replace('margin:0 0 0', 'margin:14px 0 0') +
    L('Budgets variables communs réels', '− ' + f(T.Rv)) +
    L('Total réel des dépenses', f(T.R), '', 1) +
    L('Reste réel', f(T.er), cl(T.er), 1) +
    (T.a
      ? S.ca
          .map(
            x =>
              `<p class="note" style="margin:6px 0 0">${esc(x[0] || '—')} : ${Math.round(((+x[1] || 0) / T.a) * 100)} % des apports</p>`
          )
          .join('')
      : '') +
    `</div>`
  );
};

/* Contenu de l'onglet Commun. */
function tabCommun() {
  return (
    list(
      'ca',
      'Apports au compte commun',
      'Ce que chacun verse chaque mois. Partagé entre vos deux profils.'
    ) +
    cdBox('fix') +
    cdBox('v') +
    scanBox('c') +
    comBilan()
  );
}
