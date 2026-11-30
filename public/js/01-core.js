/* Petits utilitaires sans état : sélection DOM, échappement HTML, formats, dates. */

/* Clé de mois « 2026-11 » d'une date. */
const ymKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');

/* Raccourci : premier élément de la page qui correspond au sélecteur CSS. */
const $ = s => document.querySelector(s);

/* Échappe un texte avant de l'insérer dans du HTML. */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/* Formate un nombre en euros (ex. 1 234,50 €). */
const f = n => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

/* Somme de la colonne i (la 2e par défaut) d'une liste de lignes. */
const sum = (a, i = 1) => a.reduce((t, x) => t + (+x[i] || 0), 0);

/* Classe CSS selon le signe : « pos » (vert) ou « neg » (rouge). */
const cl = n => (n >= 0 ? 'pos' : 'neg');

/* Ajoute k mois à une clé « AAAA-MM ». */
const addM = (ym, k) => {
  const q = ym.split('-').map(Number);
  return ymKey(new Date(q[0], q[1] - 1 + k, 1));
};

/* Mois et année en toutes lettres (y = année, m = mois de 0 à 11). */
const dt = (y, m) =>
  new Date(y, m, 1).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

/* Date au format « 2026-11-28 ». */
const ymd = d => ymKey(d) + '-' + String(d.getDate()).padStart(2, '0');

/* Nom complet du mois d'une clé « AAAA-MM » (novembre). */
const MNF = k => {
  const q = k.split('-').map(Number);
  return new Date(q[0], q[1] - 1, 1).toLocaleDateString('fr-FR', { month: 'long' });
};

/* Nom abrégé du mois d'une clé « AAAA-MM » (nov). */
const MNS = k => {
  const q = k.split('-').map(Number);
  return new Date(q[0], q[1] - 1, 1)
    .toLocaleDateString('fr-FR', { month: 'short' })
    .replace('.', '');
};
