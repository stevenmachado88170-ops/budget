/* Scan de tickets de caisse : photo ou image → lecture par Claude (via le serveur) → ajout au réel des budgets variables. */

/* Vrai si le serveur a une clé API pour lire les tickets (reçu avec les données). */
let scanOK = false;

/* Ticket en cours de relecture : { busy } | { err } | { store, kind, date, total, lines, known, canLearn, learn }. */
let TK = null;

/* Mots d'un nom sans accents ni ponctuation (sert à comparer les noms d'enseignes). */
const words = s =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/* Postes qui peuvent recevoir un ticket : budgets variables perso (sc « p ») ou budgets variables communs du mois (sc « c »). */
const tkT = sc => (sc === 'c' ? S.cd.filter(x => x[7] === 'v' && inWin(x[4], ymKey(new Date()))) : S.vars);

/* Numéro du poste associé à une enseigne connue (liste des paramètres), ou -1. Mots entiers seulement. */
const shopPoste = (name, sc) => {
  const n = ' ' + words(name) + ' ',
    L = tkT(sc);
  for (const [k, p] of S.shops || []) {
    const w = words(k);
    if (w && n.includes(' ' + w + ' ')) {
      const i = L.findIndex(v => v[0] === p);
      if (i >= 0) return i;
    }
  }
  return -1;
};

