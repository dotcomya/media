# 03 — Parcours, écrans et micro-interactions

Ce document décrit l'app telle qu'elle est codée dans `src/app` : organisation, parcours compté en gestes, écrans et états, comportements, micro-interactions, composants, accessibilité. Quand un point n'est pas couvert, c'est dit.

## 1. Organisation

Trois entrées, une seule question par écran.

| Entrée | Question | Contenu |
|---|---|---|
| **Carte** | Qu'est-ce qu'il y a autour ? | Carte plein écran, recherche, catégories, carrousel synchronisé, liste |
| **On mange où ?** (au centre, en cyan) | Aide-moi à choisir | Une phrase à compléter, puis trois adresses expliquées |
| **Ma liste** | Où est-ce que je veux aller ? | Adresses gardées, à ranger soi-même ; vues récemment ; réglages |

Retirés de l'interface pour cette version, conformément au brief : collections, magazine, fidélité, compte. Leurs règles métier, tests et écrans de back-office restent en place.

## 2. Le parcours, en gestes

Compté sur l'app, position déjà accordée.

| But | Chemin | Gestes |
|---|---|---|
| Voir une première adresse adaptée | Rien : la carte cadre la position et les cinq adresses les plus proches, la première est déjà sélectionnée | 0 |
| Partir vers cette adresse | Carte → « Y aller » → application | 3 |
| Se faire conseiller | « On mange où ? » → « Trouve-moi 3 adresses » | 2 |
| … avec une occasion | + toucher le mot, choisir | 4 |
| … jusqu'au départ | + adresse → « Y aller » → application | 7 |

Objectifs du brief : première option pertinente en 10 s, décision en 45 s. **Ils restent à mesurer avec de vraies personnes** ; le nombre de gestes ne prouve pas le temps.

## 3. Écrans

### A. Première ouverture

Un mur de photos lent, « On mange où ? », une phrase, deux boutons : « Voir autour de moi » (déclenche la demande de position) et « Choisir une ville ». Pas de compte, pas de carrousel d'explication. Aux visites suivantes, l'app ouvre directement la carte.

| Situation | Comportement |
|---|---|
| Refusée | « Position refusée. Choisis une ville, tout reste accessible. » + « Choisir » |
| Indisponible, ou plus de 9 s | Même chose, dit autrement |
| Imprécise (> 1 km) | Utilisée avec une zone élargie ; la marge est annoncée |
| Loin de toute adresse | L'app le dit et montre Paris |

### B. Carte

- **Barre de recherche** en verre, bouton Filtres avec compteur ; **catégories** en photos : Maghreb et Moyen-Orient, Asie, Afrofood, Street food, Belles tables, En famille, plus « Ouvert ».
- **Épingles** : pictogramme de la cuisine sur fond bleu profond, grisées si fermé. **Grappes** chiffrées dès trois adresses. L'adresse sélectionnée devient une **épingle-photo**, jamais avalée par une grappe.
- **Carrousel** : l'ordre du classement. Faire défiler déplace la sélection et la carte ; toucher une épingle centre sa carte.
- **Bouger la carte ne relance rien** : « Chercher ici » apparaît, et cherche dans la zone visible.
- **Liste** : la même recherche en lignes, avec tri (Pertinence, Distance, Budget, Nouveautés). Elle se tire vers le bas pour revenir à la carte.
- **Grand écran** (dès 820 px) : liste à gauche, carte à droite, fiche dans le panneau.

### C. Recherche

Un champ, des exemples à toucher (« Ramen ouvert maintenant », « Entre amis après 23 h »), puis pendant la saisie : ce que l'app a compris, en une ligne à valider (« Chercher **Belleville, Japonaise, Ouvert maintenant** »), et des propositions par type (lieux, adresses, envies). Accents, fautes courantes et homonymes sont gérés par `src/domain/query.ts`.

### D. Filtres

Une feuille, dans l'ordre des décisions : ouvert maintenant, budget par personne, envie, preuve halal (quatre niveaux expliqués, avec « Comprendre »), occasion et ambiance, puis cuisines et services, repliés. Le bouton annonce le nombre exact d'adresses avant de fermer.

**Zéro résultat** : l'app nomme le critère qui bloque et chiffre chaque sortie (« Retirer « 15 € max » (3) »). Le chiffre annoncé est celui obtenu (recette, cas 2).

### E. On mange où ?

