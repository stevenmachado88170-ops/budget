/* Page Paramètres (profil, apparence, sécurité, données, administration) et actions des boutons. */

/* Réglages reçus du serveur pour la page Paramètres. */
let cfg = null;

/* Petit message temporaire en bas de l'écran (ok = vert, sinon rouge). */
const toast = (t, ok) => {
  const e = $('#toast');
  e.textContent = t;
  e.className = ok ? 'ok' : 'bad';
  e.style.display = 'block';
  clearTimeout(toast.t);
  toast.t = setTimeout(() => {
    e.style.display = 'none';
  }, 3500);
};

/* Valeur d'un champ à partir de son id. */
const val = id => {
  const e = document.getElementById(id);
  return e ? e.value : '';
};

/* Appel au serveur : renvoie { ok, j } avec la réponse JSON. */
const api = async (m, u, b) => {
  const r = await fetch(u, {
    method: m,
    headers: { 'Content-Type': 'application/json' },
    body: b ? JSON.stringify(b) : undefined
  });
  if (r.status === 401) {
    location.href = 'login.html';
    return { ok: false, j: {} };
  }
  return { ok: r.ok, j: await r.json().catch(() => ({})) };
};

/* Recadre et réduit une photo à 160 px pour le profil. */
const resize = file =>
  new Promise((ok, ko) => {
    const im = new Image(),
      u = URL.createObjectURL(file);
    im.onload = () => {
      const s = Math.min(im.width, im.height),
        c = document.createElement('canvas');
      c.width = c.height = 160;
      c.getContext('2d').drawImage(
        im,
        (im.width - s) / 2,
        (im.height - s) / 2,
        s,
        s,
        0,
        0,
        160,
        160
      );
      URL.revokeObjectURL(u);
      ok(c.toDataURL('image/jpeg', 0.82));
    };
    im.onerror = () => ko();
    im.src = u;
  });

/* Enregistre le profil puis recharge la page Paramètres. */
async function profile(b) {
  const r = await api('PUT', 'api/profile', b);
  if (!r.ok) {
    toast(r.j.error || 'Échec.');
    return false;
  }
  if (b.name) me.name = b.name.trim();
  if ('avatar' in b) me.avatar = b.avatar;
  hdr();
  const y = window.scrollY;
  await openSettings();
  window.scrollTo(0, y);
  toast('Enregistré.', 1);
  return true;
}

/* Onglet affiché dans les Paramètres. */
let setTab = 'profil';

