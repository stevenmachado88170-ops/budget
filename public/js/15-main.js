/* Démarrage : premier affichage et synchronisation régulière avec le serveur. */

/* Premier affichage (« Chargement… » jusqu'à la réponse du serveur). */
render();

/* Récupère les données au démarrage puis toutes les 5 secondes pour voir les changements de l'autre profil. */
(async () => {
  const pull = async () => {
    try {
      const r = await fetch('api/state');
      if (r.status === 401) {
        location.href = 'login.html';
        return;
      }
      if (!r.ok) throw 0;
      const j = await r.json();
      me = j.me;
      scanOK = !!j.scan;
      prefs = { theme: me.theme || 'auto', accent: me.accent || '', season: me.season || 'auto' };
      applyPrefs();
      hdr();
      if (!j.state) {
        S = me.owner ? DEF() : BLANK(j.shared);
        mig(); // complète les champs récents (dépenses diverses, mois en cours…) avant le premier enregistrement
        ready = true;
        save();
        render();
        return;
      }
      if (!ready || j.rev !== rev) {
        rev = j.rev;
        S = j.state;
        const was = mig(),
          sn = snapUpdate();
        const first = !ready;
        ready = true;
        if (was || sn) save();
        const a = document.activeElement;
        if (first || !(a && a.tagName === 'INPUT')) render();
      }
      st('Synchronisé');
    } catch (e) {
      st('Hors ligne : nouvel essai en cours…');
    }
  };
  await pull();
  setInterval(pull, 5000);
})();
