# 02 — Marque et direction visuelle

Ce document audite l'identité d'origine, pose la direction retenue et fixe ses jetons tels qu'ils sont codés dans l'app (`src/app/styles.css`, `src/map/style.ts`, `src/app/motion.ts`). Les rapports de contraste sont calculés, pas estimés.

## 1. Audit de l'identité existante

| Élément | Observé | Lecture |
|---|---|---|
| Logotype | « Yalla Yum » en Kaushan Script, sur deux lignes dans l'icône, dégradé cyan → bleu | Reconnaissable, dynamique, déjà associé à la marque. Fragile en petit (traits fins) et peu lisible en une ligne à 16 px. |
| Couleurs du site | Fond `#00E0FF` → `#43BBCD` (dégradé radial), accents `#0019FF` (bleu électrique) et `#FF8E5C` (orange), textes `#594D4D` | Turquoise très saturé : énergique mais fatigant en grande surface, et insuffisant en contraste pour du texte. L'orange est un bon capital d'appétit, sous-exploité. |
| Typographie | Kaushan Script (titres du site), Amiri (textes, boutons) | Amiri est une serif dessinée pour l'arabe et le latin d'édition : à l'écran, en corps 16 et moins, elle est peu lisible ; associée à un service halal, elle ajoute une note « orientale » décorative que le brief demande d'éviter. |
| Captures App Store | Titres en serif sur dégradé turquoise, téléphones inclinés, interface à fond blanc, barre d'onglets en dégradé bleu | Cohérence de couleur, mais l'interface elle-même est générique (carte Google, listes système). |
| Photographie | Image d'accueil de groupe, lumière solaire, contre-plongée | Énergie juste. Origine à vérifier (voir [01-produit](01-produit.md), constat 9). |

**À garder** : le logotype, le cyan `#43BBCD` comme signature, l'énergie jeune.
**À abandonner** : Amiri, l'orange, les grands aplats turquoise saturés, le texte sur dégradé.

## 2. Direction retenue : « Cyan, nuit, assiette »

La première version du prototype suivait « Lagon & Braise » (turquoise, orange, teinte changeante par cuisine, illustrations génératives). Le brief produit fixe désormais la charte : **cyan `#43BBCD`, bleu profond `#002060`, nuit `#000818`, police Outfit**, photographie au centre. Cette direction remplace l'ancienne, qui reste dans l'historique Git.

- **Le cyan agit.** Il ne sert qu'à l'action principale, à la sélection et à la position. S'il est partout, il ne dit plus rien.
- **Le bleu profond structure.** Boutons secondaires forts, épingles, éléments sélectionnés, messages.
- **La nuit est un lieu.** Le premier écran et « On mange où ? » sont toujours sur fond nuit, de jour comme de nuit : c'est le moment où l'on décide.
- **Les plats apportent les autres couleurs.** Aucune teinte par cuisine, aucun dégradé décoratif, pas d'orange de marque.
- **Une seule surface de verre** : la barre de recherche, parce qu'elle est posée sur la carte.
- **Une seule ombre** (`--lift`), réservée à ce qui flotte sur la carte. Dans les pages, les blocs se séparent par la couleur de fond ou un filet.

Refusé explicitement : vert « halal », badge vert générique, surtitres en capitales espacées, texte en dégradé, barres d'accent sur le côté des cartes, emojis en guise d'icônes, cartes dans des cartes.

## 3. Jetons (`src/app/styles.css`, `src/map/style.ts`, `src/app/motion.ts`)

### 3.1 Couleurs

| Jeton | Clair | Nuit | Rôle |
|---|---|---|---|
| `--bg` | `#F4F8FB` | `#000818` | Fond des pages |
| `--surface` | `#FFFFFF` | `#0A1733` | Cartes, feuilles, barre de navigation |
| `--surface-2` | `#E9F0F6` | `#162750` | Puces et boutons discrets |
| `--ink` / `--ink-2` | `#000818` / `#44516B` | `#F1F6FB` / `#AEBCD6` | Texte, texte secondaire |
| `--accent` | `#43BBCD` | `#43BBCD` | Action principale, sélection, position |
| `--primary` | `#002060` | `#E6F0F8` | Bouton fort, puce active |
| `--link` | `#0A6577` | `#7ED3E0` | Liens, icônes de preuve halal |
| `--soon` / `--error` | `#8A4B00` / `#A3221A` | `#F2B866` / `#FF9D92` | « Ferme à… », erreurs |