/* Réduit la photo (2200 px max) en JPEG pour l'envoyer au serveur. */
const shrink = file =>
  new Promise((ok, ko) => {
    const im = new Image(),
      u = URL.createObjectURL(file);
    im.onload = () => {
      const k = Math.min(1, 2200 / Math.max(im.width, im.height)),
        c = document.createElement('canvas');
      c.width = Math.round(im.width * k);
      c.height = Math.round(im.height * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      ok(c.toDataURL('image/jpeg', 0.82));
    };
    im.onerror = () => {
      URL.revokeObjectURL(u);
      ko();
    };
    im.src = u;
  });

/* Liste déroulante des postes variables (sel = poste choisi, blank = libellé d'une entrée vide). */
const posteOpts = (sel, blank, sc) =>
  (blank ? `<option value="">${blank}</option>` : '') +
  tkT(sc)
    .map((v, i) => `<option value="${i}"${i === sel ? ' selected' : ''}>${esc(v[0] || 'Poste ' + (i + 1))}</option>`)
    .join('');

/* Boîte « Scanner un ticket » de l'onglet Prévisionnel. */
const scanBox = (sc = 'p') => {
  let h = `<div class="box"><h2>Scanner un ticket${sc === 'c' ? ' · compte commun' : ''}</h2>`;
  if (!scanOK)
    return (
      h +
      '<p class="note">La lecture des tickets n’est pas activée : l’administrateur doit enregistrer une clé API dans Paramètres → Lecture des tickets.</p></div>'
    );
  if (sc === 'c' && !tkT('c').length)
    return h + '<p class="note">Ajoute d’abord un budget variable commun pour pouvoir y ajouter des tickets.</p></div>';
  const mine = TK && (TK.scope || 'p') === sc;
  h +=
    '<p class="note">Prends une photo ou importe une image du ticket : le serveur l’envoie au service de lecture configuré pour la lire, le ticket est classé selon l’enseigne, puis tu vérifies avant de l’ajouter au réel.</p>';
  if (!mine || TK.err)
    h += `<div class="u"><label class="btn">📷 Prendre une photo<input type="file" accept="image/*" capture="environment" id="tk1" data-sc="${sc}" hidden></label><label class="btn g">🖼 Importer une image<input type="file" accept="image/*" id="tk2" data-sc="${sc}" hidden></label></div>`;
  if (mine && TK.busy) h += '<p class="note">Lecture du ticket en cours…</p>';
  if (mine && TK.err) h += `<p class="note" style="color:var(--bad)">${esc(TK.err)}</p>`;
  if (mine && TK.lines) {
    const tot = TK.lines.reduce((t, x) => t + (+x.a || 0), 0),
      okD = /^\d{4}-\d{2}-\d{2}$/.test(TK.date || '');
    h += `<p class="note"><b>${esc(TK.store || 'Ticket')}</b>${TK.kind ? ' (' + esc(TK.kind) + ')' : ''} · ${okD ? dfmt(TK.date) : 'date inconnue'}</p>`;
    if (okD && !TK.date.startsWith(ymKey(new Date())))
      h += '<p class="note" style="color:var(--bad)">Ce ticket date d’un autre mois : il sera quand même ajouté au mois en cours.</p>';
    h += `<select class="tks" data-tkall aria-label="Tout classer dans">${posteOpts(-1, 'Tout classer dans…', sc)}</select>`;
    h += TK.lines
      .map(
        (x, i) =>
          `<div class="tkl"><input data-tk="${i}.l" value="${esc(x.l)}" aria-label="Article"><input data-tk="${i}.a" inputmode="decimal" value="${x.a}" aria-label="Montant"><button data-tkdel="${i}" aria-label="Retirer cette ligne">×</button><select data-tk="${i}.p" aria-label="Poste">${posteOpts(x.p, '', sc)}</select></div>`
      )
      .join('');
    h += `<div class="tot"><span>Total des lignes</span><span>${f(tot)}</span></div>`;
    if (TK.total && Math.abs(TK.total - tot) > 0.05)
      h += `<p class="note" style="color:var(--bad)">Le ticket indique ${f(TK.total)} : vérifie les lignes.</p>`;
    if (TK.canLearn)
      h += `<label class="mck"><input type="checkbox" data-learn ${TK.learn ? 'checked' : ''}> Retenir « ${esc(TK.store)} » pour les prochains tickets</label>`;
    h +=
      '<div class="u" style="margin-top:8px"><button class="btn" data-tkok>Ajouter aux dépenses</button><button class="btn g" data-tkno>Annuler</button></div>';
  }
  const key = ymKey(new Date()),
    hist = (S.tickets || [])
      .map((x, i) => [x, i])
      .filter(([x]) => x.m === key && (x.sc || 'p') === sc)
      .slice(-5)
      .reverse();
  if (hist.length)
    h +=
      '<p class="note" style="margin-top:12px">Tickets ajoutés ce mois-ci</p>' +
      hist
        .map(
          ([x, i]) =>
            `<div class="tkh"><span>${esc(x.s || 'Ticket')} · ${x.d ? dfmt(x.d) : ''} · ${f(sum(x.t, 1))}</span><button data-tkundo="${i}" aria-label="Annuler ce ticket" title="Annuler ce ticket">×</button></div>`
        )
        .join('');
  return h + '</div>';
};

/* Ajoute les lignes relues au réel des postes (ou aux dépenses diverses), puis retient l'enseigne si demandé. */
const tkApply = () => {
  const key = ymKey(new Date()),
    today = ymd(new Date()),
    sc = TK.scope === 'c' ? 'c' : 'p',
    L = tkT(sc),
    by = {},
    ent = [];
  TK.lines.forEach(x => {
    if (+x.a && L[x.p]) by[x.p] = (by[x.p] || 0) + +x.a;
  });
  Object.keys(by).forEach(p => {
    const v = L[p],
      a = Math.round(by[p] * 100) / 100;
    if (sc === 'c') {
      const cur = cdR(v, key),
        ex = hget('cd', v);
      hlog('cd', v, ex.length || !cur ? [a] : [cur, a], false);
      v[2] = Math.round((cur + a) * 100) / 100;
      v[5] = key;
    } else if (/^divers/i.test(v[0])) S.divers.push([TK.store || 'Ticket', a, today]);
    else {
      const cur = +v[2] || 0,
        ex = hget('vars', v);
      hlog('vars', v, ex.length || !cur ? [a] : [cur, a], false);
      v[2] = Math.round((cur + a) * 100) / 100;
    }
    ent.push([v[0], a]);
  });
  if (!ent.length) return toast('Rien à ajouter : tous les montants sont à 0.');
  if (TK.canLearn && TK.learn && TK.store) {
    const top = ent.slice().sort((a, b) => b[1] - a[1])[0][0];
    (S.shops = S.shops || []).unshift([TK.store, top]);
  }
  S.tickets = (S.tickets || [])
    .concat([{ s: TK.store, d: TK.date || today, m: key, dv: today, sc, t: ent }])
    .filter(x => x.m >= addM(key, -2))
    .slice(-40);
  const total = sum(ent, 1);
  TK = null;
  save();
  render();
  toast('Ticket ajouté : ' + f(total), 1);
};

/* Annule un ticket ajouté ce mois-ci : retire ses montants du réel. */
const tkUndo = i => {
  const x = (S.tickets || [])[i];
  if (!x) return;
  if (x.m === ymKey(new Date()))
    x.t.forEach(([n, a]) => {
      if (x.sc === 'c') {
        const v = S.cd.find(z => z[7] === 'v' && z[0] === n),
          key = ymKey(new Date());
        if (v && v[5] === key) {
          const cur = cdR(v, key);
          hlog('cd', v, [-a], false);
          v[2] = Math.round((cur - a) * 100) / 100;
        }
      } else if (/^divers/i.test(n)) {
        const j = (S.divers || []).findIndex(
          d => d[0] === (x.s || 'Ticket') && Math.abs(d[1] - a) < 0.005 && d[2] === x.dv
        );
        if (j >= 0) S.divers.splice(j, 1);
      } else {
        const v = S.vars.find(z => z[0] === n);
        if (v) {
          const cur = +v[2] || 0;
          hlog('vars', v, [-a], false);
          v[2] = Math.round((cur - a) * 100) / 100;
        }
      }
    });
  S.tickets.splice(i, 1);
  save();
  render();
  toast('Ticket annulé.', 1);
};

/* Paramètres : liste des enseignes connues (nom → poste). */
const shopsHTML = () => {
  const opts = sel =>
    S.vars.map(v => `<option value="${esc(v[0])}"${v[0] === sel ? ' selected' : ''}>${esc(v[0])}</option>`).join('') +
    (S.vars.some(v => v[0] === sel) ? '' : `<option value="${esc(sel)}" selected>${esc(sel)} (supprimé)</option>`);
  return (
    '<p class="note">Si le nom du magasin sur le ticket contient l’un de ces mots, tout le ticket est classé dans le poste choisi, avant le jugement de Claude. Les tickets d’une enseigne inconnue peuvent s’y ajouter automatiquement.</p>' +
    (S.shops || [])
      .map(
        (x, i) =>
          `<div class="shl"><input data-shp="${i}.0" value="${esc(x[0])}" placeholder="Enseigne" aria-label="Enseigne"><select data-shp="${i}.1" aria-label="Poste">${opts(x[1])}</select><button data-shdel="${i}" aria-label="Supprimer cette enseigne">×</button></div>`
      )
      .join('') +
    '<button class="add" data-shadd>+ Ajouter une enseigne</button>'
  );
};

/* Rafraîchit la page Paramètres après un changement de la liste d'enseignes. */
const shopsRefresh = () => {
  if (tab === 'set' && cfg) $('#view').innerHTML = setHTML();
};

document.addEventListener('change', async e => {
  const t = e.target,
    d = t.dataset || {};
  if (t.id === 'tk1' || t.id === 'tk2') {
    const fl = t.files && t.files[0];
    if (!fl) return;
    t.value = '';
    const sc = d.sc === 'c' ? 'c' : 'p',
      L = tkT(sc);
    if (!L.length) {
      TK = { err: 'Ajoute d’abord un poste dans les budgets variables.', scope: sc };
      return render();
    }
    TK = { busy: 1, scope: sc };
    render();
    let img;
    try {
      img = await shrink(fl);
    } catch (x) {
      TK = { err: 'Image illisible : utilise une photo JPEG, PNG ou WebP.', scope: sc };
      return render();
    }
    const r = await api('POST', 'api/receipt', { image: img, names: L.map(v => v[0]) });
    if (!r.ok) {
      TK = { err: r.j.error || 'Lecture impossible pour le moment. Réessaie.', scope: sc };
      return render();
    }
    const j = r.j,
      kp = shopPoste(j.store, sc),
      P = kp >= 0 ? kp : Math.min(L.length - 1, Math.max(0, j.poste | 0));
    let lines = (j.lines || []).map(x => ({ l: x.l, a: x.a, p: P }));
    if (!lines.length && j.total) lines = [{ l: 'Ticket', a: j.total, p: P }];
    if (!lines.length) {
      TK = { err: 'Aucune ligne détectée. Essaie une photo plus nette.', scope: sc };
      return render();
    }
    TK = {
      scope: sc,
      store: j.store,
      kind: kp >= 0 ? 'enseigne connue' : j.kind,
      date: j.date || ymd(new Date()),
      total: j.total,
      lines,
      canLearn: sc === 'p' && kp < 0 && !!j.store,
      learn: true
    };
    return render();
  }
  if (d.learn !== undefined) {
    if (TK) TK.learn = t.checked;
    return;
  }
  if (d.tkall !== undefined && TK && TK.lines) {
    if (t.value !== '') TK.lines.forEach(x => (x.p = parseInt(t.value, 10)));
    return render();
  }
  if (d.tk && TK && TK.lines) {
    const [i, k] = d.tk.split('.'),
      x = TK.lines[+i];
    if (!x) return;
    if (k === 'a') x.a = parseFloat(String(t.value).replace(',', '.')) || 0;
    else if (k === 'p') x.p = parseInt(t.value, 10) || 0;
    else x.l = t.value;
    return render();
  }
  if (d.shp !== undefined) {
    const [i, k] = d.shp.split('.'),
      x = (S.shops || [])[+i];
    if (!x) return;
    x[+k] = t.value;
    save();
  }
});

document.addEventListener('click', e => {
  const d = (e.target && e.target.dataset) || {};
  if (d.tkdel !== undefined && TK && TK.lines) {
    TK.lines.splice(+d.tkdel, 1);
    if (!TK.lines.length) TK = null;
    render();
  } else if (d.tkno !== undefined) {
    TK = null;
    render();
  } else if (d.tkok !== undefined && TK && TK.lines) tkApply();
  else if (d.tkundo !== undefined) tkUndo(+d.tkundo);
  else if (d.shadd !== undefined) {
    (S.shops = S.shops || []).unshift(['', (S.vars[0] && S.vars[0][0]) || '']);
    save();
    shopsRefresh();
  } else if (d.shdel !== undefined) {
    (S.shops || []).splice(+d.shdel, 1);
    save();
    shopsRefresh();
  }
});
