/* Synchronisation avec le serveur (affichage du statut et enregistrement). */

/* Affiche le statut de synchronisation sous le titre. */
const st = t => {
  const el = document.getElementById('st');
  if (el) el.textContent = t;
};

/* Enregistre les données sur le serveur (après avoir mis à jour la photo du mois). */
const save = () => {
  snapUpdate();
  fetch('api/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(S)
  })
    .then(r => {
      if (r.status === 401) {
        location.href = 'login.html';
        throw 0;
      }
      if (!r.ok) throw 0;
      return r.json();
    })
    .then(j => {
      rev = j.rev;
      st('Synchronisé');
    })
    .catch(() => st('Hors ligne : la dernière modification n’est peut-être pas enregistrée'));
};