### 3.2 Contrastes (WCAG 2.2, calculés)

| Couple | Rapport |
|---|---|
| Texte sur fond, clair / nuit | 18,8 / 18,4 |
| Texte secondaire sur fond, sur puce (clair) | 7,5 / 6,9 |
| Texte secondaire sur surface, sur puce (nuit) | 9,3 / 7,6 |
| Lien sur blanc / sur fond | 6,7 / 6,3 |
| Texte `#000818` sur cyan | 8,8 |
| Blanc sur bleu profond | 15,3 |
| « Ferme à… » et erreur sur blanc | 6,8 / 7,5 |
| Carte, jour : rue, quartier, eau | 5,5 / 7,1 / 5,7 |
| Carte, nuit : rue, eau | 7,3 / 5,7 |

**Règle ferme** : jamais de texte blanc sur le cyan (2,3), jamais de texte cyan sur blanc. D'où `--link` pour les liens et `#000818` sur les boutons cyan.

### 3.3 Typographie

**Outfit** partout (400, 500, 600), une seule famille. **Kaushan Script** ne sert qu'au nom « Yalla Yum » du premier écran.

| Usage | Taille | Graisse |
|---|---|---|
| Premier écran | 3,25 à 4,75 rem | 600, interlignage 0,96 |
| Question du moment | 2,25 à 2,75 rem | 600 |
| Nom sur la fiche | 2,125 rem | 600 |
| Phrase de décision | 1,4375 rem | 400, réponses en 600 |
| Nom sur une carte | 1,125 rem | 600 |
| Texte | 1 rem | 400 |
| Plus petit texte | 0,8125 rem (13 px) | 400 |

### 3.4 Formes et espace

Trois rayons : 10 px (vignettes, champs), 16 px (cartes), 24 px (feuilles). Les commandes tactiles sont des pilules. Marge latérale 16 px sur la carte, 20 px dans les pages. Cible tactile minimale 44 px.

### 3.5 Preuve halal

Quatre niveaux, une forme et un mot chacun, une seule couleur : **sceau plein** (certifié par un organisme), **bouclier au trait** (vérifié par YallaYum), **bulle** (déclaré par le restaurant), **point d'interrogation** (à confirmer). Le plein est réservé au certificat contrôlé. Sur la fiche, le bloc « Et le halal ? » dit qui, quand, comment, ce que ça couvre et jusqu'à quand.

### 3.6 Photographie

- La photo est la première information d'une carte : elle occupe la moitié de la surface, sans voile ni texte par-dessus.
- Le prototype utilise 99 photos d'illustration (Unsplash, licence Unsplash), choisies sans alcool ni porc visibles, et le dit sur chaque fiche (« Photo d'illustration »).
- **En production : uniquement des photos réelles du lieu et des plats**, avec crédit et droits établis. Jamais d'image générée présentée comme la photo d'un restaurant. Sans photo, l'emplacement garde sa couleur neutre.
- `npm run photos` recharge la sélection et calcule la couleur d'attente de chaque image.

### 3.7 Mouvement

Une seule table de rythme, `src/app/motion.ts`, alimente le CSS, les ressorts et les vols de la carte.

| Rythme | Valeur | Usage |
|---|---|---|
| Appui | 140 ms, `out` | Tout ce qui se touche s'enfonce à 97 % |
| Rapide | 160 ms, `out` | Changement de choix, fondu |
| Base | 240 ms, `out` | Entrée d'un écran, message |
| Mise en page | ressort 380 ms, sans rebond | Marque d'onglet, segments, tri, jauge |
| Feuille et fiche | ressort 460 ms, sans rebond | Interrompables, vitesse du doigt conservée |
| Réponse au geste | ressort 420 ms, rebond 0,32 | Cœur, interrupteur |
| Distribution | ressort 700 ms, rebond 0,18, 90 ms d'écart | Les trois adresses, seul moment mis en scène |
| Vol de carte | 320 à 1 100 ms selon la distance | Même courbe au toucher d'une grappe, d'une ville, d'une carte |

