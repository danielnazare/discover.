# discover.

Un site de découverte musicale qui ne diffuse **que** des artistes peu écoutés ou jamais mis
en avant, sous licence libre.

Le point final fait partie du nom. Le dossier et le package s'appellent `discover` parce
qu'un point final casse npm et git.

## État actuel

- modèle de données complet (`src/lib/types.ts`)
- couche d'accès au catalogue, pilotable (`src/lib/catalog/`)
- player audio persistant entre les routes (`src/lib/player/`, `src/components/player/`)
- **identité Figma intégrée** : `preloader`, `website.home`, `website.playing`,
  `website.artistepage`, plus le player `player:fixed` (variantes transport et
  compacte) et la `nav`
- les pages artistes s'atteignent depuis la légende du player, quel que soit
  l'écran, dès qu'un morceau tourne
- la liste `/artistes` reste au style provisoire d'avant l'identité : aucune
  frame ne la décrit, et rien n'y mène encore
- 70 tests sur le player, le catalogue, les couleurs de surface, la courbe
  d'animation, la géométrie de la galerie (boucle, roulette, recentrage) et la
  mise en colonnes

## Commandes

```bash
npm run dev         # serveur de dev
npm test            # vitest
npm run typecheck   # tsc --noEmit
npm run lint
npm run build
npm run seed:audio  # régénère les fichiers audio de test (nécessite ffmpeg)
npm run colors      # ré-extrait les couleurs depuis les portraits (nécessite Pillow)
```

## Trois décisions structurantes

### 1. Le catalogue passe par un driver, jamais par un import direct

Les pages importent `catalog` depuis `@/lib/catalog` et rien d'autre. Aujourd'hui il est
adossé à des fichiers (`src/data/seed.ts`) ; demain à une base. Le jour où Supabase arrive,
seul `src/lib/catalog/index.ts` change — aucun composant n'est touché.

Toutes les méthodes sont déjà `async` alors que la lecture est synchrone en mémoire :
c'est précisément ce qui rend la bascule invisible.

### 2. Le modèle anticipe l'auto-publication par les artistes

La curation est manuelle pour l'instant, mais chaque entité publiable porte déjà
`ownerId`, `status` et `source`. Une ligne auto-publiée ne différera d'une ligne curatée
que par ces trois champs — pas de migration du côté lecture quand l'inscription arrivera.

### 3. Le plafond de découverte est une règle éditoriale, pas un réglage

`DISCOVERY_LISTENER_CEILING` (5 000 auditeurs estimés) dans `src/lib/catalog/driver.ts` :
au-dessus, un artiste sort des surfaces de mise en avant. Sa page reste accessible — on
arrête juste de le pousser. Relever ce seuil, c'est changer la mission du site.

Les compteurs d'auditeurs sont volontairement affichés de façon vague (`formatListeners`) :
une précision au chiffre inviterait à comparer les artistes entre eux, ce qui est
exactement l'inverse du but.

## L'identité tient sur un seul mécanisme

Les cartes d'artistes sont en `mix-blend-luminosity` par-dessus le fond de page.
Conséquence : elles sont en noir et blanc sur le fond neutre `#E8E8E8`, et
deviennent automatiquement un duotone de **n'importe quelle** couleur qu'on
inonde derrière. La carte en lecture, elle, perd son blend et devient le seul
élément en vraie couleur à l'écran.

**Le survol fait la même chose**, sur n'importe quelle carte : la photo revient en
couleur, comme un aperçu de ce que la lancer ferait à toute la page. Y compris
pendant la lecture — deux cartes sont alors en vraie couleur, celle qui joue et
celle qu'on survole. C'était d'abord réservé à la galerie au repos, au motif que la
couleur appartient à la carte en lecture ; ça se lit mieux ainsi, l'aperçu est aussi
utile pendant l'écoute et le priver rendait la rangée figée dès qu'un morceau
démarrait. Le basculement est instantané, parce que `mix-blend-mode`
n'est pas une propriété animable — le faire fondre imposerait d'empiler une seconde
copie de chaque image, et le blend doit rester sur la carte elle-même pour se
teinter contre la page et non contre son propre fond.

**Une photo en noir et blanc est un choix d'artiste, pas un défaut**, et le site le
respecte : sa carte reste monochrome au survol comme en lecture, et la page
s'inonde d'un gris tiré de sa propre luminosité plutôt que d'une teinte inventée.
Le résultat est une page entièrement monochrome — cohérente, et fidèle à l'œuvre.
Le distinguo visuel vient alors de l'arche et du recentrage, pas de la couleur.

Le survol agrandit aussi la carte (`scale: 1.10`, l'appui redescend à 1.04 —
au-dessus de 1 pour ne pas repartir trop loin en arrière). C'est un `scale` et non
une largeur : un transform ne touche pas la mise en page, donc les voisines ne
bougent pas et — surtout — la largeur d'une copie reste constante, ce qui est
l'invariant dont dépend la boucle infinie. À 1.10 une carte au repos déborde de 9px
de chaque côté dans un gap de 16px : elle se détache sans jamais toucher sa voisine.
Vérifié au pixel que ce transform ne casse pas le blend.