/* HTML de la page Paramètres : onglets Profil, Apparence, Budget (+ Utilisateurs et Serveur pour l'admin). */
const setHTML = () => {
  const u = cfg.me,
    adm = u.admin,
    m = cfg.smtp;
  const box = (t, b) => `<div class="box"><h2>${t}</h2>${b}</div>`;
  const inp = (id, l, v, t, ex) => {
    const i = `<input id="${id}" type="${t || 'text'}" value="${esc(v == null ? '' : v)}" ${ex || ''}>`;
    return `<label>${l}${t === 'password' ? `<span class="pw">${i}<button type="button" class="eye" data-eye aria-label="Afficher le mot de passe" title="Afficher le mot de passe">${EYE_ON}</button></span>` : i}</label>`;
  };
  const mini = 'style="padding:6px 10px;font-size:13px"';
  const P = { profil: '', look: '', budget: '', users: '', server: '' };
  P.profil = box(
    'Profil',
    `<div class="u" style="margin-bottom:10px">${av(u, 56)}<button class="btn g" data-a="photo">Choisir une photo</button>${u.avatar ? '<button class="btn g" data-a="nophoto">Retirer</button>' : ''}<input type="file" id="pf" accept="image/*" hidden></div>
    <div class="fg">${inp('pn', 'Nom affiché', u.name)}${inp('pe', 'E-mail (récupération du mot de passe)', u.email, 'email', 'autocomplete="email"')}</div>
    <div class="fg">${inp('ppw', 'Mot de passe actuel (seulement pour changer l’e-mail)', '', 'password', 'autocomplete="current-password"')}</div>
    <button class="btn" data-a="saveprof">Enregistrer le profil</button>`
  );
  P.look = box(
    'Apparence',
    `<p class="note">Thème</p><div class="tabs" style="margin-bottom:12px">${[
      ['auto', 'Auto'],
      ['light', 'Clair'],
      ['dark', 'Sombre']
    ]
      .map(
        t =>
          `<button data-a="theme" data-v="${t[0]}" class="${(u.theme || 'auto') == t[0] ? 'on' : ''}">${t[1]}</button>`
      )
      .join('')}</div>
    <p class="note">Couleur principale</p><div class="u">${SW.map(c => `<button data-a="accent" data-v="${c}" aria-label="Couleur ${c}" style="width:34px;height:34px;border-radius:50%;border:3px solid ${u.accent === c ? 'var(--tx)' : 'transparent'};background:${c}"></button>`).join('')}<button class="btn g" data-a="accent" data-v="" ${mini}>Par défaut</button></div><p class="note" style="margin-top:14px">Thèmes événementiels</p><div class="tabs" style="margin-bottom:6px">${[
      ['auto', 'Auto'],
      ['off', 'Désactivé']
    ]
      .concat(SEAS.map(x => [x.id, x.e + ' ' + x.n]))
      .map(
        t =>
          `<button data-a="season" data-v="${t[0]}" class="${(u.season || 'auto') == t[0] ? 'on' : ''}">${t[1]}</button>`
      )
      .join(
        ''
      )}</div><p class="note" style="margin:0">« Auto » applique le thème de la fête en cours. Un thème événementiel remplace la couleur choisie ci-dessus.</p><label style="display:flex;gap:8px;align-items:center;margin-top:14px;font-size:14px"><input type="checkbox" id="animchk" ${animOn ? 'checked' : ''} style="width:18px;height:18px;margin:0"> Animations (effets de fête et transitions)</label>`
  );
  P.profil += box(
    'Sécurité',
    `<div class="fg">${inp('cp', 'Mot de passe actuel', '', 'password', 'autocomplete="current-password"')}${inp('np', 'Nouveau mot de passe (8 min.)', '', 'password', 'autocomplete="new-password"')}</div><button class="btn" data-a="savepw">Changer le mot de passe</button>`
  );
  P.budget = box(
    'Données',
    `<p class="note">Sauvegarde ou restaure tes données personnelles. Le compte commun n’est pas touché par l’import.</p><div class="u"><button class="btn g" data-a="export">Exporter</button><button class="btn g" data-a="import">Importer un fichier…</button><input type="file" id="imp" accept="application/json,.json" hidden></div>`
  );
  P.budget = box('Enseignes connues (tickets)', shopsHTML()) + P.budget;
  if (adm) {
    const admBox = box(
      'Administration',
      `<p class="note">Ton mot de passe est demandé pour ajouter ou supprimer un profil, envoyer un lien ou modifier l’e-mail du serveur.</p><div class="fg">${inp('ac', 'Ton mot de passe', '', 'password', 'autocomplete="current-password"')}</div>`
    );
    P.users = admBox + box(
      'Utilisateurs',
      cfg.users
        .map(
          x =>
            `<div class="u"><span>${av(x, 34)}</span><span style="flex:1;min-width:120px"><b>${esc(x.name)}</b>${x.admin ? ' · admin' : ''}<br><small style="color:var(--mu)">${esc(x.id)}${x.email ? ' · ' + esc(x.email) : ' · pas d’e-mail'}</small></span>${x.id === u.id ? '' : `<button class="btn g" data-a="resetlink" data-v="${esc(x.id)}" ${mini}>Lien mot de passe</button><button class="btn d" data-a="deluser" data-v="${esc(x.id)}" ${mini}>Supprimer</button>`}</div>`
        )
        .join('') +
        `<p class="note" style="margin-top:14px">Ajouter un utilisateur</p><div class="fg">${inp('ni', 'Identifiant (minuscules)', '', 'text', 'autocapitalize="none" autocomplete="off"')}${inp('nn', 'Nom affiché', '')}${inp('ne', 'E-mail (facultatif)', '', 'email', 'autocomplete="off"')}${inp('nw', 'Mot de passe (8 min.)', '', 'password', 'autocomplete="new-password"')}</div><button class="btn" data-a="adduser">Ajouter</button>`
    );
    P.server = admBox + box(
      'E-mail (mot de passe oublié)',
      `<p class="note">Sert à envoyer les liens de réinitialisation.${m.fromEnv ? ' Les valeurs affichées viennent pour l’instant du fichier de configuration du serveur.' : ''}</p>
      <div class="fg">${inp('sh', 'Serveur SMTP', m.host)}${inp('sp', 'Port', m.port, 'number', 'inputmode="numeric"')}${inp('su', 'Identifiant SMTP', m.user, 'text', 'autocomplete="off"')}${inp('sw', 'Mot de passe SMTP', '', 'password', 'autocomplete="new-password" placeholder="' + (m.hasPass ? 'enregistré (vide = inchangé)' : '') + '"')}${inp('sf', 'Expéditeur', m.from, 'text', 'placeholder="Budget &lt;budget@exemple.fr&gt;"')}${inp('sb', 'Adresse publique de l’appli', m.base, 'url', 'placeholder="https://budget.exemple.fr"')}</div>
      <label style="display:flex;gap:8px;align-items:center;margin-bottom:12px;font-size:14px;color:var(--mu)"><input id="ss" type="checkbox" ${m.secure ? 'checked' : ''} style="width:auto;margin:0"> TLS direct (port 465). Sinon STARTTLS (port 587).</label>
      <div class="u"><button class="btn" data-a="savesmtp">Enregistrer</button><button class="btn g" data-a="testsmtp">Envoyer un e-mail de test</button></div>`
    );
    const ai = cfg.ai || {},
      oa = ai.provider === 'openai';
    P.server += box(
      'Lecture des tickets',
      `<p class="note">Sert au scan de tickets de caisse. L’image n’est envoyée au service choisi qu’au moment où quelqu’un scanne un ticket ; elle n’est pas conservée sur ce serveur.${ai.fromEnv ? ' La clé actuelle vient du fichier de configuration du serveur.' : ''}</p>
      <div class="fg"><label>Fournisseur<select id="ap"><option value="anthropic"${oa ? '' : ' selected'}>Anthropic (Claude)</option><option value="openai"${oa ? ' selected' : ''}>Compatible OpenAI (Gemini, OpenAI, OpenRouter, Ollama…)</option></select></label>
      ${inp('au', 'Adresse de l’API (compatible OpenAI uniquement)', ai.url, 'text', 'autocomplete="off" placeholder="https://generativelanguage.googleapis.com/v1beta/openai"')}
      ${inp('ak', 'Clé API', '', 'password', 'autocomplete="new-password" placeholder="' + (ai.hasKey ? 'enregistrée (vide = inchangée)' : oa ? 'facultative (inutile pour Ollama)' : 'sk-ant-…') + '"')}
      ${inp('am', oa ? 'Modèle (obligatoire)' : 'Modèle (facultatif)', ai.model, 'text', 'autocomplete="off" placeholder="' + (oa ? 'ex. gemini-3.6-flash, gpt-4o-mini, qwen2.5vl:7b' : esc(ai.defModel || '')) + '"')}</div>
      <p class="note">Mode compatible OpenAI : l’adresse est celle de l’API sans <code>/chat/completions</code> (Gemini : …/v1beta/openai · OpenAI : https://api.openai.com/v1 · OpenRouter : https://openrouter.ai/api/v1 · Ollama : http://adresse:11434/v1). Il faut un modèle qui sait lire les images ; vérifie les noms actuels chez le fournisseur.</p>
      <div class="u"><button class="btn" data-a="saveai">Enregistrer</button>${ai.hasKey && !ai.fromEnv ? '<button class="btn g" data-a="clearai">Retirer la clé</button>' : ''}</div>`
    );
  }
  const ST = [['profil', 'Profil'], ['look', 'Apparence'], ['budget', 'Budget']].concat(adm ? [['users', 'Utilisateurs'], ['server', 'Serveur']] : []);
  if (!ST.some(t => t[0] === setTab)) setTab = 'profil';
  return (
    `<div class="tabs">${ST.map(t => `<button data-a="stab" data-v="${t[0]}" class="${t[0] === setTab ? 'on' : ''}">${t[1]}</button>`).join('')}</div>` +
    P[setTab]
  );
};