1. La question suit l'heure : « Ce midi, on mange où ? », « Ce soir, on teste quoi ? », « Encore faim ? ».
2. Une phrase à trous : *Une sortie **en amoureux**, envie de **tout**, **moins de 30 €**, **ouvert maintenant**, **à moins de 2 km**.* On touche un mot, on choisit, la phrase se réécrit.
3. Le compteur et la jauge disent en direct combien d'adresses conviennent. À zéro, l'app propose quoi lâcher, avec le nombre gagné.
4. **Trois adresses, trois rôles** (`src/domain/recommend.ts`) :

| Rôle | Choix | Raisons affichées, tirées de la fiche |
|---|---|---|
| **La plus simple** | Proche d'abord, puis ouverte pour longtemps, puis petit prix | Distance, heure de fermeture, prix |
| **La découverte** | Une cuisine différente des deux autres et de tes adresses gardées ou vues | « Coréenne : la seule de ta sélection » |
| **La belle adresse** | Coup de cœur de la rédaction, preuve halal solide, fiche complète | « Certificat halal contrôlé le 4 octobre 2026 » |

Jamais proposées ici : les adresses sponsorisées, celles dont le halal est à confirmer, celles qui sont fermées. S'il n'y a que deux bonnes réponses, l'app en montre deux. « Trois autres » continue sans répéter.

### F. Fiche

