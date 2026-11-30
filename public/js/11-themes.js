/* Apparence : thème clair/sombre, couleur, thèmes de fête, animations, en-tête du profil. */

/* ---------- Paramètres ---------- */
let prefs = { theme: 'auto', accent: '', season: 'auto' };

/* Couleurs proposées dans les paramètres. */
const SW = ['#2547d0', '#0e7c5a', '#6d3fc7', '#c2331f', '#b45309', '#be185d', '#475467'];

/* Éclaircit une couleur « #rrggbb » (t = part de blanc), utilisé en mode sombre. */
const mix = (h, t) => {
  const n = parseInt(h.slice(1), 16);
  return (
    '#' +
    [n >> 16, (n >> 8) & 255, n & 255]
      .map(v =>
        Math.round(v + (255 - v) * t)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
};

/* Vrai si l'affichage est sombre (réglage du profil ou de l'appareil). */
const dark = () =>
  prefs.theme === 'dark' ||
  (prefs.theme !== 'light' &&
    !!window.matchMedia &&
    matchMedia('(prefers-color-scheme: dark)').matches);

/* Date de Pâques d'une année. */
const easter = y => {
  const a = y % 19,
    b = Math.floor(y / 100),
    c = y % 100,
    d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4),
    k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7,
    m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31),
    da = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mo - 1, da);
};

/* Thèmes de fête : dates et palettes claire / sombre. */
const SEAS = [
  {
    id: 'halloween',
    n: 'Halloween',
    e: '🎃',
    on: d => (d.getMonth() === 9 && d.getDate() >= 15) || (d.getMonth() === 10 && d.getDate() <= 1),
    l: {
      bg: '#fff3e3',
      card: '#fffdf8',
      tx: '#2a1708',
      mu: '#8a5a2b',
      ac: '#d9480f',
      act: '#ffffff',
      bd: '#f1d3b1',
      in: '#fff8ef'
    },
    d: {
      bg: '#150d22',
      card: '#201432',
      tx: '#f5eeff',
      mu: '#b8a2dc',
      ac: '#ff922b',
      act: '#1b0f2b',
      bd: '#392754',
      in: '#1a1029'
    }
  },
  {
    id: 'noel',
    n: 'Noël',
    e: '🎄',
    on: d => d.getMonth() === 11 && d.getDate() <= 26,
    l: {
      bg: '#f2f8f3',
      card: '#ffffff',
      tx: '#102418',
      mu: '#587a63',
      ac: '#c0302a',
      act: '#ffffff',
      bd: '#d3e4d8',
      in: '#f6fbf7'
    },
    d: {
      bg: '#0d1a13',
      card: '#15271e',
      tx: '#eef8f0',
      mu: '#9cc2a8',
      ac: '#ff7468',
      act: '#2a0b08',
      bd: '#25402f',
      in: '#10201a'
    }
  },
  {
    id: 'nouvelan',
    n: 'Nouvel An',
    e: '🎆',
    on: d => (d.getMonth() === 11 && d.getDate() >= 27) || (d.getMonth() === 0 && d.getDate() <= 3),
    l: {
      bg: '#faf6ea',
      card: '#fffdf6',
      tx: '#1d1a10',
      mu: '#7b6f45',
      ac: '#946b00',
      act: '#ffffff',
      bd: '#eadfb8',
      in: '#fcf9ef'
    },
    d: {
      bg: '#0a0e1f',
      card: '#121a33',
      tx: '#f4f1e6',
      mu: '#a9b0cf',
      ac: '#f5c542',
      act: '#1a1400',
      bd: '#222c52',
      in: '#0e1429'
    }
  },
  {
    id: 'valentin',
    n: 'Saint-Valentin',
    e: '💝',
    on: d => d.getMonth() === 1 && d.getDate() >= 7 && d.getDate() <= 14,
    l: {
      bg: '#fff1f5',
      card: '#fffafb',
      tx: '#2d1018',
      mu: '#9a5a6c',
      ac: '#c2255c',
      act: '#ffffff',
      bd: '#f6d3de',
      in: '#fff6f9'
    },
    d: {
      bg: '#1b0e15',
      card: '#281520',
      tx: '#ffeef4',
      mu: '#d6a3b6',
      ac: '#ff6b9d',
      act: '#2b0a16',
      bd: '#43202f',
      in: '#20111a'
    }
  },
  {
    id: 'paques',
    n: 'Pâques',
    e: '🐣',
    on: d => {
      const E = easter(d.getFullYear()),
        a = new Date(E.getFullYear(), E.getMonth(), E.getDate() - 7),
        b = new Date(E.getFullYear(), E.getMonth(), E.getDate() + 1),
        t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      return t >= a && t <= b;
    },
    l: {
      bg: '#f7fbef',
      card: '#fffffc',
      tx: '#1b2610',
      mu: '#6a7d4d',
      ac: '#4f8a10',
      act: '#ffffff',
      bd: '#dfeac8',
      in: '#fbfdf5'
    },
    d: {
      bg: '#10190b',
      card: '#18240f',
      tx: '#f1f8e6',
      mu: '#a6bd86',
      ac: '#a3d65c',
      act: '#14200a',
      bd: '#2b3d1b',
      in: '#131e0c'
    }
  },
  {
    id: 'fetenat',
    n: '14 juillet',
    e: '🇫🇷',
    on: d => d.getMonth() === 6 && d.getDate() >= 10 && d.getDate() <= 14,
    l: {
      bg: '#f1f4fb',
      card: '#ffffff',
      tx: '#0f1a33',
      mu: '#5b6b94',
      ac: '#1d3fae',
      act: '#ffffff',
      bd: '#d6ddf0',
      in: '#f6f8fd'
    },
    d: {
      bg: '#0b1226',
      card: '#131d3a',
      tx: '#eef2ff',
      mu: '#9fb0e0',
      ac: '#ff5a5f',
      act: '#2a0709',
      bd: '#243257',
      in: '#0e1630'
    }
  }
];