Règles : on ne part jamais de l'échelle 0 ; les effets de survol n'existent qu'à la souris ; rien ne boucle, sauf le mur de photos, très lent. **Mouvement réduit** (réglage du téléphone ou de l'app) : plus aucun déplacement, tout reste compréhensible.

### 3.8 Bibliothèques d'animation : ce que chacune fait ici

| Bibliothèque | Emploi | Où |
|---|---|---|
| Liquid Glass React | La barre de recherche courbe la carte derrière elle. Effet complet dans Chrome et Edge ; Safari et Firefox affichent un verre dépoli simple. | `ui/Glass.tsx` |
| Motion | Ouverture de la fiche depuis la photo touchée, feuilles à tirer, marques qui glissent, cartes distribuées | `screens/Place.tsx`, `ui/Sheet.tsx`, `screens/Decide.tsx` |
| NumberFlow | Les compteurs roulent quand un filtre change (« 12 adresses te vont ») | `ui/Count.tsx` |
| dnd kit | Ranger « Ma liste » au doigt ou au clavier | `screens/Saved.tsx` |
| Animate UI (principe) | Interrupteur qui s'étire sous le doigt, bouton qui montre l'attente (« On te cherche ») | `ui/Button.tsx` |
| React Bits (principe) | Titre qui arrive mot à mot, mur de photos lent en fond | `ui/Words.tsx`, `ui/PhotoWall.tsx` |
| Magic UI (principe) | Bouton de copie avec retour, jauge de choix restants | `ui/Button.tsx`, `screens/Decide.tsx` |
| bezier-easing | La table de courbes, partagée avec les vols de la carte | `motion.ts` |

« Principe » : comportement réécrit pour YallaYum, sans copier le composant. React Bits et Animate UI ajoutent la clause *Commons* à leur licence MIT ; réécrire évite la question et garde un seul style.

## 4. Ton de voix

Direct, court, chaleureux, un peu insolent, toujours précis. On tutoie. L'humour ne masque jamais une information.

| À faire (libellés réels de l'app) | À éviter |
|---|---|
| « On mange où ? », « Ce soir, on teste quoi ? », « Encore faim ? » | « Bienvenue sur la meilleure app halal de France ! » |
| « Pas encore d'adresse ici » | « Aucun résultat » avec un smiley triste |
| « Rien ne coche toutes les cases. Un critère de moins et ça repart. » | « Oups ! Une erreur est survenue » |
| « Position refusée. Choisis une ville, tout reste accessible. » | « Autorisez la localisation pour une meilleure expérience » |
| « Déclaré par le restaurant », « Info halal à confirmer » | « 100 % halal garanti », « Certifié » sans organisme |
| « YallaYum ne certifie personne. On dit qui atteste, quand on a vérifié, et ce qu'on n'a pas pu confirmer. » | « Tous nos restaurants sont certifiés » |
| « Ouvre demain à 12:00 » | « Fermé » sans plus |

## 5. Check-list anti-clichés

- Pas de croissant de lune, d'arabesques, de lanternes, de mosaïques ou de calligraphie décorative dans l'interface.
- Pas de « saveurs d'Orient », « mille et une nuits », « voyage exotique ».
- Pas de typographie « pseudo-arabe » pour du texte latin.
- Les cuisines sont nommées par leur origine ou leur format, jamais réduites à « halal food ».
- Photographie de personnes : diversité réelle des clients, sans mise en scène de signes religieux comme accessoires.
- Les termes religieux n'apparaissent que là où ils informent (« halal », organisme de certification), jamais comme ton de marque.

## Décisions à prendre

1. Faire redessiner le logotype en version une ligne et en monogramme pour les petites tailles (icône, marqueur de marque), dans le cyan de la charte.
2. Embarquer Outfit (licence OFL) dans l'application au lieu de la charger depuis Google Fonts.
3. Cahier des charges photo (lumière, cadrage, droits) avant la campagne de prise de vue : c'est le premier levier de qualité perçue.
4. Vérifier la barre de recherche en verre sur de vrais iPhone, où l'effet est simplifié.
