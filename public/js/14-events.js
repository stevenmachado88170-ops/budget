/* Tous les écouteurs d'événements : clics, saisies, glisser-déposer, clavier. */

/* Bouton « i » : ouvre ou ferme la bulle du détail d'un total. */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-tip]');
  if (!b) return;
  const id = b.dataset.tip;
  tipOpen = tipOpen === id ? null : id;
  render();
});

/* Saisie dans un champ : calcule (+100, 64+100), enregistre l'historique puis sauvegarde. */
document.addEventListener('change', e => {
  const t = e.target;
  if (!t.dataset.p) return;
  let val,
    prevV = 0;
  if (t.dataset.calc !== undefined) {
    const pv = /^cd\.(\d+)\.2$/.exec(t.dataset.p);
    prevV = pv ? cdR(S.cd[+pv[1]], ymKey(new Date())) : +getP(t.dataset.p) || 0;
    const r = calc(t.value, prevV);
    if (r === null) {
      toast('Calcul impossible : ' + t.value);
      render();
      return;
    }
    val = r;
  } else val = t.dataset.n !== undefined ? parseFloat(t.value) || 0 : t.value;
  setP(t.dataset.p, val);
  if (/^cd\.\d+\.2$/.test(t.dataset.p)) S.cd[+t.dataset.p.split('.')[1]][5] = ymKey(new Date());
  {
    const mr = /^(cd|vars)\.(\d+)\.2$/.exec(t.dataset.p);
    if (mr && t.dataset.calc !== undefined) logCell(mr[1], S[mr[1]][+mr[2]], t.value, prevV, val);
  }
  const m = /^(fixes|cd)\.(\d+)\.[45]\.(t|n)$/.exec(t.dataset.p);
  if (m) {
    const x = S[m[1]][+m[2]],
      v = x[m[1] === 'cd' ? 4 : 5];
    if (v && +v.t > 0 && +v.n > 0) x[1] = Math.round((v.t / v.n) * 100) / 100;
  }
  save();
  render();
});

/* Navigation : onglets, menu latéral, boutons « Ajouter » et « Supprimer ». */
document.addEventListener('click', e => {
  const t = (e.target.closest && e.target.closest('[data-tab],[data-nav]')) || e.target;
  if (t.dataset.nav === 'set') {
    $('#gear').click();
  } else if (t.dataset.nav === 'out') {
    $('#out').click();
  } else if (t.dataset.tab) {
    tab = t.dataset.tab;
    render();
  } else if (t.dataset.add && MODAL.includes(t.dataset.add)) {
    openModal(t.dataset.add);
  } else if (t.dataset.add) {
    const k = t.dataset.add;
    S[k].push(
      k == 'vars'
        ? ['', 0, 0]
        : k == 'credits'
          ? { n: '', cap: 0, rate: 0, dur: 0, start: '', ins: 0, pay: 0, ex: 0 }
          : k == 'goals'
            ? { n: '', target: 0, saved: 0, month: 0 }
            : k == 'divers'
              ? ['', 0, ymd(new Date())]
              : k == 'cd'
                ? ['', 0, 0]
                : ['', 0]
    );
    save();
    render();
  } else if (t.dataset.del) {
    showEnd.clear();
    const [k, i] = t.dataset.del.split('.');
    S[k].splice(+i, 1);
    save();
    render();
  }
});