## Le menu

Un panneau de verre épinglé en haut à droite, ouvert par le hamburger — qui laisse
alors sa place à `[close]`, comme dans la maquette.

Géométrie relevée, pas estimée : 424 × 530, et le bas est un **demi-cercle
parfait** — centre (1228, 318), rayon 212, soit exactement la moitié de la largeur.
Les points échantillonnés le long de la courbe collent à ce cercle au pixel près.
Les cinq entrées sont centrées sur x = 1228, c'est-à-dire à la fois le centre du
panneau et celui du cercle.

Le remplissage est la trouvaille : **la couleur de la page elle-même à 85 %**
(alphas résolus depuis la maquette : 0,85 / 0,88 / 0,90 / 0,79 / 0,86). C'est
pourquoi le panneau est presque invisible sur le fond plat et ne se révèle qu'en
recouvrant les cartes. Comme il puise dans `--dc-surface`, il suit aussi la couleur
de l'artiste écouté.

Un piège corrigé : `outline-none` de Tailwind **perd** contre la règle
`:focus-visible` globale, qui n'est pas dans une layer. Déplacer le focus sur le
panneau à l'ouverture dessinait donc un cadre noir de 2px tout autour. D'où
l'attribut `[data-focus-silent]`, de spécificité supérieure.

**Les entrées `Profile`, `Account`, `Settings` et `Sign out` sont inertes** : ce
sont des fonctions de compte, et il n'y a pas encore d'authentification. Elles sont
rendues exactement comme dessinées mais marquées `aria-disabled` plutôt que
pointées vers des pages qui n'existent pas. Seul `Discoveries` navigue — vers la
galerie, où la maquette le montre justement actif.

## Le liquid glass

La matière derrière le curseur de lecture, le pill du player et les boutons de la
page artiste. Une seule définition, `.dc-glass` dans `globals.css`.

Elle est **relevée sur tes rendus Figma**, pas approximée : en échantillonnant les
pixels de part et d'autre de chaque bord, le liseré mesure +25/255 en haut, +18 en
bas et seulement +5 sur les flancs. Ce n'est donc pas un contour uniforme mais une
lumière venant du dessus avec un rebond par en dessous — c'est ce que reproduit le
dégradé. Les alphas sont résolus depuis ces mesures (un pixel de liseré vaut
`corps + (255 − corps) × alpha`), pas choisis à vue : un premier essai mesurait
exactement deux fois trop clair.

Aucune ombre portée : sur tes rendus le fond est intact jusqu'au bord, en ajouter
une aurait été une invention.

Deux pièges rencontrés :

- Le liseré est obtenu par différence de masques `content-box` / `border-box`.
  C'est le seul moyen de confiner un **dégradé** à une bande d'1px qui suit le
  `border-radius` — une bordure ne peut pas porter de dégradé, et un
  `box-shadow: inset` ne peut pas varier autour de la forme.
- Écrire `backdrop-filter` **et** `-webkit-backdrop-filter` faisait fusionner les
  deux par Lightning CSS, qui n'émettait alors que la version préfixée — que
  Chrome actuel ne reconnaît plus. Le flou ne faisait silencieusement rien. On
  n'écrit donc que la propriété standard et on laisse le build préfixer.

Valeur non mesurable : l'intensité du flou (14px). Tes rendus sont des images
plates sur fonds unis, il n'y avait rien derrière dont observer la diffusion.

**Chaque artiste porte sa propre couleur** (`Artist.surface`) : la lancer inonde
la page, et tout le reste suit. Changer d'artiste = changer **une** variable CSS.
C'est ce que fait `src/components/SurfaceFlood.tsx`.

### La couleur est extraite de la photo

Elle n'est pas choisie : `scripts/extract-surface-colors.py` (`npm run colors`) la
lit dans le portrait de l'artiste et écrit `src/data/surface-colors.json`.

Deux décisions qui rendent le résultat utilisable, parce que la couleur dominante
brute d'une photo est presque toujours un gris boueux ou un blanc brûlé :

- Les pixels sont pondérés par leur **chroma au carré**, pour que la masse
  achromatique d'une photo n'écrase pas le seul accent saturé qui lui donne son
  caractère. Les tons moyens comptent plus que les noirs et les blancs, qui
  relèvent surtout de l'exposition.
- **Seule la teinte survit.** Luminosité et chroma sont ensuite replacées dans le
  registre mesuré sur tes deux surfaces (L 0.29–0.44, C 0.05–0.095), ce qui
  garantit que l'encre claire reste lisible sur *toutes* les couleurs — chose
  qu'une extraction brute ne peut pas promettre.

