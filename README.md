# Budget (LXC, sans Docker)

Page web + serveur Node sans dépendance. Chaque personne a son profil (identifiant
et mot de passe) :
- ses données personnelles (revenu, fixes, variables, crédits, épargne) sont à elle ;
- l'onglet **Commun** (apports et dépenses du compte commun) est partagé entre les profils.

## 1. Pousser sur GitHub
```
git add . && git commit -m "Budget" && git push
```
(`data/` est ignoré : tes chiffres et mots de passe ne partent jamais sur GitHub.)

## 2. Installer dans un LXC Debian 12
```
apt update && apt install -y git nodejs
useradd --system --home /opt/budget budget
git clone git@github.com:TON_COMPTE/budget.git /opt/budget
chown -R budget: /opt/budget
cp /opt/budget/budget.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now budget
```

## 3. Créer les profils
Le **premier** profil créé récupère les données déjà présentes (ancien format).
Crée donc le tien en premier :
```
runuser -u budget -- env DATA_DIR=/var/lib/budget node /opt/budget/server.js adduser steven Steven steven@exemple.fr
runuser -u budget -- env DATA_DIR=/var/lib/budget node /opt/budget/server.js adduser marie Marie marie@exemple.fr
```
L'adresse e-mail (3e argument) sert à la récupération du mot de passe. Pour l'ajouter ou la changer plus tard :
```
runuser -u budget -- env DATA_DIR=/var/lib/budget node /opt/budget/server.js setemail marie marie@exemple.fr
```
Le mot de passe est demandé deux fois (8 caractères minimum).
Mot de passe oublié : relance la même commande avec `passwd` à la place de `adduser`.

## 4. Caddy (HTTPS)
```
budget.exemple.fr {
    reverse_proxy IP_DU_LXC:3000
}
```
La connexion est gérée par l'appli (cookie de session 90 jours, 8 essais ratés
par 10 minutes maximum). Le HTTPS est important pour protéger les mots de passe :
n'ouvre pas le port 3000 hors de ton réseau.