/* Petits éléments animés de chaque fête : emoji et mouvement. */
const FX = {
  halloween: {
    n: 14,
    k: [
      ['🎃', 'fall'],
      ['👻', 'fall'],
      ['🦇', 'fly'],
      ['🦇', 'fly']
    ]
  },
  noel: {
    n: 22,
    k: [
      ['❄️', 'fall'],
      ['❄️', 'fall'],
      ['✨', 'fall']
    ]
  },
  nouvelan: {
    n: 20,
    k: [
      ['🎉', 'fall'],
      ['✨', 'fall'],
      ['🎊', 'fall'],
      ['⭐', 'fall']
    ]
  },
  valentin: {
    n: 14,
    k: [
      ['💗', 'rise'],
      ['💕', 'rise'],
      ['❤️', 'rise']
    ]
  },
  paques: {
    n: 12,
    k: [
      ['🥚', 'fall'],
      ['🐣', 'fall'],
      ['🌷', 'fall']
    ]
  },
  fetenat: {
    n: 14,
    k: [
      ['✨', 'rise'],
      ['🎆', 'rise'],
      ['⭐', 'fall']
    ]
  }
};

/* Animations activées ? (choix mémorisé sur l'appareil) */
let animOn = (() => {
  try {
    const v = localStorage.getItem('budget-anim');
    if (v !== null) return v === '1';
  } catch (e) {
    /* stockage indisponible : on ignore */
  }
  return !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
})();

/* Clé du dernier effet de fête construit (évite de le recréer à chaque rafraîchissement). */
let fxKey = null;

/* Coupe toutes les animations de la page si elles sont désactivées. */
document.documentElement.classList.toggle('noanim', !animOn);