Le JSON note comment chaque couleur a été obtenue : `accent` (lue sur une zone
saturée de l'image) ou `monochrome` (l'œuvre est en noir et blanc, la surface est
donc un gris neutre à sa luminosité). Actuellement **34 accents, 6 monochromes** :
le jeu de test contient volontairement des portraits N&B pour que ce cas soit
visible et testé.

Un test vérifie que les surfaces `monochrome` sont réellement neutres (écart RVB
≤ 12) : une teinte saturée y contredirait l'image affichée à l'écran.

L'encre (claire ou sombre) est aussi **calculée**, depuis la luminance
(`inkFor` dans `src/lib/surface.ts`) : avec une couleur par artiste, il y aurait
des dizaines d'occasions de se tromper à la main.

Deux pièges qui ont dicté l'implémentation :

- `mix-blend-mode` ne se mélange qu'au sein du contexte d'empilement le plus
  proche. Un `transform` ou un `opacity` sur un parent isole le groupe et casse
  l'effet en silence. C'est pourquoi la galerie porte elle-même
  `bg-surface` et qu'aucun ancêtre ne centre par `transform`.
- Le pill du player n'est **pas** dans le flood : ses icônes restent `#222` sur
  toutes les couleurs, parce qu'elles sont posées sur un voile clair et non sur
  la page. Seule la légende en dessous suit l'encre. C'est bien ce que dit la
  maquette, vérifié au pixel.

L'arche est prise au littéral : 520px de haut au centre, puis 440, 400, 360 en
s'éloignant, à ratio 1:2 constant et 16px d'écart (`CARD_SIZES` dans
`ArtistGallery`).