/* Import d'un relevé CSV : remplit la colonne Réel des budgets variables. */
document.addEventListener('change', e => {
  if (e.target.id !== 'csv') return;
  const fl = e.target.files[0];
  if (!fl) return;
  fl.text().then(txt => {
    const d = new Date(),
      mm = String(d.getMonth() + 1).padStart(2, '0'),
      ym = d.getFullYear() + '-' + mm,
      ym2 = mm + '/' + d.getFullYear();
    const g = { courses: 0, restos: 0, autres: 0 };
    let n = 0;
    txt.split(/\r?\n/).forEach(l => {
      const c = l.split(';'),
        dt = (c[0] || '').replace(/"/g, '');
      if (!(dt.startsWith(ym) || dt.endsWith(ym2))) return;
      const am = c.map(x => x.replace(/["\s]/g, '')).find(x => /^-?\d+,\d{1,2}$/.test(x));
      if (!am) return;
      const v = parseFloat(am.replace(',', '.'));
      if (v >= 0) return;
      const L = l.toUpperCase();
      if (/VIR |VIREMENT|PRLV/.test(L)) return;
      const a = -v;
      if (/CARREFOUR|CRF|LIDL|ALDI|INTERMARCHE|LECLERC|AUCHAN/.test(L)) g.courses += a;
      else if (/TOTAL|AVIA|ARAL|ESSO|APRR|EASYPARK/.test(L)) return;
      else if (/DONALD|BUFFALO|UBER|RESTAURANT|BURGER/.test(L)) g.restos += a;
      else g.autres += a;
      n++;
    });
    const set = (re, v) => {
      const x = S.vars.find(z => re.test(z[0]));
      if (x) {
        x[2] = Math.round(v * 100) / 100;
        x[3] = null;
      }
    };
    set(/course/i, g.courses);
    set(/resto|fast/i, g.restos);
    set(/shop|loisir/i, g.autres);
    save();
    render();
    alert(n + ' dépenses lues pour ce mois. Vérifie les montants.');
  });
});

/* Glisser-déposer des lignes par leur poignée ⠿ : ligne en cours de déplacement. */
let dg = null;

/* Glisser-déposer, début : on attrape une ligne par sa poignée. */
document.addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-g]');
  if (!g) return;
  const r = g.closest('.r');
  dg = { r, from: r.dataset.row, to: null };
  r.classList.add('drag');
  e.preventDefault();
  try {
    g.setPointerCapture(e.pointerId);
  } catch (x) {
    /* stockage indisponible : on ignore */
  }
});

/* Glisser-déposer : surbrillance de la ligne visée. */
document.addEventListener('pointermove', e => {
  if (!dg) return;
  document.querySelectorAll('.r.over').forEach(x => x.classList.remove('over'));
  const t = document.elementFromPoint(e.clientX, e.clientY),
    r = t && t.closest('.r[data-row]');
  dg.to = null;
  if (r && r.dataset.row.split('.')[0] === dg.from.split('.')[0]) {
    r.classList.add('over');
    dg.to = r.dataset.row;
  }
});

/* Glisser-déposer, fin : la ligne prend sa nouvelle place. */
document.addEventListener('pointerup', () => {
  if (!dg) return;
  const d = dg;
  dg = null;
  if (d.to && d.to !== d.from) {
    showEnd.clear();
    const [k, a] = d.from.split('.'),
      b = +d.to.split('.')[1];
    const [x] = S[k].splice(+a, 1);
    S[k].splice(b, 0, x);
    save();
  }
  render();
});

/* Glisser-déposer annulé. */
document.addEventListener('pointercancel', () => {
  dg = null;
  render();
});

/* Boutons d'action (data-a) : paramètres, ajout rapide, administration… */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-a]');
  if (b) act(b.dataset.a, b.dataset.v);
});

/* Choix d'une photo de profil et import d'un fichier de sauvegarde. */
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'pf' && t.files[0]) {
    try {
      await profile({ avatar: await resize(t.files[0]) });
    } catch (x) {
      toast('Image illisible.');
    }
  }
  if (t.id === 'imp' && t.files[0]) {
    try {
      const j = JSON.parse(await t.files[0].text());
      if (!Array.isArray(j.fixes) || !Array.isArray(j.vars)) throw 0;
      if (!confirm('Remplacer tes données actuelles par ce fichier ?')) return;
      const ca = S.ca,
        cd = S.cd;
      S = j;
      S.ca = ca;
      S.cd = cd;
      mig();
      save();
      toast('Données importées.', 1);
    } catch (x) {
      toast('Fichier non reconnu.');
    }
    t.value = '';
  }
});

/* Cases à cocher : date de fin, paiement en plusieurs fois, « passé / reçu », dépense diverse payée, animations. */
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.endchk) {
    const key = t.dataset.endchk,
      [k, i] = key.split('.');
    if (t.checked) showEnd.add(key);
    else {
      S[k][+i][2] = '';
      showEnd.delete(key);
      save();
    }
    render();
  }
  if (t.dataset && t.dataset.dvpaid) {
    const [k, i] = t.dataset.dvpaid.split('.');
    S[k][+i][3] = !!t.checked;
    save();
    render();
  }
  if (t.dataset && t.dataset.paid) {
    const [k, i] = t.dataset.paid.split('.'),
      x = S[k][+i];
    x[k === 'cd' ? 3 : 4] = t.checked ? ymKey(new Date()) : '';
    save();
    render();
  }
  if (t.dataset && t.dataset.instchk) {
    const [k, i] = t.dataset.instchk.split('.'),
      x = S[k][+i],
      ix = k === 'cd' ? 4 : 5;
    if (t.checked) {
      x[ix] = { t: +x[1] || 0, n: 2, s: ymKey(new Date()) };
      x[1] = Math.round((x[ix].t / 2) * 100) / 100;
    } else {
      if (x[ix] && x[ix].t) x[1] = x[ix].t;
      x[ix] = null;
    }
    save();
    render();
  }
  if (t.id === 'animchk') {
    animOn = t.checked;
    try {
      localStorage.setItem('budget-anim', animOn ? '1' : '0');
    } catch (x) {
      /* stockage indisponible : on ignore */
    }
    document.documentElement.classList.toggle('noanim', !animOn);
    applyPrefs();
  }
  if (t.id === 'nfc') {
    const w = document.getElementById('nfew');
    if (w) w.style.display = t.checked ? '' : 'none';
  }
});