/* Ouvre la page Paramètres et charge les réglages depuis le serveur. */
async function openSettings() {
  tab = 'set';
  render();
  try {
    const r = await fetch('api/settings');
    if (r.status === 401) {
      location.href = 'login.html';
      return;
    }
    cfg = await r.json();
  } catch (e) {
    $('#view').innerHTML = '<p class="note">Impossible de charger les paramètres.</p>';
    return;
  }
  $('#view').innerHTML = setHTML();
}

/* Actions des boutons marqués data-a (paramètres, ajout rapide, administration…). */
async function act(a, v) {
  if (a === 'stab') {
    setTab = v;
    $('#view').innerHTML = setHTML();
    window.scrollTo(0, 0);
    return;
  }
  if (a === 'photo') return $('#pf').click();
  if (a === 'nophoto') return profile({ avatar: '' });
  if (a === 'saveprof') return profile({ name: val('pn'), email: val('pe'), password: val('ppw') });
  if (a === 'theme') {
    prefs.theme = v;
    applyPrefs();
    return profile({ theme: v });
  }
  if (a === 'season') {
    prefs.season = v;
    applyPrefs();
    return profile({ season: v });
  }
  if (a === 'accent') {
    prefs.accent = v;
    applyPrefs();
    return profile({ accent: v });
  }
  if (a === 'savepw') {
    const r = await api('POST', 'api/password', { current: val('cp'), password: val('np') });
    if (r.ok) {
      toast('Mot de passe modifié.', 1);
      openSettings();
    } else toast(r.j.error || 'Échec.');
    return;
  }
  if (a === 'qadd') {
    const q = v.split('.'),
      el = document.getElementById('qa-' + q[0] + '-' + q[1]),
      n = parseFloat(String((el && el.value) || '').replace(',', '.'));
    if (!n) return toast('Saisis un montant à ajouter.');
    const x = S[q[0]][+q[1]],
      cur = q[0] === 'cd' ? cdR(x, ymKey(new Date())) : +x[2] || 0,
      t = Math.round((cur + n) * 100) / 100;
    {
      const ex = hget(q[0], x);
      hlog(q[0], x, ex.length || !cur ? [n] : [cur, n], false);
    }
    x[2] = t;
    if (q[0] === 'cd') x[5] = ymKey(new Date());
    save();
    render();
    toast('+ ' + f(n) + ' → total ' + f(t), 1);
    return;
  }
  if (a === 'export') return $('#exp').click();
  if (a === 'import') return $('#imp').click();
  const ac = val('ac'),
    done = (r, t) => {
      if (r.ok) {
        toast(t, 1);
        openSettings();
      } else toast(r.j.error || 'Échec.');
    };
  if (a === 'adduser')
    return done(
      await api('POST', 'api/admin/user', {
        id: val('ni'),
        name: val('nn'),
        email: val('ne'),
        password: val('nw'),
        confirm: ac
      }),
      'Utilisateur ajouté.'
    );
  if (a === 'deluser') {
    if (
      !confirm('Supprimer ce profil et ses données personnelles ? Le compte commun est conservé.')
    )
      return;
    return done(await api('POST', 'api/admin/delete', { id: v, confirm: ac }), 'Profil supprimé.');
  }
  if (a === 'resetlink') {
    const r = await api('POST', 'api/admin/resetlink', { id: v, confirm: ac });
    if (!r.ok) return toast(r.j.error || 'Échec.');
    const M = {
      sent: 'Lien envoyé par e-mail.',
      'no-email': 'Ce profil n’a pas d’adresse e-mail.',
      'no-base': 'Renseigne d’abord l’adresse publique de l’appli.',
      limited: 'Déjà 3 demandes cette heure pour ce profil.',
      logged: 'SMTP non configuré : lien écrit dans le journal du serveur.'
    };
    return toast(M[r.j.status] || 'Échec : ' + r.j.status, r.j.status === 'sent');
  }
  if (a === 'savesmtp')
    return done(
      await api('POST', 'api/admin/smtp', {
        host: val('sh'),
        port: val('sp'),
        user: val('su'),
        pass: val('sw'),
        from: val('sf'),
        base: val('sb'),
        secure: $('#ss').checked,
        confirm: ac
      }),
      'Réglages e-mail enregistrés.'
    );
  if (a === 'saveai')
    return done(
      await api('POST', 'api/admin/ai', { provider: val('ap'), url: val('au'), key: val('ak'), model: val('am'), confirm: ac }),
      'Réglages de lecture des tickets enregistrés.'
    );
  if (a === 'clearai')
    return done(await api('POST', 'api/admin/ai', { clear: true, confirm: ac }), 'Clé retirée.');
  if (a === 'testsmtp') {
    toast('Envoi en cours…', 1);
    const r = await api('POST', 'api/admin/smtp/test', {});
    toast(
      r.j.ok ? 'E-mail de test envoyé à ton adresse.' : 'Échec : ' + (r.j.error || 'inconnu'),
      r.j.ok
    );
  }
}

/* Icônes « œil » pour afficher ou masquer un mot de passe. */
const EYE_ON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  EYE_OFF =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