/* Crée les petits éléments qui tombent, montent ou traversent l'écran pendant une fête. */
function buildFx(sn) {
  const c = document.getElementById('fx');
  if (!c) return;
  c.innerHTML = '';
  const cfg = sn && animOn && FX[sn.id];
  if (!cfg) return;
  const R = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < cfg.n; i++) {
    const k = cfg.k[i % cfg.k.length],
      sp = document.createElement('span'),
      d = k[1] === 'fly' ? R(16, 28) : R(9, 18),
      st = sp.style;
    sp.textContent = k[0];
    sp.className = k[1];
    st.setProperty('--d', d.toFixed(1) + 's');
    st.setProperty('--w', (-R(0, d)).toFixed(1) + 's');
    st.setProperty('--s', Math.round(R(14, 26)) + 'px');
    st.setProperty('--x', R(0, 96).toFixed(1) + '%');
    st.setProperty('--t', R(6, 70).toFixed(0) + '%');
    st.setProperty('--dx', Math.round(R(-60, 60)) + 'px');
    st.setProperty('--dy', Math.round(R(-70, 70)) + 'px');
    c.appendChild(sp);
  }
}

/* Thème de fête actif, selon la date ou le réglage du profil. */
const seasonNow = () => {
  const s = prefs.season || 'auto';
  if (s === 'off') return null;
  if (s === 'auto') {
    const d = new Date();
    return SEAS.find(x => x.on(d)) || null;
  }
  return SEAS.find(x => x.id === s) || null;
};

/* Variables CSS remplacées par un thème de fête. */
const SV = ['--bg', '--card', '--tx', '--mu', '--ac', '--act', '--bd', '--in'];

/* Applique thème clair/sombre, couleur, fête et animations. */
function applyPrefs() {
  const r = document.documentElement,
    sn = seasonNow();
  if (prefs.theme === 'auto') r.removeAttribute('data-theme');
  else r.setAttribute('data-theme', prefs.theme);
  SV.forEach(k => r.style.removeProperty(k));
  if (sn) {
    const p = dark() ? sn.d : sn.l;
    SV.forEach(k => r.style.setProperty(k, p[k.slice(2)]));
    r.setAttribute('data-season', sn.id);
  } else {
    r.removeAttribute('data-season');
    if (prefs.accent) r.style.setProperty('--ac', dark() ? mix(prefs.accent, 0.4) : prefs.accent);
  }
  const el = document.getElementById('evt');
  if (el) el.textContent = sn ? sn.e + ' ' + sn.n : '';
  const fk = (sn ? sn.id : '') + '|' + animOn;
  if (fk !== fxKey) {
    fxKey = fk;
    buildFx(sn);
  }
}

if (window.matchMedia)
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyPrefs);

/* Pastille du profil : photo ou initiale (z = taille en pixels). */
const av = (u, z) =>
  u.avatar
    ? `<img src="${u.avatar}" alt="" style="width:${z}px;height:${z}px;border-radius:50%;object-fit:cover;display:block">`
    : `<span style="width:${z}px;height:${z}px;border-radius:50%;background:var(--ac);color:var(--act);display:inline-grid;place-items:center;font-weight:700;font-size:${Math.round(z * 0.45)}px">${esc(((u.name || '?')[0] || '?').toUpperCase())}</span>`;

/* Met à jour le nom, la photo et le mois dans l'en-tête et le menu. */
const hdr = () => {
  $('#who').innerHTML =
    `${av(me, 42)}<span class="wn"><b>${esc(me.name)}</b><small>${me.owner ? 'Administrateur' : 'Membre'}</small></span>`;
  $('#hname').textContent = me.name;
  $('#wsa').innerHTML = me.avatar
    ? `<img src="${me.avatar}" alt="">`
    : esc(((me.name || '?')[0] || '?').toUpperCase());
  $('#wsn').textContent = me.name;
  $('#mois').textContent = new Date().toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric'
  });
};