/* Fenêtre d'ajout : clic sur Ajouter, Annuler ou en dehors de la fenêtre. */
document.addEventListener('click', e => {
  const id = e.target.id;
  if (id === 'modal' || id === 'mno') closeModal();
  else if (id === 'mok') submitModal();
});

/* Fenêtre d'ajout : Entrée valide, Échap ferme. */
document.addEventListener('keydown', e => {
  if (!modalK) return;
  if (e.key === 'Escape') closeModal();
  else if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox') {
    e.preventDefault();
    submitModal();
  }
});

/* Fenêtre d'ajout : affiche ou masque les champs optionnels. */
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'm-m') {
    const w = document.getElementById('m-mw');
    if (w) w.style.display = t.checked ? '' : 'none';
  }
  if (t.id === 'm-e') {
    const w = document.getElementById('m-ew');
    if (w) w.style.display = t.checked ? '' : 'none';
  }
});

/* Œil du mot de passe : le clic ne fait pas perdre le focus au champ. */
document.addEventListener('mousedown', e => {
  if (e.target.closest && e.target.closest('[data-eye]')) e.preventDefault();
});

/* Œil du mot de passe : afficher / masquer. */
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-eye]');
  if (!b) return;
  const i = b.parentNode.querySelector('input'),
    show = i.type === 'password';
  i.type = show ? 'text' : 'password';
  b.innerHTML = show ? EYE_OFF : EYE_ON;
  const l = show ? 'Masquer le mot de passe' : 'Afficher le mot de passe';
  b.setAttribute('aria-label', l);
  b.setAttribute('title', l);
  i.focus();
});

/* Entrée dans « Ajouter au réel » valide l'ajout. */
document.addEventListener('keydown', e => {
  const id = (e.target && e.target.id) || '';
  if (e.key === 'Enter' && id.indexOf('qa-') === 0) {
    const q = id.split('-');
    act('qadd', q[1] + '.' + q[2]);
  }
});

/* Menu latéral réduit ? (choix mémorisé sur l'appareil) */
let sideC = false;

/* Menu latéral réduit ou développé (choix mémorisé sur l'appareil). */
try {
  sideC = localStorage.getItem('budget-sc') === '1';
} catch (e) {
  /* stockage indisponible : on ignore */
}

$('#app').classList.toggle('sc', sideC);

/* Bouton qui réduit ou agrandit le menu latéral. */
$('#collapse').onclick = () => {
  sideC = !sideC;
  $('#app').classList.toggle('sc', sideC);
  try {
    localStorage.setItem('budget-sc', sideC ? '1' : '0');
  } catch (e) {
    /* stockage indisponible : on ignore */
  }
};

/* Clic sur le profil : ouvre les paramètres. */
$('#ws').onclick = () => $('#gear').click();

/* Icône Paramètres. */
$('#gear').onclick = e => {
  e.preventDefault();
  openSettings();
};

/* Déconnexion. */
$('#out').onclick = e => {
  e.preventDefault();
  fetch('api/logout', { method: 'POST' }).finally(() => {
    location.href = 'login.html';
  });
};

/* Exporter une sauvegarde : télécharge un fichier JSON. */
$('#exp').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' })
  );
  a.download = 'budget-sauvegarde.json';
  a.click();
};

/* Réinitialiser les données du profil (le compte commun est conservé). */
$('#rst').onclick = () => {
  if (confirm('Remettre tes données par défaut ? (le compte commun est conservé)')) {
    const ca = S.ca,
      cd = S.cd;
    S = me && me.owner ? DEF() : BLANK(S);
    S.ca = ca;
    S.cd = cd;
    save();
    render();
  }
};
