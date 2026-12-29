# Nous 3

PWA de suivi d'un nouveau-né, pour deux parents, pensée pour la nuit et une
seule main. Une seule page, très simple : **une ligne = un moment avec bébé**
(l'heure, puis 🤱 tétée, 🍼 biberon, 💧 pipi, 💩 caca), et à côté de chaque
ligne, **l'heure du prochain repas**. Tout reste sur le téléphone et fonctionne
en mode avion ; le partage entre parents passe par un petit serveur.

**Marque** : le logo réunit deux parents (terracotta, pêche) et un bébé (sauge),
blottis ; tons chauds, titres en police arrondie (SF Pro Rounded sur iPhone).
Le code vit dans le dossier `veilleuse/` (ancien nom de travail).

**En ligne : https://dotcomya.github.io/media/** (GitHub Pages, branche `gh-pages`).

![Onglet Repas : une ligne par moment, et l'heure du prochain repas à droite](docs/journee.png)
![Onglet Dodo : la journée en barre de 24 h, les dodos et l'éveil entre deux](docs/dodo.png)

## Ce que fait l'app

- **En-tête** : le logo et « nous3 », la pastille ⏰ du prochain réveil, et
  Réglages en petite icône (point vert quand le partage fonctionne, jaune si le
  serveur est injoignable).
- **Deux onglets, sous le pouce** : **🍼 Repas** (tétées, biberons, couches) et
  **😴 Dodo** (les dodos et l'éveil), pour que chaque écran reste simple.
  L'onglet ouvert est gardé d'une ouverture à l'autre. Sous chaque onglet, ce
  qui se passe de l'autre côté : « tétée · 12 min » pendant un chrono de
  tétée, « dort · 27 min » pendant un dodo (même depuis les repas, et même si
  c'est l'autre parent qui l'a lancé), sinon « 9h10 au total ».
- **Une page = un jour** : « Aujourd'hui » et son **bilan** d'un coup d'œil
  (🤱 4 🍼 2 210 ml 💧 5 💩 2 côté Repas, 😴 9h10 · 5 dodos côté Dodo), puis
  le bandeau des jours pour passer aux jours précédents (ou un balayage sur la
  liste) ; un point marque les jours où quelque chose est noté (un repas côté
  Repas, un dodo côté Dodo). Toucher le bilan ouvre les
  **7 derniers jours** : moyennes par jour (repas, lait, pipis, cacas, dodo),
  temps moyen et plus longue pause entre deux repas, détail jour par jour avec
  une fine barre par colonne, et « Envoyer au pédiatre » (texte prêt à envoyer).
- **La liste du jour**, en trois colonnes : **Heure**, **Quoi** (les emojis,
  chacun toujours à la même place), **Prochain repas**.
- **Prochain repas** = dernière tétée ou dernier biberon jusqu'à cette ligne
  + 2 h 30 par défaut (2 h à 4 h, réglable dans Réglages, partagé entre les deux
  téléphones). La ligne la plus récente est mise en avant avec « dans 1 h 10 »,
  en rouge si l'heure est passée.
- **Saisir** (en bas) : on coche ce qui vient de se passer (pipi et caca
  ensemble : on coche les deux), puis **Valider**. **Biberon** : un curseur de
  10 en 10 ml (10 à 250 ml), réglé sur le dernier volume donné ; le volume
  s'affiche ensuite sous le 🍼. **Heure** : l'encart à gauche de Valider dit
  « Maintenant » ; en cas de saisie en retard, on le touche pour choisir l'heure.
- **Tétée** : en la cochant, une ligne apparaît : **Gauche**, **Droit** (l'un,
  l'autre ou les deux, facultatif) et **▶ Chrono**. L'encart devient « Début ».
  Soit on valide tout de suite, soit on lance le chrono : la zone de saisie
  affiche alors le temps qui passe (calculé depuis l'heure de début enregistrée,
  il reste juste si l'app est fermée), le sein se change en un appui, et
  **Terminer** ajoute la tétée à son heure de début avec sa durée (« GD 14′ »
  sous le 🤱). Le prochain repas compte depuis le début de la tétée. Commencée
  avant d'ouvrir l'app ? On recule « Début » (−5 min…) avant de lancer le chrono.
- **📈 Courbe de poids** (icône en haut) : les courbes de poids de l'OMS
  (normes de croissance 2006, filles ou garçons) en semaines d'âge, avec les
  3e, 15e, 50e, 85e et 97e percentiles, et les pesées de bébé par-dessus.
  « Ajouter un poids » : le poids (4,25 ou 4250) et la date. Chaque pesée
  affiche l'âge et son percentile ; on la touche pour la corriger. La date de
  naissance et le sexe sont demandés une fois (ou dans Réglages → Bébé).
- **⏰ Réveil, systématique** : chaque tétée ou biberon validé lance un vrai
  minuteur de l'Horloge jusqu'au prochain repas, sur iPhone (raccourci) comme sur
  Android (appli Nous 3 Réveil). Le bouton « ⏰ Réveil 21:06 » en haut le lance
  aussi à la main ; on peut couper le réveil automatique dans Réglages. Si un
  minuteur lancé plus tôt tourne encore (bébé a mangé avant l'heure), l'app le
  signale avant d'en lancer un autre et montre comment l'arrêter : l'iPhone ne
  permet pas à une app d'arrêter un minuteur. Voir ci-dessous.
- **😴 Onglet Dodo** :
  - en haut, la **journée en barre de 24 h** (de 0 h à 24 h, les dodos en
    lavande, un trait pour maintenant, le reste de la journée hachuré) : on voit
    d'un coup d'œil quand bébé a dormi ;
  - puis **les dodos**, du plus récent au plus ancien : « 13:05 → 14:20 ·
    1 h 15 » (« → maintenant » pour le dodo en cours), avec entre deux dodos
    une bande « ☀️ éveil 1 h 40 » ; une nuit à cheval sur minuit apparaît les
    deux jours avec sa durée entière (« la veille 23:23 → 05:25 · 6 h 02 »), et
    en dessous la part comptée dans le total du jour, **de minuit à minuit**
    (« compté ce jour : 5 h 25, après minuit » ; la veille : « 37 min, avant
    minuit »). Le total en haut, l'onglet et la vue 7 jours comptent de la
    même façon. On touche un dodo pour le
    corriger (deux lignes « S'endort » / « Se réveille », chacune
    « −5 · heure · +5 », la durée dans le titre) ;
  - en bas, **comme une tétée** (panneau lavande) : éveillé, « ☀️ Éveil 1 h 10 ·
    [Début : Maintenant] · [S'endort] » ; « Début » se règle comme celui d'une
    tétée (−5, −15, −30 min, −1 h, ou l'heure). « S'endort » lance le chrono :
    « [Depuis 21:10] · 😴 1:12:34 · [Se réveille] » ; « Depuis » corrige le
    début pendant le dodo, et le chrono reste juste si l'app est fermée ;
  - juste après « Se réveille », la même ligne devient « réveil il y a 5 · 10 ·
    15 · 30 min » pendant 8 s (retoucher le même décalage revient à l'heure de
    l'appui) ; « Se réveille » moins d'une minute après « S'endort » annule ce
    dodo (appui de trop) ;
  - **compléter plus tard** : « Début » → « Dodo déjà fini… » note un dodo passé
    (début et fin, chacun « −5 · heure · +5 »).
- **Partage maman / papa** : un code commun, et les deux téléphones voient et
  complètent les mêmes lignes, **iPhone et Android mélangés**. Voir
  « Synchronisation » ci-dessous.

| Action | Pressions |
|---|---|
| Une chose (ex. pipi) | 2 : Pipi → Valider |
| Plusieurs (ex. tétée + pipi + caca) | une par étiquette, puis Valider |
| Annuler la dernière saisie | 1 : « Annuler » dans le message affiché 5 s |
| Corriger ou supprimer | toucher la ligne → décocher / « −15 min »… → Enregistrer |

- **Correction** : l'heure se règle par puces (« Maintenant », « −5 min »,
  « −15 min », « −30 min », « −1 h », cumulables), avec la roue native du
  téléphone en dernier recours (« Choisir… »). Un oubli se saisit maintenant,
  puis on recule l'heure.
- **Réglages**, en lignes groupées « libellé ··· valeur » (Bébé, À deux, Réveil,
  Rappels, Suivi, Application), sans paragraphe d'explication : bébé (prénom, date de naissance, fille ou garçon : partagés
  entre les deux téléphones), partager le résumé d'aujourd'hui (pour le pédiatre
  ou la sage-femme), export CSV de toutes les données, pesées comprises
  (séparateur `;`, s'ouvre directement dans Excel en français), thème.
- **Petit mot** : à chaque ouverture de l'app (ou retour après plus d'une
  minute ailleurs), une ligne tombe du logo puis repart toute seule au bout de
  quelques secondes : un mot du papa, une petite technique de sage-femme, de
  pédiatre, de psy ou de sophrologue, ou ce que sait déjà faire bébé ; la nuit
  (1 h – 5 h), un mot sur deux est un mot de nuit. Les étapes passent avant
  (une semaine, chaque mois, 100 jours, 100e repas, record de dodo). Toucher
  le logo en fait tomber un autre. Plus de 130 mots, jamais le même avant
  d'avoir tout vu (`src/lib/drops.ts`). Se coupe téléphone par téléphone dans
  Réglages → Application.
- Mode sombre chaud par défaut, mode clair dans Réglages ; prénom du bébé
  facultatif ; vibration à chaque saisie sur Android (Safari iOS ne la gère pas).

## Réveil iPhone à l'heure du prochain repas

Un site web ne peut pas régler l'app Horloge, et une notification push
resterait discrète (son de notification, coupé en mode silencieux). Nous 3
passe donc par l'app **Raccourcis** d'Apple : l'app lance le raccourci
**Réveil tétée** en lui passant le nombre de minutes jusqu'au prochain repas
(`shortcuts://run-shortcut?name=R%C3%A9veil%20t%C3%A9t%C3%A9e&input=text&text=150`),
et ce raccourci démarre un **minuteur**.

Pourquoi un minuteur plutôt qu'une alarme : Raccourcis sait créer une alarme,
l'activer ou la lister, mais pas la supprimer ni changer son heure. Une alarme
par repas finirait en dizaines d'alarmes mortes dans Horloge chaque semaine ;
le minuteur, lui, sonne puis disparaît. Si un nouveau repas est saisi avant
que l'ancien minuteur ait sonné, il faut arrêter l'ancien (écran verrouillé).

Le raccourci se crée une fois. Au premier réveil, un guide en 6 étapes montre
chaque écran de Raccourcis et entoure l'endroit à toucher ; il reprend à la même
étape si on fait des allers-retours entre les deux apps :

1. Ouvrir Raccourcis (bouton du guide) → **+** en haut à droite.
2. **Nouveau raccourci** → **Renommer** → coller **Réveil tétée** (bouton
   « Copier le nom »), puis OK.
3. Barre de recherche en bas → « minuteur » → **Lancer un minuteur**.
4. Toucher **Durée**, ne pas taper de chiffre : dans la barre au-dessus du
   clavier, glisser vers la gauche → **Entrée du raccourci**. Unité : minute.
   (À défaut, taper 150 : le minuteur fera toujours 2 h 30.)
5. Vérifier, puis **‹** en haut à gauche pour enregistrer.
6. **Essayer** : un minuteur d'1 minute doit démarrer et sonner.

Le bouton n'apparaît que si le prochain repas est à venir. Non encore vérifié
sur un iPhone réel : faire un essai de jour avant de s'y fier la nuit.

### Sur Android : l'appli « Nous 3 Réveil »

Raccourcis n'existe pas, et Chrome refuse d'ouvrir le minuteur de l'Horloge
pour une page web : il n'ouvre que les applis qui l'acceptent (catégorie
`BROWSABLE`), ce que l'Horloge ne fait pas. D'où une mini-appli Android
(dossier [`android/`](android/), 25 Ko, une seule permission : régler un
minuteur) qui fait le pont, comme le raccourci sur iPhone :

- Nous 3 ouvre `intent://minuteur?minutes=150#Intent;scheme=nous3;package=fr.nous3.reveil;S.browser_fallback_url=…;end`
  dans le même appui que « Valider » ;
- l'appli, sans écran, demande aussitôt à l'Horloge un minuteur
  (`AlarmClock.ACTION_SET_TIMER`, sans passer par son écran), affiche « Réveil
  dans 2 h 30 » et se referme. Le minuteur de l'Horloge sonne comme une alarme,
  même en silencieux ;
- si l'appli n'est pas installée, Chrome revient sur Nous 3
  (`#reveil-android`), qui rouvre le guide d'installation.

Le guide (premier repas, ou Réglages → « Réinstaller le réveil ») tient en
3 étapes : **Télécharger** (`nous3-reveil.apk`, servi avec le site),
**Installer** (autoriser Chrome à installer des applis la première fois ; si
Play Protect parle d'appli inconnue : « Plus de détails » → « Installer quand
même »), **Essayer** (minuteur d'1 minute). Comme sur iPhone, un minuteur déjà
en cours n'est pas arrêté par le suivant : Nous 3 prévient et indique lequel
supprimer dans Horloge → Minuteur.

Construction, sans Gradle, avec les outils officiels du SDK
(`build-tools;37.0.0`, `platforms;android-36`) :

```bash
ANDROID_SDK=… KEYSTORE=… KEYSTORE_PASS=… android/build.sh   # → public/nous3-reveil.apk
```

Le script teste d'abord la lecture du lien (Java seul), puis compile, aligne et
signe (schémas v2 et v3). La clé de signature n'est pas dans le dépôt : une
nouvelle version signée avec une autre clé demande de désinstaller l'ancienne
d'abord (aucune donnée n'y est gardée). Google prévoit d'exiger en 2027 des
développeurs vérifiés pour installer une appli hors Play Store ; il faudra
alors un compte développeur (la formule « diffusion limitée » suffit pour
quelques téléphones) ou passer par le parcours avancé d'Android.

## Rappels : une notification à l'heure du prochain repas

Sur chaque téléphone qui les active (Réglages → Rappels, interrupteur
« Notification à l'heure du repas »), une notification arrive à l'heure du prochain repas, que le
repas ait été noté sur ce téléphone ou sur l'autre : c'est le serveur qui
l'envoie, app fermée. iPhone : seulement l'app installée sur l'écran
d'accueil (iOS 16.4 et plus). Android : Chrome. Une notification suit les
réglages du téléphone (silencieux, Ne pas déranger) : sur iPhone, le minuteur
reste le vrai réveil.

Fonctionnement : une fonction Supabase, `supabase/functions/nous3-rappels`,
appelée chaque minute par pg_cron, regarde pour chaque famille abonnée le
dernier repas et le temps entre deux repas du profil ; à l'échéance (et
jusqu'à 10 min après), elle envoie une fois le rappel à tous les téléphones
abonnés. Chiffrement Web Push (RFC 8291) et identification VAPID (RFC 8292)
en WebCrypto, sans dépendance ; les clés du serveur sont créées au premier
appel et gardées en base. Un téléphone désinstallé (réponse 404/410) est
oublié. L'app l'appelle aussi pour s'abonner, se désabonner et l'essai.

Mise en place dans Supabase, une seule fois :

1. **Edge Functions → Deploy a new function → Via Editor**, nom exact
   `nous3-rappels`, coller le contenu de
   [`supabase/functions/nous3-rappels/index.ts`](supabase/functions/nous3-rappels/index.ts),
   **Deploy**.
2. Dans les détails de la fonction, **désactiver « Enforce JWT verification »**
   (l'app utilise la clé publiable, qui n'est pas un JWT). La fonction ne fait
   qu'envoyer des rappels dus ou un essai au téléphone qui le demande.
3. **SQL Editor** → coller [`supabase/rappels.sql`](supabase/rappels.sql) → Run
   (tables, extensions pg_cron et pg_net, tâche chaque minute).

Puis, sur chaque téléphone : Réglages → Rappels → interrupteur → Autoriser →
« Essayer une notification ». Tant que la fonction n'est pas installée, la
section Rappels n'apparaît pas dans Réglages (l'app vérifie qu'elle répond).

## Synchronisation entre les deux parents

Chaque téléphone garde tout en local (l'app marche hors ligne) et échange ses
changements avec un petit serveur : au démarrage, toutes les 20 s quand l'app
est ouverte, au retour du réseau et après chaque saisie. La modification la plus
récente gagne, suppressions comprises.

- **Partage** : Réglages → « Créer un code de partage » sur un téléphone
  (code du type `K7QM-2XRP-HW4D`), puis **« Inviter l'autre parent »**
  (message, WhatsApp…) ou **« QR code »** à viser avec l'appareil
  photo de l'autre téléphone. Le lien (`…/media/#rejoindre=K7QM-2XRP-HW4D`)
  ouvre Nous 3 et propose **Rejoindre** en un appui, puis, sur Android,
  **Installer** en un appui. Le code (ou le lien entier) peut aussi être collé
  dans « J'ai reçu un code ». Les saisies déjà présentes des deux côtés sont
  fusionnées. Nouveau téléphone : il suffit de lui renvoyer le lien.
- **Vérifier le partage** (Réglages → À deux) : synchronise, puis compare ce
  téléphone au serveur (« ✓ à jour : 132 lignes, comme sur le serveur », lignes
  pas encore envoyées, pas de réseau, serveur injoignable). Le **code du
  carnet** s'affiche juste au-dessus : il doit être le même sur les deux
  téléphones. Codes différents = deux carnets : renvoyer le lien d'invitation
  et toucher « Rejoindre » sur l'autre téléphone. (Sur iPhone, l'app de l'écran
  d'accueil et Safari ont chacun leur mémoire : rejoindre depuis l'app.)
- **Serveur** : une table [Supabase](https://supabase.com) (offre gratuite),
  lue et écrite par son API REST, sans bibliothèque ajoutée. Le code famille,
  envoyé dans un en-tête, limite chaque téléphone aux lignes de sa famille
  (Row Level Security).

Mise en place, une seule fois :

1. Créer un projet sur supabase.com (région Europe).
2. SQL Editor → coller [`supabase/schema.sql`](supabase/schema.sql) → Run.
3. Project Settings → API : relever l'URL du projet et la clé **publique**
   (« anon public » ou « publishable »), jamais la clé secrète (service_role).
4. Renseigner ces deux valeurs dans `veilleuse/.env.production`
   (`VITE_SYNC_URL`, `VITE_SYNC_KEY`), puis `npm run build`. Sans clé, l'app
   fonctionne comme avant, sans partage. La clé publique est envoyée dans
   l'en-tête `apikey` (et en `Authorization` seulement pour l'ancienne clé
   « anon »), comme le demande la documentation Supabase.

Déjà fait pour Nous 3 : projet `veilleuse` (Irlande), schéma exécuté, clé
publique dans `.env.production`. Elle n'a rien de secret : elle finit de toute
façon dans le JavaScript publié ; ce sont les règles RLS qui protègent les données.

La table n'a que des colonnes simples (`at`, `tags`, `ml`…) : les détails
ajoutés depuis voyagent dans la liste `tags` sous forme de jetons `clé:valeur`
(`side:left`, `min:14` pour une tétée ; `weight` + `g:4250` pour une pesée ;
`profile` + `born:`, `sex:`, `name:`, `every:` pour le bébé, une seule ligne par
famille). Aucune modification du schéma n'a donc été nécessaire
(voir `src/sync/rows.ts`).

À savoir : un projet Supabase gratuit est mis en pause après 7 jours sans
aucune connexion ; l'usage quotidien de l'app suffit à l'éviter.

## Lancer en local

Prérequis : Node.js 22.12 ou plus.

```bash
cd veilleuse
npm install
npm run dev        # serveur de développement : http://localhost:5173
npm test           # tests unitaires (résumé, prochaine tétée, conversion des données, formats)
npm run build      # vérification TypeScript + build de production dans dist/
npm run preview    # sert dist/ : http://localhost:4173 (service worker actif)
npm run build:apercu  # aperçu autonome (données d'exemple) : dist-apercu/veilleuse-apercu.html
```

`build:apercu` produit un seul fichier HTML, sans stockage ni service worker,
pour montrer une version avant de la publier (par exemple en artefact Claude).

Le service worker n'est enregistré qu'en production : testez le mode hors
ligne avec `npm run build && npm run preview`.

`npm run icons` régénère les icônes et les écrans de lancement iOS
(`scripts/icons.mjs`, sans dépendance).

## Déployer

L'app est un site statique (`dist/`). Elle se trouve dans le sous-dossier
`veilleuse/` du dépôt : c'est le seul réglage à indiquer à l'hébergeur.

### GitHub Pages (version en ligne actuelle)

La branche `gh-pages` contient uniquement le contenu de `dist/`. Pour publier
une nouvelle version :

```bash
cd veilleuse
npm run build
touch dist/.nojekyll
cd dist && git init -b gh-pages && git add -A && git commit -m "Publie Nous 3"
git push -f https://github.com/dotcomya/media gh-pages
rm -rf .git
```

Garder la même adresse : les données sont liées à l'origine du site, en changer
reviendrait à repartir d'un historique vide.

### Netlify

- **Depuis l'interface** : *Add new site → Import an existing project*,
  choisir le dépôt, puis **Base directory : `veilleuse`**. La commande et le
  dossier de publication sont lus dans `netlify.toml`.
- **En ligne de commande** :
  ```bash
  cd veilleuse
  npm run build
  npx -p netlify-cli netlify deploy --prod --dir=dist
  ```

### Vercel

- **Depuis l'interface** : *Add New → Project*, choisir le dépôt, puis
  **Root Directory : `veilleuse`**. Le reste est lu dans `vercel.json`.
- **En ligne de commande** :
  ```bash
  cd veilleuse
  npx vercel --prod
  ```

Les deux configurations servent `sw.js` en `no-cache` : chaque nouvelle
version est téléchargée en arrière-plan et prise au lancement suivant.

## Installer sur l'écran d'accueil d'un iPhone

1. Ouvrir l'adresse du site dans **Safari** (connexion internet requise cette
   première fois).
2. Toucher le bouton **Partager** (le carré avec une flèche vers le haut, en
   bas de l'écran).
3. Faire défiler et choisir **« Sur l'écran d'accueil »**. Si l'option
   n'apparaît pas, toucher « Modifier les actions… » pour l'ajouter.
4. Garder le nom « Nous 3 » (et, si l'option « Ouvrir en tant qu'app web »
   est proposée, la laisser activée), puis toucher **Ajouter**.
5. Ouvrir l'app depuis la nouvelle icône : elle s'affiche en plein écran, sans
   barre Safari.
6. Pour vérifier le hors-ligne : activer le mode avion et rouvrir l'app.

À savoir :

- Les données de l'app installée sont **séparées** de celles de Safari. Toujours
  utiliser l'icône de l'écran d'accueil.
- **Supprimer l'icône supprime aussi les données.** Pensez à exporter le CSV de
  temps en temps (Réglages → Exporter tout en CSV → Enregistrer dans Fichiers).
- Safari peut effacer les données d'un site non visité depuis 7 jours ; iOS
  n'applique pas cette règle aux apps installées sur l'écran d'accueil.
  Installez donc l'app plutôt que de l'utiliser dans un onglet.

### Sur Android (Chrome, par exemple un Pixel)

Le plus simple : toucher le lien d'invitation reçu de l'autre parent, puis
**Rejoindre**, puis **Installer Nous 3 sur ce téléphone** (Chrome affiche sa
fenêtre d'installation). Sinon : Réglages → « Installer Nous 3 sur ce
téléphone », ou menu **⋮ → Installer l'application**. Sur Android, l'app
installée partage le stockage de Chrome : rejoindre dans Chrome puis
installer ne perd rien.

## Modèle de données

Stockage local IndexedDB (base `veilleuse`, via [`idb`](https://github.com/jakearchibald/idb)),
avec demande de stockage persistant (`navigator.storage.persist()`).

**Store `events`**, clé `id`, index `at` et `updatedAt` : tout ce qui se
synchronise. Une saisie :

| Champ | Type | Rôle |
|---|---|---|
| `id` | UUID v4 | identifiant stable, prêt pour une synchro |
| `at` | ms epoch | heure de la saisie (début, pour une tétée) |
| `tags` | `('feed' \| 'bottle' \| 'pee' \| 'poop')[]` | ce qui s'est passé : tétée, biberon, pipi, caca |
| `ml` | nombre ? | biberon : volume |
| `sides` | `('left' \| 'right')[]` ? | tétée : sein(s) |
| `durationMin` | nombre ? | tétée chronométrée : durée |
| `createdAt`, `updatedAt` | ms epoch | traçabilité, résolution de conflits |
| `deletedAt` | ms epoch \| `null` | suppression logique |

Dans le même store : les **pesées** (`kind: 'weight'`, `at`, `grams`) et le
**profil** du bébé (`kind: 'profile'`, `babyName`, `birthDate`, `sex`,
`feedIntervalMin`), avec les mêmes champs de suivi.

**Store `kv`** : `settings` (réglages de ce téléphone : réveil, dernier volume,
chrono en cours…), file d'envoi et repère de synchronisation. Le thème est gardé
dans `localStorage` pour s'appliquer avant le premier affichage.

Courbes de l'OMS : `src/lib/whoWeight.ts` (paramètres L, M, S par semaine,
générés par `scripts/who.mjs` à partir du fichier `weianthro.txt` de WHO Anthro)
et `src/lib/growth.ts` (percentiles par la méthode LMS).

Les données de la première version (tétées chronométrées, biberons en ml,
couches) sont converties automatiquement à l'ouverture (base en version 2) :
une tétée devient « Tétée », une couche mixte « Pipi + Caca ».

## Arborescence

```
veilleuse/
├── index.html              métadonnées PWA/iOS, thème appliqué avant rendu
├── vite.config.ts          build + plugin qui génère dist/sw.js
├── netlify.toml, vercel.json
├── supabase/schema.sql     base de synchronisation (à lancer une fois)
├── public/                 manifeste, icônes, écrans de lancement iOS
├── scripts/icons.mjs       génération des PNG (Node pur)
├── docs/                   captures d'écran
└── src/
    ├── main.tsx            montage, enregistrement du service worker
    ├── sw.js               service worker (modèle complété au build)
    ├── model.ts            saisie, étiquettes, conversion des anciennes données (+ model.test.ts)
    ├── db.ts               accès IndexedDB et migration
    ├── store.ts            état de l'app et actions (ajouter, annuler, corriger…)
    ├── useDay.ts           jour affiché et navigation entre les jours
    ├── demo.ts             données d'exemple de l'aperçu
    ├── sync/
    │   ├── engine.ts       envoi, réception, file d'attente hors ligne
    │   ├── remote.ts       API REST de Supabase
    │   └── merge.ts        « la plus récente gagne », code famille (+ merge.test.ts)
    ├── hooks.ts            useNow : horloge rafraîchie
    ├── styles.css
    ├── lib/
    │   ├── summary.ts      résumé du jour, prochain repas ligne par ligne (+ summary.test.ts)
    │   ├── format.ts       formats FR, 24 h                (+ format.test.ts)
    │   ├── time.ts         bornes de journée (changement d'heure inclus)
    │   ├── alarm.ts        lien vers le raccourci « Réveil tétée » (+ alarm.test.ts)
    │   ├── csv.ts, share.ts, theme.ts, haptics.ts
    └── components/
        ├── App.tsx, DayPage.tsx   la page du jour : Heure | Quoi | Prochain repas
        ├── AlarmSheet.tsx  guide du raccourci « Réveil tétée »
        ├── Logo.tsx        logo et nom Nous 3
        ├── SharingSection.tsx  partage avec l'autre parent (Réglages)
        ├── VolumePicker.tsx    volume du biberon
        ├── DemoBanner.tsx  bandeau de l'aperçu privé
        ├── DayStrip.tsx    bandeau des jours
        ├── Composer.tsx    les 4 cases à cocher + Valider
        ├── EntrySheet.tsx  corriger ou supprimer une saisie
        ├── SettingsSheet.tsx, TimeChips, Tag, Sheet, Toast, Icon
```

## Choix techniques

- **Preact** plutôt que React : même API pour ~4 ko. Seules dépendances
  d'exécution : `preact` et `idb`. Bundle complet : environ 14 ko compressé.
- **Service worker sans Workbox** : un petit plugin Vite (`vite.config.ts`)
  injecte la liste des fichiers à précharger et une version calculée à partir
  de leur contenu. La page est chargée depuis le réseau d'abord (une nouvelle
  version s'affiche dès l'ouverture, et au retour dans l'app), avec repli sur la
  copie locale hors ligne ; le reste est servi depuis le cache.
- **Pas de flash blanc** : fond sombre posé dans `index.html` avant tout
  chargement, `background_color` du manifeste et écrans de lancement iOS
  sombres pour les iPhone récents.
- Toutes les actions de saisie sont dans la moitié basse de l'écran ; la page
  ne défile jamais (seule la liste pourrait défiler, au-delà d'une vingtaine de
  saisies dans la journée).

## Vérifications effectuées

- Appli Android : 15 tests de la lecture du lien (`android/build.sh`), manifeste
  et contenu vérifiés dans l'APK construit (permission unique, activité ouverte
  par Chrome, signature v2/v3). Pas d'émulateur ici : l'essai réel sur le Pixel
  se fait avec « Essayer » dans le guide.
- 56 tests unitaires (`npm test`) : liens du réveil (iPhone et Android) ; rappels (chiffrement identique à
  l'exemple de la RFC 8291 octet pour octet, signature VAPID vérifiée, échéance,
  cycle complet contre une fausse base : deux téléphones avertis une seule fois,
  téléphone désinstallé oublié, essai sur le seul téléphone demandeur, messages
  déchiffrés) ; dodo par jour (nuit coupée à minuit, dodo
  en cours), temps d'éveil, moyenne du dodo ; lien d'invitation ; courbes OMS (valeurs publiées à la
  naissance, à 13 semaines et à 1 an), percentile d'un poids, âge en semaines,
  saisie d'un poids ; aller-retour serveur des tétées (sein, durée), pesées et
  profil ; résumé journalier (bornes de minuit,
  saisies supprimées, jour de 25 h du passage à l'heure d'hiver), bilan du jour
  et des 7 jours (moyennes, pauses entre repas), prochain repas ligne par ligne
  (y compris d'un jour à l'autre, intervalle réglable), conversion des données
  de la première version (volume du biberon compris), lien du raccourci
  d'alarme, fusion entre téléphones, code famille, formats.
- Synchronisation testée avec deux téléphones simulés et un faux serveur
  reproduisant l'API Supabase : saisies croisées, volume, suppression, saisie
  hors ligne envoyée au retour du réseau, conflit d'édition, arrêt du partage.
- Scénario de bout en bout dans Chromium (Playwright, émulation mobile) :
  cocher puis valider, prochain repas affiché à la bonne heure sur chaque ligne,
  annulation, changement de jour, correction, conversion d'une base de la
  première version, fonctionnement hors ligne, données conservées après
  fermeture du navigateur.
- Rendu contrôlé en **390 × 844** et **360 × 740** : la page ne défile pas ;
  une journée complète (12 lignes) tient entière à l'écran.

Tests de bout en bout gardés dans `e2e/` (Playwright, déjà installé dans les
environnements Claude Code ; ailleurs `npm i -g playwright`) :

```bash
npm run build && npx vite preview --port 4173 &
NODE_PATH=$(npm root -g) node e2e/app.cjs        # iPhone, Pixel 11 Pro, petit Android
VITE_SYNC_URL=http://localhost:54321 VITE_SYNC_KEY=test-key npx vite build --outDir dist-sync-test
node e2e/mock-supabase.cjs & npx vite preview --outDir dist-sync-test --port 4174 &
NODE_PATH=$(npm root -g) node e2e/sync.cjs       # maman sur iPhone, papa sur Pixel
NODE_PATH=$(npm root -g) node e2e/push.cjs       # rappels (Chromium complet)
NODE_PATH=$(npm root -g) node e2e/upgrade.cjs <version en ligne> dist   # mise à jour sans perte
```

`app.cjs` : guide d'installation de Nous 3 Réveil sur Android (téléchargement
servi par le site, essai, minuteur lancé après chaque repas, retour au guide
si l'appli manque), onglets Repas | Dodo (onglet gardé, « dort · 15 min » depuis
les repas), dodo en un appui (endormissement, réveil, barre de 24 h, éveil entre
deux dodos, correction, dodo passé, nuit 23:23 → 05:25 comptée de minuit à minuit), réveil automatique sur iPhone et explication sur Android,
installation en un appui sur Android, lien d'invitation, guide Raccourcis,
chrono, vue 7 jours avec le dodo, courbe de poids, aucune page qui défile en
390 × 844, 412 × 915 et 360 × 740. `sync.cjs` : invitation par lien et QR code,
rejoindre depuis le Pixel, saisies et dodos dans les deux sens (l'onglet Dodo
du Pixel affiche le dodo lancé sur l'iPhone), lien collé.
`push.cjs` : activer les rappels (Pixel, iPhone installé), refus expliqué dans
Safari, essai, notification remise par Chrome et affichée par l'app,
désactivation.

Ces vérifications ont été faites sur un Chromium émulé, pas sur un iPhone ou
un téléphone Android physique : un essai réel (installation, mode avion,
redémarrage du téléphone) reste à faire avant de s'y fier la nuit.

## Hors périmètre de la V1

Comptes, synchronisation entre téléphones, notifications, graphiques, conseils
médicaux. Le modèle (UUID, `createdAt` / `updatedAt`, `deletedAt`, index
`updatedAt`) est prêt pour ajouter une synchronisation plus tard.
