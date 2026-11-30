/* Calculs saisis dans les champs (+100, 64+100), historique des ajouts et info-bulle « total = a + b ». */

/* Évalue une expression avec + − × ÷ et parenthèses, sans utiliser eval. */
const ev = s => {
  let i = 0;
  const pk = () => s[i];
  const prim = () => {
    if (pk() === '(') {
      i++;
      const v = add();
      if (pk() === ')') i++;
      return v;
    }
    const m = /^\d+\.?\d*|^\.\d+/.exec(s.slice(i));
    if (!m) throw 0;
    i += m[0].length;
    return parseFloat(m[0]);
  };
  const un = () => {
    if (pk() === '-') {
      i++;
      return -un();
    }
    if (pk() === '+') {
      i++;
      return un();
    }
    return prim();
  };
  const mul = () => {
    let v = un();
    while (pk() === '*' || pk() === '/') {
      const o = s[i++],
        r = un();
      v = o === '*' ? v * r : v / r;
    }
    return v;
  };
  const add = () => {
    let v = mul();
    while (pk() === '+' || pk() === '-') {
      const o = s[i++],
        r = mul();
      v = o === '+' ? v + r : v - r;
    }
    return v;
  };
  const r = add();
  if (i !== s.length) throw 0;
  return r;
};

// « 64+100 » = 164 ; « +100 » ajoute 100 au montant actuel ; « -20 » en retire 20.
const calc = (raw, prev) => {
  const t = String(raw)
    .replace(/\s/g, '')
    .replace(/,/g, '.')
    .replace(/[x×]/gi, '*')
    .replace(/÷/g, '/');
  if (!t) return 0;
  if (!/^[\d.+\-*/()]+$/.test(t)) return null;
  try {
    const rel = t[0] === '+' || t[0] === '-',
      v = ev(rel ? t.slice(1) : t);
    if (!isFinite(v)) return null;
    return Math.round((rel ? (t[0] === '+' ? prev + v : prev - v) : v) * 100) / 100;
  } catch (e) {
    return null;
  }
};

// ---- Historique des ajouts sur le « réel » (commun et budgets variables) ----
const HI = k => (k === 'cd' ? 6 : 3);

/* Ajouts enregistrés ce mois-ci pour une ligne. */
const hget = (k, x) => {
  const h = x[HI(k)];
  return h && h.m === ymKey(new Date()) && h.e ? h.e : [];
};

/* Enregistre des ajouts dans l'historique d'une ligne (reset = repartir de zéro). */
const hlog = (k, x, entries, reset, kind) => {
  const key = ymKey(new Date()),
    today = ymd(new Date()),
    i = HI(k);
  let h = x[i];
  if (!h || h.m !== key || reset) h = { m: key, e: [] };
  entries.forEach((a, j) =>
    h.e.push(kind && j === entries.length - 1 ? [a, today, kind] : [a, today])
  );
  x[i] = h;
};

/* Décide quoi enregistrer dans l'historique après une saisie directe dans un champ réel. */
const logCell = (k, x, raw, prev, val) => {
  const t = String(raw).replace(/\s/g, '').replace(/,/g, '.');
  if (t === '' || val === 0) {
    hlog(k, x, [], true);
    return;
  }
  const d = Math.round((val - prev) * 100) / 100;
  if (Math.abs(d) < 0.005) return;
  const ex = hget(k, x),
    ok = ex.length && Math.abs(ex.reduce((s, a) => s + a[0], 0) - prev) < 0.005;
  if (ok) {
    hlog(k, x, [d], false);
    return;
  }
  const pure = !/^[+-]/.test(t) && /^\d*\.?\d+(\+\d*\.?\d+)+$/.test(t);
  hlog(k, x, pure && !prev ? t.split('+').map(Number) : prev > 0 ? [prev, d] : [d], true);
};

/* Date courte (ex. 28 nov.). */
const dfmt = d =>
  new Date(d + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

/* Texte « 150,00 € = 100,00 € + 50,00 € ». */
const eqText = e => {
  const sum = Math.round(e.reduce((t, a) => t + a[0], 0) * 100) / 100;
  return (
    f(sum) +
    ' = ' +
    e.map((a, i) => (i ? (a[0] < 0 ? ' − ' + f(-a[0]) : ' + ' + f(a[0])) : f(a[0]))).join('')
  );
};

/* Info-bulle d'un champ réel : le détail du total, ou l'astuce de saisie. */
const hTitle = (k, x) => {
  const e = hget(k, x);
  return e.length > 1 ? eqText(e) : 'Tape +100 pour ajouter, ou 64+100';
};

/* Bulle de détail (liste datée des ajouts) ouverte par le bouton « i ». */
const bubble = (k, x) => {
  const e = hget(k, x),
    key = ymKey(new Date()),
    tot = k === 'cd' ? cdR(x, key) : +x[2] || 0,
    sum = Math.round(e.reduce((t, a) => t + a[0], 0) * 100) / 100;
  return `<div class="bub"><b>${eqText(e)}</b><ul>${e.map((a, i) => `<li><span>${a[0] < 0 ? '− ' + f(-a[0]) : (i ? '+ ' : '') + f(a[0])}</span><small>${dfmt(a[1])}${i ? (a[2] === 'm' ? ' · saisie directe' : '') : ' · départ'}</small></li>`).join('')}</ul>${Math.abs(sum - tot) > 0.005 ? '<small>Le total affiché inclut d’autres ajustements.</small>' : ''}</div>`;
};

/* Ligne dont la bulle de détail est ouverte. */
let tipOpen = null;

/* Ligne « Ajouter au réel » (champ + bouton) sous une dépense. */
const qa = (k, i) => {
  const x = S[k][i],
    id = k + '.' + i,
    e = hget(k, x);
  return `<div class="sub"><label>Ajouter au réel <input type="number" step="0.01" inputmode="decimal" id="qa-${k}-${i}" placeholder="ex. 100"></label><button type="button" class="btn g" data-a="qadd" data-v="${id}" style="padding:6px 14px;font-size:13px">+ Ajouter</button>${e.length > 1 ? `<button type="button" class="tipb" data-tip="${id}" aria-label="Voir le détail du total" title="${esc(eqText(e))}">i</button>` : ''}</div>${e.length > 1 && tipOpen === id ? bubble(k, x) : ''}`;
};