La couleur suit une précédence, dans `useActiveSurface` : **ce qui joue** d'abord,
puis **ce que la route déclare** (la page artiste s'inonde de la couleur de son
artiste dès l'arrivée, avant toute lecture), puis le neutre. La musique gagne sur
l'emplacement — lancer un morceau puis naviguer garde la page à la couleur de ce
qu'on entend.

### Le nom, lui, ne bouge pas

La maquette remplace le wordmark par le nom de la catégorie une fois qu'un morceau
joue, faisant du titre une ligne d'état. **Ce n'est pas ce que fait la nav** : elle
affiche `discover.` sur chaque page. L'idée est mise de côté, pas abandonnée — le
nom est la seule chose qui devrait rester constante pendant que tout le reste change
de couleur en dessous. `useActiveSurface()` résout toujours un `label` et
`@/lib/categories` garde les noms de section ; plus rien ne les consomme, et les
rebrancher tient en une ligne dans `Nav`.

## La galerie

La rangée défile horizontalement sur toute la liste, et **jouer une carte la
recentre**.

### Le recentrage pilote la position à l'écran, pas le scroll

Lancer un morceau redimensionne les cartes : la mise en page se décale donc
pendant toute la transition CSS. Animer `scrollLeft` en parallèle — que ce soit
avec `scrollTo({behavior:'smooth'})` ou à la main — se désynchronise de ce
décalage : appliquer une centaine de nouvelles largeurs coûte une frame longue,
si bien que les deux animations ne démarrent pas au même instant, même à courbe et
durée identiques. La rangée part alors en avant puis revient. C'était le
va-et-vient au premier clic.

La boucle actuelle lit donc à chaque frame **où la carte est réellement** et
corrige `scrollLeft` de l'écart. En boucle fermée : quoi que fasse la transition,
la carte suit une trajectoire lisse et atterrit pile au centre.

Deux détails : la correction continue un peu au-delà de la durée de l'arche
(`SETTLE_MS`), pour absorber les derniers pixels ; et un `setTimeout` de secours
recale la position si `requestAnimationFrame` ne tourne pas — c'est le cas d'un
onglet en arrière-plan, où sans lui la carte ne serait jamais recentrée.

La courbe partagée par l'arche, le flood et le scroll est définie une seule fois
dans `src/lib/easing.ts` (`cubic-bezier(0.22,1,0.36,1)`, évaluée en JS par
Newton-Raphson avec repli par bissection), pour qu'elles ne puissent pas diverger.

Le rond translucide avec le triangle **est le curseur de la souris**, pas un bouton
posé sur la carte : le pointeur est masqué (`cursor: none`) sur les cartes et
l'élément suit la souris. Il passe en pause au survol de la carte en lecture, et
se contracte à l'appui — le clic doit se voir alors que le pointeur est caché. Il
n'existe que sur pointeur fin — au toucher on tape la carte directement, et au
clavier c'est l'anneau de focus qui sert.

**La molette verticale fait défiler la rangée horizontalement.** Le listener est
posé à la main avec `{ passive: false }` : celui de React est passif, donc son
`preventDefault` est ignoré et la page défilerait *en plus* de la rangée. Les
deltas horizontaux (pavé tactile) sont laissés tranquilles.

### La roulette d'ouverture

À l'arrivée, la rangée part en roulette et s'immobilise avec une carte **exactement
centrée**. L'artiste sur lequel elle tombe est tiré au hasard, volontairement :
le site existe pour que personne ne choisisse à votre place, et un atterrissage
fixe ferait du même artiste la page d'accueil de tout le monde.

- Décélération quintique (`1 - (1-t)⁵`) sur 2,6 s : ça part vite puis freine
  longtemps, comme une roue qui perd son élan — pas comme un panneau qui glisse.
- La cible est calculée avec `centreOffsetOf(count, -1, landing)`, donc à largeurs
  de repos : rien ne joue encore, il n'y a pas d'arche. Vérifié en vrai, l'écart au
  centre du viewport est de **0 px**.
- Le bouclage est suspendu pendant l'animation, puis la position est repliée dans
  la copie du milieu (`middleCopyOffset`) — un décalage d'une période entière,
  donc invisible.
- `prefers-reduced-motion` saute directement à l'atterrissage.

Elle ne se déclenche qu'à l'arrivée et seulement si rien ne joue : revenir sur la
galerie avec de la musique en cours relève du recentrage, qui met en avant la carte
*écoutée*.

Le départ est synchronisé avec le preloader via `src/lib/intro.ts` (la roulette
part quand l'écran commence à s'effacer, pour que les deux mouvements se
chevauchent). Piège rencontré : `useSyncExternalStore` renvoie `false` pendant
l'hydratation *par construction*, si bien qu'un premier jet signalait « prêt »
immédiatement et la roulette se jouait **derrière** l'overlay, invisible. L'effet
lit donc directement `shouldRunSnapshot()` — un effet ne tourne que côté client.

### La rangée est sans fin

Le catalogue est rendu trois fois de suite, et la position de scroll est
téléportée d'exactement **une période** dès qu'elle sort de la bande centrale.
Comme les copies sont identiques, le saut est invisible : il n'y a ni premier ni
dernier artiste.

Tout repose sur un invariant, testé : **la période ne dépend pas de la carte
jouée**. L'arche ne fait que permuter lesquelles sont larges, donc la largeur
d'une copie est constante — sinon la téléportation ferait sauter la rangée.

Deux conséquences dans `src/components/gallery/layout.ts` :

- La distance qui pilote l'arche est **circulaire** (`ringDistance`) : la carte
  qui précède la première est aussi celle qui suit la dernière, ce qui fait
  continuer l'arche à travers la couture au lieu de l'aplatir là.
- **Aucun padding de bord.** Un padding d'un seul côté casserait la périodicité
  dont dépend la téléportation ; seul le gap uniforme sépare les cartes.

Le recentrage vise la copie **la plus proche** pour ne jamais traverser la rangée
dans le mauvais sens, et la téléportation est suspendue pendant l'animation puis
renormalise. Le bouclage se désactive tout seul si une copie devient moins large
que la fenêtre — sinon on verrait les doublons côte à côte.

Les 70 cartes clonées sont `aria-hidden` et hors ordre de tabulation : le
catalogue est annoncé une fois, pas trois.

## Le player a deux états

### Quatre états

D'après la planche d'évolutions :

| état | contenu | largeur |
|---|---|---|
| `paused` | transport seul, icône play | 240 |
| `playing` | pochette · transport · volume, barre de progression dessous | 348 |
| `scrubbing` | timecodes de part et d'autre, transport flouté en retrait | 268 |
| `mini` | la vague seule | 112 |

**Lecture de la planche, à valider** : les états ne sont pas nommés. Le premier pill
montre une icône **play** et rien d'autre, le second une icône **pause** plus
pochette, volume et progression — j'en déduis que la différence est la lecture, pas
la taille. Le troisième (timecodes, contrôles floutés) est lu comme l'état de
**scrub**, celui où l'on tire la barre.

La barre de progression est un `input[type=range]` au pouce masqué : le dessin n'en
a pas, mais on garde le clavier, les lecteurs d'écran et le glisser sans les
réécrire. Le relâchement est écouté sur `window`, pas sur le contrôle — lâcher en
dehors du pill doit aussi terminer le scrub.

Deux dessins de ma main, faute d'assets : l'icône **volume** (absente du fichier
Figma) et l'icône **pause**, toutes deux tracées dans la famille Iconly.

Un piège : les timecodes sortaient blancs. `text-ink` était posé sur le conteneur
extérieur, où la variable se résout contre l'encre de la page ; l'héritage transmet
la **couleur résolue**, pas la variable. Il faut donc reposer `text-ink` à
l'intérieur du pill, qui redéfinit `--dc-ink`.

### Quand le pill se réduit

Le transport est l'état de repos. La forme réduite de 112px n'apparaît que
si les **trois** conditions tiennent :

1. quelque chose joue vraiment — une lecture en pause a besoin de ses contrôles
   visibles ;
2. la route n'est pas la vue d'écoute (la galerie garde son transport, ce que
   montre `website.playing`, alors que `website.artistepage` montre le pill
   réduit) ;
3. le player a été laissé tranquille un moment (3,5 s).

Le survol ou le focus ramène le transport immédiatement.

La vue d'écoute est **déclarée par la vue** (`DeclareListeningView`) plutôt que
devinée depuis l'URL : ajouter une autre surface d'écoute plus tard sera une ligne
dans cette vue, pas une liste de routes qui grossit dans le player.

Détail d'implémentation qui vaut d'être connu : le pill est **remonté** via une
`key` sur `${track.id}:${playing}`. C'est ce qui remet le compte à rebours à zéro
au changement de morceau ou de lecture sans jamais appeler `setState` depuis un
effet — seul le minuteur peut réduire le pill, tout le reste est dérivé.

### La vague réagit au son

Elle n'est pas une animation décorative : `src/lib/player/analyser.ts` branche un
`AnalyserNode` sur l'unique `<audio>`, et `AudioWave` redessine le tracé à chaque
frame depuis le spectre. Le dégradé, le liseré et le grain de la maquette sont
conservés — **seule la forme** change. À l'arrêt, elle revient exactement au tracé
que tu as dessiné.

Le point délicat, et la raison des précautions dans ce fichier :
`createMediaElementSource` **détourne** la sortie de l'élément. À partir de cet
appel, l'audio est muet si le graphe n'atteint pas `destination` **et** si le
contexte n'est pas `running`. D'où :

- le graphe est construit au premier `play` (le seul moment où un `AudioContext`
  a le droit de démarrer, puisque c'est un geste utilisateur) ;
- `resume()` est appelé à **chaque** lecture, pas seulement la première — un
  contexte suspendu par un onglet en arrière-plan signifierait le silence ;
- si quoi que ce soit échoue, on laisse l'élément tranquille et la vague reste au
  repos. Perdre une animation est acceptable, perdre le son ne l'est pas.

Le tracé est écrit directement dans le DOM depuis la boucle `requestAnimationFrame` :
passer par un état React voudrait dire une réconciliation par frame pour de la
pure décoration.

**Ce que tu verras avec l'audio de test :** une falaise, pas une vague. Les
placeholders sont des sinusoïdes pures — une seule raie spectrale, donc de
l'énergie tout à gauche et le silence à droite. C'est le comportement correct ; de
la vraie musique remplira la largeur. Si tu préfères une lecture plus ondulante,
l'alternative est le signal temporel plutôt que le spectre — dis-le.

## Player

Un seul `<audio>` dans toute l'application, monté dans le layout racine par `AudioEngine`,
donc hors de l'arbre de routes : la navigation ne le démonte jamais et la lecture survit
aux changements de page.

Le store zustand porte **l'intention** (quoi jouer, où se placer), `AudioEngine` réconcilie
l'état réel du navigateur et le rapporte. Aucun composant ne possède son propre élément
audio.

La légende est aussi la porte d'entrée des pages artistes : le nom mène à
`/artistes/[slug]`. C'est le seul chemin vers ces pages, et il tient parce que le player
survit à la navigation — on part écouter, on arrive sur la page, la musique continue.

### Le glyphe « Songs wave » danse, sans runtime Lottie

Ce qui joue est marqué par le glyphe à cinq barres, animé — export Lottie Iconly, 512×512,
60 fps, 90 images. Plutôt que d'embarquer `lottie-web` (un quart de mégaoctet pour animer
une icône de 32px), les courbes ont été échantillonnées image par image et simplifiées au
plus petit nombre de paliers restant à moins de 6 % de l'original. Cette tolérance vaut
moins d'un pixel sur une barre de 26px, et transforme 250 Ko de bibliothèque en 3 Ko de CSS
(`dc-wave-1` à `dc-wave-5`, plus `dc-wave-squash` pour l'écrasement horizontal du groupe).

**Seules les 63 premières images sur 90 sont utilisées.** L'export est un *one-shot* : il
danse, puis revient au neutre et s'y tient. Mesuré, le mouvement s'effondre après l'image 63
— le dernier tiers ne porte pas 2 % du déplacement total — donc boucler le tout rejoue un
temps mort à chaque cycle, et c'est ça qui se lit comme une animation qui s'arrête et
redémarre au lieu de tourner. Coupée à 63, elle est continue : mesuré à l'écran, zéro
échantillon immobile sur 2,5 cycles.

Chaque courbe se referme donc exactement sur la pose qu'elle ouvre, à 1. C'est la même pose
que le glyphe tient quand rien ne joue — la boucle est sans couture *et* la pause retombe sur
l'image de départ.

**Et chaque barre tourne sur son propre tempo.** Supprimer le temps mort rendait le mouvement
continu, mais le *motif* revenait à l'identique toutes les 1,05 s, ce que l'œil lit comme une
boucle même quand le raccord est invisible ; aucune animation CSS unique ne peut l'éviter.
Cinq durées sans facteur commun règlent ça — 890, 970, 1050, 1170 et 1310 ms se remettent en
phase au bout de leur PPCM, de l'ordre de la journée. Mesuré à l'écran sur 12 s : l'ensemble
ne repasse jamais par une pose déjà vue (la paire la plus semblable reste à 0,07 de distance,
là où deux poses identiques donneraient 0).

Le prix, c'est la chorégraphie : le Lottie cale ses barres les unes sur les autres, et elles
dérivent désormais. Ça vaut le coup — un égaliseur qui se répète visiblement se lit comme
cassé, alors qu'un égaliseur dont les barres dérivent se lit comme réagissant à la musique.
Les durées sont écrites sur chaque règle plutôt que partagées par une variable : tout le
mécanisme tient à ce qu'elles diffèrent, et un réglage unique inviterait à les réunifier.

Trois détails qui cassent si on y touche : le timing est `linear` parce que l'accélération est
déjà cuite dans les paliers — une courbe ici lisserait une courbe déjà lissée ;
`transform-box: fill-box` est ce qui fait que chaque barre s'étire autour de son propre
milieu, sans quoi elles pousseraient toutes vers le bas hors du glyphe ; et la `transition`
sur les barres n'est **pas** portée par `.dc-wave-bars`, parce qu'elle sert au moment où
cette classe est retirée — c'est elle qui transforme le retour au repos en glissade plutôt
qu'en claquement.

Les barres portent une classe explicite plutôt qu'un `:nth-child` : les tracés sont dans
l'ordre du dessin exporté — le centre, puis vers l'extérieur en alternance — alors que les
courbes sont numérotées de gauche à droite. La correspondance est écrite sur chaque tracé
au lieu d'être cachée dans un index de sélecteur.

### Le passage de la carte à la bannière, en quatre temps

Cliquer le nom de l'artiste ne coupe pas d'un écran à l'autre :

1. **la rangée se vide** — les autres cartes s'effacent, la plus lointaine en premier, si bien
   que l'écran se resserre depuis les bords vers celle qui joue ;
2. **le pill tombe** — il garde sa largeur et descend à la hauteur de la bannière
   (260×520 → 260×300), seul au centre, sans rien pour le concurrencer ;
3. **la bannière s'ouvre** depuis exactement cette boîte vers la pleine largeur ;
4. **le contenu arrive**, pendant qu'elle finit de s'ouvrir.

Les temps se chevauchent : chacun démarre pendant que le précédent finit, pour que l'ensemble
se lise comme un seul mouvement et non comme une file d'animations. Les deux côtés
s'accordent sur un même rectangle — la coupe tombe entre deux formes identiques, et l'œil lit
un seul objet qui continue.

Rien ne s'efface sur place : une carte qui part **descend et rétrécit**, une section qui
arrive **monte**. Un élément qui ne fait que changer d'opacité se lit comme un défaut de
rendu ; un élément qui bouge se lit comme une intention.

**Tout est mû par des ressorts, pas par des courbes de Bézier** (`spring()` dans
`src/lib/easing.ts`). Un `cubic-bezier` ne peut pas dépasser son point d'arrivée, donc rien
de ce qu'il anime ne porte d'élan — ça arrive et ça s'arrête. `linear()` accepte une liste
de points arbitraire : un vrai oscillateur amorti est donc intégré au chargement du module et
remis à CSS comme un simple easing, sans bibliothèque d'animation et sans JavaScript sur le
chemin des frames.

**Et chaque mouvement se fait en deux temps** : il tire d'abord dans le mauvais sens, puis
part (`springAnticipate`). Un mouvement qui démarre à la vitesse de sa destination se lit
comme instantané quelle que soit sa durée — l'œil n'a rien à anticiper. Mesuré sur le pill :
520px → **550px** (il s'étire vers le haut) → chute → il se pose sur 300 avec un léger
dépassement. C'est le plus vieux truc de l'animation et il ne coûte rien ici, puisque tout
tient encore dans une seule fonction d'easing sur une seule transition.

Un détail qui se révèle utile : sur les propriétés qui écrêtent, le contre-mouvement devient
une pause. Une opacité qui va de 1 à 0 tire *au-dessus* de 1, que le navigateur ramène à 1 —
la carte tient donc un temps avant de partir, ce qui est le même geste.

Chaque ressort **porte sa propre durée**, et les appelants l'utilisent au lieu d'un chiffre
rond : la durée d'un ressort est un résultat de sa physique, pas un paramètre, et associer
une courbe de ressort à une durée qui n'en vient pas est précisément ce qui fait qu'un
ressort a l'air faux.

Ce n'est **pas** l'API View Transitions, et pas par méconnaissance : elle a été branchée
d'abord et le mécanisme marche, mais la carte vit dans une rangée à défilement horizontal, et
le navigateur place son instantané à `-scrollLeft` au lieu de sa position à l'écran — mesuré
à 6470px hors champ, exactement l'offset du scroller. Tous les contournements passent par un
élément fantôme dupliqué par-dessus la galerie. Deux animations franches qui s'accordent sur
une forme n'en ont pas besoin — et elles donnent au mouvement ses deux temps, hauteur puis
largeur, là où un morph les interpole en une seule diagonale.

Deux détails : la navigation est retenue le temps du premier temps (sans ça la galerie se
démonte instantanément et il n'y a rien à replier), et `BannerReveal` lit le store **une
seule fois au premier rendu** plutôt que de s'y abonner — un passage de relais est un fait
sur la façon dont la page a été ouverte, pas une valeur qui change pendant qu'elle est
ouverte. Arrivée par lien direct ou rechargement, il n'y a pas de carte d'où venir : la
bannière est simplement là.

### Le jeu de composants fait autorité, pas les frames de page

Il y a **deux players** dans le fichier Figma. Les frames de page (`website.playing`,
`website.artistepage`) contiennent un `player:fixed` qui instancie un composant 240×72
avec la légende flottant *sous* le pill. Le jeu de composants `player` (nœud **11:2**)
est la refonte : 368 de large, légende *dans* le pill, et un état de lecture repensé.
C'est lui qui est implémenté. Si les deux divergent, 11:2 gagne.

### L'état de survol de la barre est une feuille de verre

Variant5 ne fait pas ce à quoi il ressemble. Il ne dilue pas le transport : il pose une
frame **par-dessus**, remplie de blanc à 5 % avec un flou d'arrière-plan de 24.
Les contrôles dessous gardent toute leur force — ils paraissent doux parce qu'on les
regarde à travers du verre. Un premier passage avait lu ça comme « estomper le
transport » et lui avait appliqué `opacity: .4`, ce qui le faisait lire comme désactivé.

**La feuille couvre tout le pill, bordure comprise** (`-inset-px`). La frame la dessine en
368×80 à y=11, en retrait dans un pill de 101 — un retrait invisible *dans Figma*, où du
blanc à 5 % sur un pill uniforme ne change rien. Rendu sur une page inondée avec un vrai
flou d'arrière-plan, ce même retrait trace deux coutures horizontales et la feuille se lit
comme un panneau collé sur le player. Écart assumé aux chiffres de la frame, au service de
son intention : la feuille, c'est le pill qui givre, pas un encart posé dedans.

**Ce qui la déclenche : une colonne à la largeur de la timeline, sur toute la hauteur du
pill, après un délai.** Les trois comptent.

- **La largeur de la timeline seulement**, jamais le pill entier. Élargir au pill
  déclenchait l'état sur le volume et sur le nom de l'artiste, qui sont ailleurs.
- **Deux hauteurs.** Au repos, une bande de 20px autour du trait, et rien de plus — la
  colonne a la largeur du transport, donc une version pleine hauteur au repos se glisserait
  sous play, sous la légende et sous le lien artiste, et s'armerait dès qu'on en approche.
  Une fois l'état levé elle s'ouvre sur toute la hauteur du pill, bordure comprise
  (`-inset-y-px`, pas `inset-y-0`) : les contrôles sont dégagés à ce moment-là, donc le
  pointeur peut divaguer verticalement en travaillant la barre sans que l'état se dérobe.
- **Un délai** (250 ms) avant de basculer, sinon frôler la barre en passant dégage les
  contrôles pour rien. Plus long qu'un passage, plus court qu'une intention.

La colonne est le **premier** enfant du pill : au repos les contrôles peints après elle
prennent le pointeur, donc elle ne bloque rien. Elle ne passe au-dessus (`z-10`) qu'une fois
les contrôles partis.

### Le curseur de volume s'ouvre à droite, et l'icône ne bouge pas

Le curseur est à nous — les frames ne dessinent que l'icône. Il se déplie vers la **droite**,
dans les 80px que le pill gagne, et l'icône reste où elle est. Les deux moitiés comptent :

- **Vers la gauche**, il passait par-dessus la barre de progression : le trait s'arrête 24px
  avant l'icône et le curseur en demande 72. Les deux se lisaient comme une seule barre
  cassée.
- **Déplacer l'icône** pour faire la place était pire : elle glissait hors de sous le
  pointeur, le survol retombait, elle revenait, le pointeur était de nouveau dessus — un
  battement visible. Une cible de survol ne doit jamais se dérober à ce qu'elle sert.

**Le glyphe est dans l'encre du transport** (`#222222`) et non en noir. La frame donne
`#000000` au volume contre `#222222` au transport — 34 valeurs d'écart, recopiées telles
quelles au premier passage, qui faisaient lire le volume comme plus lourd que tout ce qui
l'entoure.

**La barre, elle, est la même que la timeline** : `Bar` sert les deux. Deux éléments empilés
plutôt qu'un dégradé, parce que `Line 1` et `Line 2` portent un bout **arrondi** — un arrêt
de dégradé laisserait un bord carré là où les deux couleurs se rencontrent. Et pas de
poignée, comme la timeline. Les deux barres passent par le même composant précisément pour
qu'elles ne puissent plus diverger : le volume était un dégradé avec une poignée ronde
jusqu'à ce qu'elles soient factorisées.

Épaisseur : celle de la timeline **active** (5px), pas celle de son repos (2px). Le curseur
de volume n'existe que pendant qu'on s'en sert — il se déplie sous le pointeur et se replie
ensuite — donc le trait de repos est la mauvaise référence : c'est celui qu'on n'a pas encore
approché.

Le mécanisme du flou n'est pas reproductible tel quel : un élément portant `backdrop-filter`
établit un *backdrop root*, et le `backdrop-filter` d'un descendant ne voit que ce qui
est derrière ce root. Le pill porte déjà `.dc-glass`, donc la feuille saute tout ce qui
est peint entre les deux — le transport compris. Vérifié : passer la feuille de 24 à 72
ne change rien au rendu. Le flou est donc porté par le transport lui-même, à une valeur
calée sur le rendu de la frame (6, pas les 12 de la conversion habituelle, qui écrasent
les trois contrôles en une seule tache). L'opacité, elle, ne bouge jamais.

## À faire

Écrans et points ouverts :

- [ ] `website.catergory ?` — à trancher : c'est visuellement l'état playing, il
      reste à décider ce que la page apporte en plus.
- [x] **Les pages artistes sont atteignables : par le nom dans la légende du
      player.** Le chemin passe par la lecture — tu écoutes quelqu'un, son nom est
      déjà sous le pill, il est cliquable. Ni la carte de la galerie (c'est une
      cible de lecture, pointeur remplacé par le curseur play : une seconde
      affordance dessus se battrait avec le dessin) ni la nav (la maquette n'y met
      que le logo, le libellé, `[join now]` et le hamburger). Survoler la légende
      compte comme de l'attention sur le player, sinon le minuteur d'inactivité
      ferait disparaître le lien sous le pointeur en route vers lui. Sur la page de
      l'artiste en cours le nom redevient du texte simple.
- [ ] **`/artistes` (l'index) reste inatteignable.** Le menu ne mène qu'à des
      entrées de compte, et rien ne pointe vers la liste. À trancher en même temps
      que sa refonte ci-dessous — une liste qui jure avec le reste ne gagne pas à
      être exposée tout de suite.
- [ ] Redessiner `/artistes` : aucune frame ne la couvre, elle jure avec le reste.
- [ ] La lecture ne survit pas à un rechargement complet (la file est en mémoire).
      Elle survit bien à la navigation client. À persister si tu veux qu'un
      rafraîchissement reprenne où on en était.
- [x] ~~L'icône **pause** n'existe pas dans le fichier Figma.~~ Faux : elle est
      dans le jeu de composants `player` (11:2), avec le volume. Les deux étaient
      dessinés à la main, ils portent maintenant la géométrie réelle. La seule
      icône encore inventée est le volume **coupé**, que le fichier ne dessine pas.
- [ ] Le rattachement des artistes aux catégories (`artists` / `feminin`) est
      arbitraire, faute d'indication dans la maquette. Sans conséquence pour
      l'instant : plus rien n'affiche la catégorie depuis que le wordmark est fixe.
      À trancher en même temps que le titre-ligne-d'état.
- [ ] Les morceaux n'ont pas d'artwork propre : une piste d'album prend la
      pochette de sa sortie, un single le portrait de l'artiste. À trancher si
      les morceaux doivent porter leur propre visuel.

Contenu et infra :

- [ ] Remplacer `src/data/seed.ts` par de la vraie curation. **Les cinq artistes sont
      fictifs**, l'audio de `public/audio/` n'est que des sinusoïdes, et les portraits
      de `public/artists/` sont les photos de calage de la maquette — des personnes
      réelles qui n'ont rien à voir avec ces artistes inventés.
- [ ] **Supprimer `src/data/seed-test.ts`** avant toute mise en ligne : 30 artistes
      inventés dont le seul rôle est de donner assez de cartes pour tester le scroll
      horizontal et assez de couleurs pour voir le flood changer. Les portraits sont
      des recadrages des six mêmes photos. Se retire en enlevant les deux `spread`
      en tête de `src/lib/catalog/local.ts`.
- [ ] Les photos N&B sont pleinement supportées (page monochrome cohérente), mais
      un artiste N&B se distingue alors uniquement par l'arche et le recentrage.
      À regarder en vrai quand la curation sera réelle.
- [ ] Extraire la couleur **à l'upload** plutôt que par un script, quand
      l'inscription artiste existera.
- [ ] La pochette pourrait primer sur le portrait pour l'extraction (tu as
      mentionné « la pochette ou la photo ») : aujourd'hui c'est le portrait, faute
      de pochettes dans les données.
- [ ] Décider du stockage réel (base + hébergement audio) avant que la curation grossisse.
- [ ] Inscription artiste : auth, upload, modération. `/rejoindre` n'est qu'une page
      d'attente.
- [ ] Responsive : la galerie est calée sur les valeurs px de la maquette 1440. Rien
      n'a été pensé en dessous.