## 5. Mot de passe oublié (e-mail)
Sur la page de connexion, « Mot de passe oublié ? » envoie un lien par e-mail.
- Lien valable 30 minutes, **à usage unique**, jamais stocké en clair (seule son empreinte l'est).
- Réponse identique que le profil existe ou non (on ne révèle rien), 3 e-mails par heure au maximum par profil.
- Après un changement, toutes les sessions ouvertes sont déconnectées et un e-mail de confirmation est envoyé.

**Le plus simple : depuis l'appli.** Connecté avec le profil administrateur (le premier créé),
ouvre **Paramètres → E-mail** : serveur, port, identifiant, mot de passe, expéditeur et adresse
publique, puis « Envoyer un e-mail de test ». Le mot de passe SMTP est chiffré dans
`/var/lib/budget/settings.json`. Ces réglages priment sur le fichier ci-dessous.

Autre possibilité, par fichier de configuration (adresse SMTP de ton fournisseur, ou un compte dédié) :
```
cp /opt/budget/budget.env.example /etc/budget.env
nano /etc/budget.env          # BASE_URL, SMTP_HOST, SMTP_USER, SMTP_PASS…
chmod 600 /etc/budget.env
systemctl restart budget
```
`BASE_URL` est obligatoire : les liens sont construits avec elle, jamais avec l'adresse reçue dans la requête.
Port 465 = TLS direct, port 587 = STARTTLS (le port 25 sans chiffrement n'est pas géré).
Sans SMTP configuré, le lien est simplement écrit dans le journal (`journalctl -u budget`) pour l'administrateur.

## 6. Paramètres dans l'appli
Lien **Paramètres** en haut de la page :
- **Profil** : photo (recadrée et réduite automatiquement), nom, e-mail (le mot de passe est demandé pour le changer).
- **Apparence** : thème auto / clair / sombre et couleur principale, propres à chaque profil.
- **Sécurité** : changer son mot de passe (les autres sessions sont déconnectées).
- **Données** : exporter / importer ses données personnelles.
- **Administrateur** (premier profil créé) : ajouter ou supprimer un utilisateur, envoyer un lien de
  réinitialisation à un profil, régler l'e-mail du serveur. Ces actions demandent son mot de passe.

## 7. Mises à jour
`/opt/budget/update.sh`

## Sauvegarde
Dossier `/var/lib/budget` (budget.json, users.json, secret.key), déjà couvert par une
sauvegarde vzdump du LXC. Supprimer `secret.key` déconnecte tout le monde.

## Notes
- Dernière écriture gagnante si vous modifiez la même ligne du compte commun en même temps.
- La page se resynchronise toute seule toutes les 5 s.

## Organisation du code

```
server.js              serveur (Node, sans dépendance) : comptes, sessions, API, e-mail
public/
  index.html           squelette de la page (menu, en-tête, zones à remplir)
  background.css       le FOND UNI de toutes les pages (une seule couleur claire, une seule sombre)
  style.css            styles de l'appli (variables de couleur, thèmes, composants)
  auth.css             styles communs de login.html et reset.html
  login.html           connexion            reset.html   nouveau mot de passe
  js/                  le code de l'appli, découpé par rôle (chargé dans cet ordre)
    01-core.js           petits utilitaires : formats, dates, échappement HTML
    02-state.js          données par défaut, migrations, changement de mois, historique mensuel
    03-sync.js           enregistrement sur le serveur
    04-calc.js           calculs saisis (+100, 64+100), historique des ajouts, info-bulle
    05-view-fixes.js     onglet Fixes (revenus, charges, paiement en plusieurs fois, calendrier)
    06-view-prev.js      onglet Prévisionnel (budgets variables, dépenses diverses, bilan)
    07-view-common.js    onglet Commun (apports, dépenses et budgets communs, bilan)
    08-view-credit.js    onglets Crédit et Épargne
    09-view-charts.js    graphiques et onglet Comparatif, onglet Projection
    10-render.js         navigation, menu, cartes de résumé, affichage général
    11-themes.js         thème clair/sombre, couleurs, thèmes de fête, animations
    12-settings.js       page Paramètres et actions des boutons
    13-modal.js          fenêtre « Ajouter »
    14-events.js         tous les écouteurs (clics, saisies, glisser-déposer, clavier)
    15-main.js           démarrage et synchronisation régulière
test/smoke.js          test de fumée sans dépendance
```

- Chaque fichier commence par une phrase qui dit son rôle, et chaque fonction par un commentaire.
- Les fichiers JS partagent les mêmes variables globales : l'**ordre** des balises `<script>` dans
  `index.html` compte (chaque fichier utilise ceux d'avant). Pour ajouter un fichier, ajoute sa balise
  à la bonne place.
- Un onglet = une fonction qui renvoie son HTML (`tabFixes`, `tabPrev`, `tabCommun`, `tabProjection`,
  `crd`, `gl`, `cmpHTML`) ; `render()` dans `10-render.js` les appelle.
- Vérifier après une modification : `node test/smoke.js`.
- Les fichiers statiques (`style.css`, `js/*.js`) sont servis sans cache : une mise à jour est vue
  immédiatement après `update.sh`.

## Scanner un ticket de caisse
Dans l'onglet **Prévisionnel**, la boîte « Scanner un ticket » permet de prendre une photo ou d'importer une image.
Le serveur envoie l'image au service de lecture choisi (Claude par défaut) qui lit l'enseigne, la date, les articles et le total ; tu relis,
corriges si besoin (libellé, montant, poste, ligne à retirer), puis « Ajouter aux dépenses » l'ajoute au **Réel** des postes
(les articles classés « Divers » deviennent des dépenses diverses). Un ticket ajouté ce mois-ci peut être annulé avec le ×.

- **Activation** : en admin, **Paramètres → Lecture des tickets**, choisis un fournisseur :
  - **Anthropic (Claude)** : colle une clé API (console.anthropic.com). Autre possibilité : `ANTHROPIC_API_KEY=…` dans
    `/etc/budget.env` (modèle par défaut `claude-sonnet-5-5`, modifiable dans les paramètres ou par `ANTHROPIC_MODEL`).
  - **Compatible OpenAI** (Gemini, OpenAI, OpenRouter, Ollama, LM Studio…) : indique l'adresse de l'API (sans `/chat/completions`,
    ex. `https://generativelanguage.googleapis.com/v1beta/openai`, `https://api.openai.com/v1`, `https://openrouter.ai/api/v1`,
    `http://adresse:11434/v1`), le nom d'un modèle qui sait lire les images, et une clé (facultative pour Ollama). Sans GPU, un
    modèle local est très lent : un service en ligne est plus pratique.
  La clé est chiffrée dans `settings.json` et n'est conservée que tant que le fournisseur et l'adresse ne changent pas.
  Sans réglage, la boîte du scan explique comment l'activer.
- **Compte commun** : l'onglet **Commun** a la même boîte de scan ; les articles sont classés dans les budgets variables communs
  du mois et ajoutés à leur Réel. L'historique « Tickets ajoutés ce mois-ci » est propre à chaque profil (chacun annule ses tickets).
- **Classement par enseigne** : tout le ticket va dans le poste de l'enseigne (Carrefour → Courses, McDonald's → Restos,
  Action → Shopping / loisirs). La liste est dans **Paramètres → Enseignes connues** (par profil, modifiable). Elle passe avant
  le jugement de Claude ; une enseigne inconnue peut y être ajoutée en un clic au moment du scan.
- **Confidentialité** : l'image n'est envoyée au fournisseur qu'au moment du scan et n'est pas conservée sur le serveur ; seul le résultat
  (enseigne, lignes, montants) est enregistré dans tes données. Le serveur limite à 20 tickets par tranche de 10 minutes et par profil.
- L'import CSV d'un relevé remplace la colonne Réel : un ticket payé par carte serait compté deux fois si tu cumules les deux.

