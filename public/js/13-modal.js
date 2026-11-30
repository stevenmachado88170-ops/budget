/* Fenêtre « Ajouter » (dépense, charge fixe, revenu, apport, budget…). */

/* Types de lignes qui s'ajoutent par la fenêtre « Ajouter ». */
const MODAL = ['cd', 'cdv', 'fixes', 'revenus', 'divers', 'vars', 'ca'];

/* Titre de la fenêtre pour chaque type. */
const MT = {
  cd: 'Nouvelle dépense commune',
  cdv: 'Nouveau budget variable commun',
  fixes: 'Nouvelle charge fixe',
  revenus: 'Nouveau revenu',
  divers: 'Nouvelle dépense diverse',
  vars: 'Nouveau poste de budget',
  ca: 'Nouvel apport'
};

/* Exemple de libellé pour chaque type. */
const MPH = {
  cd: 'Ex. Courses communes',
  cdv: 'Ex. Courses communes',
  fixes: 'Ex. Assurance habitation',
  revenus: 'Ex. Allocation CAF',
  divers: 'Ex. Cadeau',
  vars: 'Ex. Loisirs',
  ca: 'Ex. Marie'
};

/* Type de ligne en cours d'ajout (null = fenêtre fermée). */
let modalK = null;

/* Valeur d'un champ de la fenêtre (mc : état d'une case). */
const mv = id => {
    const e = document.getElementById(id);
    return e ? e.value : '';
  },
  mc = id => {
    const e = document.getElementById(id);
    return !!(e && e.checked);
  };

/* Ouvre la fenêtre d'ajout avec les champs du type k. */
function openModal(k) {
  modalK = k;
  const fl = (id, l, t, ex) =>
      `<label>${l}<input id="${id}" type="${t || 'text'}" ${ex || ''}></label>`,
    am = (id, l) => fl(id, l, 'text', 'inputmode="decimal" placeholder="0" autocomplete="off"'),
    ck = (id, l) => `<label class="mck"><input type="checkbox" id="${id}"> ${l}</label>`,
    day = fl(
      'm-d',
      'Jour du mois',
      'number',
      'min="1" max="31" inputmode="numeric" placeholder="1 à 31"'
    );
  const multi =
    ck('m-m', 'Paiement en plusieurs fois') +
    `<div id="m-mw" style="display:none"><div class="fg">${am('m-mt', 'Total (€)')}${fl('m-mn', 'En … fois', 'number', 'min="2" max="60" value="3" inputmode="numeric"')}${fl('m-ms', 'Dès le mois', 'month', 'value="' + ymKey(new Date()) + '"')}</div><p class="note">Le montant par échéance se calcule : total ÷ nombre de fois.</p></div>`;
  const endd =
    ck('m-e', 'Date de fin') +
    `<div id="m-ew" style="display:none"><div class="fg">${fl('m-ef', 'Mois de fin', 'month')}</div></div>`;
  const name = `<div class="fg">${fl('m-l', 'Libellé', 'text', 'autocomplete="off" placeholder="' + MPH[k] + '"')}</div>`;
  const B = {
    cdv:
      name +
      `<div class="fg">${am('m-a', 'Prévu (plafond du mois, €)')}${am('m-r', 'Réel déjà dépensé (€)')}</div>`,
    cd:
      name +
      `<div class="fg">${am('m-a', 'Prévu (€)')}${am('m-r', 'Réel déjà dépensé (€)')}</div>` +
      ck('m-p', 'Déjà passé ce mois') +
      multi,
    fixes:
      name +
      `<div class="fg">${am('m-a', 'Montant (€)')}${day}</div>` +
      ck('m-p', 'Déjà passé ce mois') +
      multi +
      endd,
    revenus:
      name +
      `<div class="fg">${am('m-a', 'Montant (€)')}${day}</div>` +
      ck('m-p', 'Déjà reçu ce mois') +
      endd,
    divers:
      name +
      `<div class="fg">${am('m-a', 'Montant (€)')}${fl('m-dt', 'Date', 'date', 'value="' + ymd(new Date()) + '"')}</div>` +
      `<label class="mck"><input type="checkbox" id="m-pd" checked> Déjà payé (compte dans le réel)</label>`,
    vars: name + `<div class="fg">${am('m-a', 'Prévu (€)')}${am('m-r', 'Réel (€)')}</div>`,
    ca: name + `<div class="fg">${am('m-a', 'Montant (€)')}</div>`
  };
  $('#mtitle').textContent = MT[k];
  $('#mbody').innerHTML = B[k];
  $('#modal').classList.add('open');
  setTimeout(() => {
    const e = document.getElementById('m-l');
    if (e) e.focus();
  }, 30);
}

/* Ferme la fenêtre d'ajout. */
function closeModal() {
  $('#modal').classList.remove('open');
  modalK = null;
}

/* Valide la fenêtre : contrôle les champs, crée la ligne, enregistre. */
function submitModal() {
  const k = modalK;
  if (!k) return;
  const key = ymKey(new Date()),
    nm = mv('m-l').trim(),
    pn = id => {
      const r = calc(mv(id), 0);
      return r === null ? NaN : r;
    },
    a = pn('m-a'),
    r = pn('m-r');
  if (isNaN(a) || isNaN(r)) return toast('Montant invalide.');
  let inst = null,
    amt = a;
  if (mc('m-m')) {
    const t = pn('m-mt'),
      n = parseInt(mv('m-mn'), 10);
    if (!(t > 0) || !(n >= 2)) return toast('Indique le total et le nombre de fois (2 minimum).');
    inst = { t, n, s: mv('m-ms') || key };
    amt = Math.round((t / n) * 100) / 100;
  }
  const d = parseInt(mv('m-d'), 10) || '';
  if (d !== '' && (d < 1 || d > 31)) return toast('Le jour doit être entre 1 et 31.');
  if (!nm && !amt && !r) return toast('Indique au moins un libellé ou un montant.');
  let row;
  if (k === 'fixes' || k === 'revenus') {
    row = [nm, amt, mc('m-e') ? mv('m-ef') : '', d, mc('m-p') ? key : ''];
    if (inst) row[5] = inst;
  } else if (k === 'cdv') {
    row = [nm, amt, r, '', null, key, null, 'v'];
  } else if (k === 'cd') {
    row = [nm, amt, r, mc('m-p') ? key : ''];
    if (inst) row[4] = inst;
    row[5] = key;
  } else if (k === 'divers') {
    row = [nm, amt, mv('m-dt') || ymd(new Date())];
    if (!mc('m-pd')) row[3] = false;
  } else if (k === 'vars') row = [nm, amt, r];
  else row = [nm, amt];
  if ((k === 'cd' || k === 'cdv' || k === 'vars') && r)
    hlog(k === 'cdv' ? 'cd' : k, row, [r], true);
  S[k === 'cdv' ? 'cd' : k].push(row);
  save();
  render();
  closeModal();
  toast('Ajouté.', 1);
}