Photo plein cadre, nom, cuisine et quartier ; trois faits (ouverture, distance à vol d'oiseau, prix) ; description ; **« Et le halal ? »** : qui atteste, date, méthode, ce que ça couvre, validité ; horaires ; bon à savoir ; adresse et contact avec copie ; adresses proches dans le même esprit. « Y aller » reste en bas de l'écran, sauf fermeture temporaire, où il passe en bouton discret. Un temps de trajet n'est jamais inventé : seule l'application de navigation le calcule.

### G. Ma liste et réglages

Une liste que l'on range soi-même, au doigt par la poignée ou au clavier, gardée sur le téléphone. Retirer une adresse se défait d'un geste. Dessous, « Vues récemment », si l'historique est autorisé. Réglages : thème, taille du texte, animations, historique, effacement des données, aide, et de quoi simuler l'heure, la position et le réseau pour la démonstration.

### H. Signaler, proposer

Motif, source (obligatoire pour l'information halal), détail. Rien n'est publié : la proposition part dans la file du back-office.

## 4. États

| État | Où | Comportement |
|---|---|---|
| Attente | Position | Le bouton touché montre l'attente (« On te cherche ») |
| Attente | Photos | Couleur moyenne de l'image, puis fondu ; à l'ouverture d'une fiche, la vignette sert de relais |
| Vide | Zone sans adresse, filtres trop serrés, liste vide | Ce qui manque et l'action possible |
| Hors ligne | Global | Bandeau « dernières adresses connues, à vérifier avant de partir » ; les résultats restent |
| Carte en échec | Carte | « La carte ne se charge pas. Les adresses restent là, en liste. » |
| Fermée, déménagée, inconnue | Lien partagé | Explication et adresses de remplacement |

Les données sont locales dans le prototype : **il n'y a pas encore d'attente réseau pour la recherche**, à concevoir avec l'API.

## 5. Comportements précis

### 5.1 Sélection

Une seule source (`selectedId`) et un seul ordre, celui du classement. La carte ne se déplace que si l'épingle sort de la zone visible. Ouvrir une fiche depuis la liste déplace la sélection : au retour, l'épingle est la bonne.

### 5.2 Retour

Le bouton retour du téléphone ferme dans l'ordre : feuille, fiche, trois adresses, liste (`src/app/back.ts`). Fermer une fiche retrouve cadrage, zoom, filtres et sélection à l'identique (recette, cas 8). Une fiche ouverte par lien se ferme sur la carte, sans quitter l'app (cas 17).

### 5.3 Liens profonds

| Situation | Comportement |
|---|---|
| Application installée | Lien universel iOS (`apple-app-site-association`) / App Link Android (`assetlinks.json`) sur `https://yallayum.app/r/<slug>` : ouverture directe de la fiche, résolution identique au serveur (fiche, renommée, déménagée, fermée, indisponible). |
| Non installée | Page web de la fiche, rendue côté serveur, complète et utilisable (adresse, horaires, info halal, itinéraire), avec bannière d'installation. |
| Après installation (différé) | Android : Play Install Referrer transmet le slug. iOS : pas de méthode fiable sans prise d'empreinte de l'appareil, que l'on refuse ; la page web reste la destination, l'application ouvre sur la ville de la fiche. |
| Prototype | `#r-<slug>` dans l'adresse. |

## 6. Micro-interactions

Durées et courbes : [02](02-marque-et-direction.md) § 3.7.

| Moment | Ce qui bouge | Mouvement réduit |
|---|---|---|
| Ouvrir une fiche | La photo touchée grandit jusqu'à l'en-tête, le texte arrive ensuite | Fondu |
| Fermer une fiche | Chemin inverse, ou tirer vers le bas | Disparition directe |
| Trois adresses | Trois cartes distribuées, légèrement inclinées, puis posées | Fondu |
| Changer un filtre | Les chiffres roulent, la jauge glisse | Valeur directe |
| Garder une adresse | Le cœur se remplit avec un léger rebond, vibration courte | Changement direct |
| Copier l'adresse | « Copier » devient « Copié », coche dessinée | Changement direct |
| Ranger la liste | La ligne se soulève, les autres s'écartent | Déplacement direct |
| Interrupteur | Le bouton s'étire sous le doigt, puis traverse | Changement direct |

## 7. Variantes iOS et Android

| Sujet | iOS | Android |
|---|---|---|
| Retour | Balayage depuis le bord gauche ferme la fiche | Retour système : feuille modale → fiche → recherche → onglet |
| Feuilles | Hauteurs façon `UISheetPresentationController` | `BottomSheetBehavior` Material 3 |
| Onglets | Libellés fixes, visionneuse de grand contenu au toucher long | Barre de navigation Material, même ordre |
| Partage | Feuille de partage iOS | Intent de partage |
| Taille de texte | Dynamic Type jusqu'à AX5 | Échelle de police jusqu'à 200 % |
| Itinéraire | Plans proposé en premier par défaut | Google Maps proposé en premier par défaut |
| Lien profond | Universal Links | App Links vérifiés |

## 8. Composants (`src/app/ui`, `src/app/screens`)

| Composant | Variantes et états |
|---|---|
| Bouton | principal, cyan, discret, texte ; appui, attente, désactivé |
| Bouton rond, cœur, copie, interrupteur | normal, actif, appui |
| Puce, segments, choix unique | normal, actif ; avec photo, avec croix |
| Barre de recherche | invite, recherche comprise, compteur de filtres |
| Épingle, grappe, épingle-photo, position | ouverte, fermée, sélectionnée |
| Carte de carrousel, ligne, carte de choix, mini-carte | normale, sponsorisée, sélectionnée |
| Preuve halal | quatre niveaux, courte ou détaillée |
| Feuille | hauteur du contenu ou haute ; se tire pour fermer |
| Message, bandeau, état vide | avec ou sans action |

## 9. Accessibilité

| Exigence | Dans l'app | Reste à faire |
|---|---|---|
| Texte à 200 % | Testé sur 360 px : aucun débordement, « Trouve-moi 3 adresses » et « Y aller » restent visibles (cas 16) | Dynamic Type sur appareil |
| Contrastes | Calculés ([02](02-marque-et-direction.md) § 3.2) | En plein soleil |
| Couleur seule | Évitée : forme et mot pour le halal, texte pour l'ouverture | — |
| Mouvement et transparence réduits | Réglages du téléphone respectés, réglage propre à l'app en plus | — |
| Cibles | 44 px au moins | Vérifier 48 dp sur Android |
| Clavier | Focus visible, piégé dans les feuilles et rendu à la fermeture, Échap ferme, liste rangeable aux flèches | Clavier physique sur tablette |
| Lecteur d'écran | Chaque bouton nommé (cas 16), résultats annoncés, équivalent en liste de la carte | **VoiceOver et TalkBack de bout en bout, non testés** |

## Décisions à prendre

1. Ouvrir directement l'application de navigation mémorisée, sans feuille de choix.
2. Rayon par défaut de « On mange où ? » : 2 km dans une grande ville, sans doute plus ailleurs.
3. Faut-il montrer la note d'un tiers (Google) sur la fiche ? L'app n'en affiche aucune aujourd'hui, faute de source autorisée.
4. Liens différés sur iOS : accepter que la page web soit la destination, sans prise d'empreinte (recommandé).
