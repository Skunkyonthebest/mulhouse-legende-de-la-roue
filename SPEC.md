# SPEC.md — Mulhouse : La Légende de la Roue

> Spécification technique et fonctionnelle issue de la session *Grill Me*, servant de référence unique avant l'implémentation du **Goal 1** et des phases ultérieures en mode Swarm.

---

## 1. Vue d'ensemble & Piliers

- **Genre** : Action-aventure / plateforme 3D libre dans le navigateur.
- **Stack** : Vite + Three.js (JavaScript ES Modules), physique légère maison (aucun moteur physique tiers).
- **Plateformes cibles** : **PC** (clavier + souris) et **téléphone portable** (écran tactile responsive, paysage recommandé, portrait supporté).
- **Langue** : **100 % français** pour tout texte visible par le joueur.
- **Philosophie** : **Zéro chrono d'échec.** Priorité au plaisir de déplacement (*game feel*), à la verticalité (façades, toits, flèche du Temple) et à l'humour/patrimoine mulhousien.

---

## 2. Architecture & Découpage Swarm

Chaque dossier correspond à un périmètre isolé pour permettre le travail en parallèle sans conflits :

```text
├── docs/
│   ├── PITCH.md                # Brief créatif
│   └── DEVLOG.md               # Journal de bord (4-5 lignes par étape)
├── src/
│   ├── contracts.js            # Contrats, constantes, événements et structures partagées
│   ├── data/
│   │   └── patrimoine.json     # Fiches historiques Mulhouse, gags Schnockis, Flash Info
│   ├── world/                  # Mulhouse 3D, monuments, ciel crépusculaire, collisions AABB
│   ├── player/                 # Physique Bob (GROUND/AIR/WALL_CLING), caméra, inputs PC/Mobile
│   ├── entities/               # Bob + Skunk articulés, VFX slam/poussière (puis Edgar, Coco, Poppy, aliens)
│   ├── audio/                  # Bruitages procéduraux Web Audio (pas, saut, slam, bouton muet)
│   ├── ui/                     # HUD français, contrôles tactiles, Flash Info, debug F3, futur Carnet
│   └── main.js                 # Point d'entrée et orchestration uniquement (protégé hors intégration)
├── index.html
├── package.json
└── SPEC.md
```

- **Règle de câblage** : aucun module ne communique en dur hors des contrats déclarés dans `src/contracts.js`.
- **Nettoyage mémoire** : tout objet/monde/entité expose une méthode `dispose()` libérant géométries, matériaux et textures.

---

## 3. Contrats Partagés (`src/contracts.js`)

Constantes et interfaces à déclarer dès le démarrage du Goal 1 :
- `PLAYER_STATES` : `{ GROUND: 'GROUND', AIR: 'AIR', WALL_CLING: 'WALL_CLING' }`
- `WORLD_SCALE` : `1` (1 unité Three.js = 1 mètre ; hauteur de Bob = `3.5`)
- `ColliderBox` : `{ id, minX, maxX, minY, maxY, minZ, maxZ, climbable: boolean, monumentId?: string }`
- `MonumentZone` : `{ id, name, center: { x, y, z }, radius }`
- `InputState` : `{ moveX, moveZ, sprint, jumpHeld, jumpJustPressed, jumpJustReleased, slamJustPressed, lookDeltaX, lookDeltaY, isTouchMode }`
- `PlayerSnapshot` : `{ state, position, velocity, heading, wallNormal, jumpChargeRatio, isSlamming, activeMonumentId }`
- `EVENTS` : `PLAYER_JUMP`, `PLAYER_SLAM_IMPACT`, `PLAYER_WALL_ATTACH`, `MONUMENT_ENTER`, `AUDIO_TOGGLE_MUTE`

---

## 4. Contrôles & Caméra (PC + Mobile)

### PC (Clavier + Souris)
- **Déplacement** : `ZQSD` / `WASD` / flèches directionnelles.
- **Sprint** : `Shift`.
- **Saut / Saut chargé** : `Espace` (appui court = saut vif ; maintien jusqu'à `0.7 s` = saut chargé).
- **Slam / Lâcher mur** : `C` / `Ctrl` / `Clic droit` (en `AIR` = piqué lourd ; en `WALL_CLING` = se détacher).
- **Caméra** : orbitale 3e personne à la souris (*Pointer Lock* au clic sur le canvas, `Échap` pour libérer) + recentrage fluide derrière Bob en l'absence de mouvement souris.
- **Debug** : `F3` affiche/masque l'overlay technique (FPS, état, vitesse, coordonnées).

### Téléphone Portable (Tactile)
- **Détection automatique** (`pointer: coarse` / événements `touchstart`), avec `touch-action: none` et `user-select: none` sur le viewport.
- **Moitié gauche** : joystick virtuel flottant pour déplacer Bob (sprint automatique au-delà de 85 % de course du stick).
- **Moitié droite** : glisser le doigt pour orienter la caméra 3e personne.
- **Boutons pouce droit** :
  - **SAUT** (maintien = jauge de charge radiale, relâchement = saut).
  - **SLAM / LÂCHER** (contextuel selon `AIR` ou `WALL_CLING`).
- **Orientation & Perf** : responsive paysage (recommandé) et portrait ; `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))` et ombres réduites sur mobile pour préserver la fluidité.

---

## 5. Physique & *Game Feel* de Bob (`src/player/`)

- **Temps** : `dt = Math.min(rawDt, 0.05)` pour exclure tout tunneling.
- **Vitesses** : course normale `~11 m/s`, sprint `~16 m/s`, escalade murale `~8 m/s`.
- **Gravité asymétrique** :
  - Montée : `-26 m/s²`
  - Descente : `-42 m/s²`
  - Piqué lourd (*Slam*) : vitesse verticale forcée à `-38 m/s` jusqu'au sol, suivie d'une onde de choc (rayon `~6 m`, micro-secousse caméra).
- **Saut chargé** :
  - Appui court (`< 0.15 s`) : hauteur `~4 m`.
  - Charge complète (`0.7 s`) : hauteur `~11 m` (permet d'atteindre directement les toits bas).
  - Confort : *coyote time* (`0.12 s`) et *jump buffering* (`0.12 s`).
- **Escalade magnétique (`WALL_CLING`)** :
  - **Automatique** dès que Bob entre en contact avec une façade verticale marquée `climbable: true` en avançant vers elle.
  - **Auto-mantle** : arrivé au sommet d'une façade, bascule fluide sur le toit.
  - **Saut mural** : `Espace` propulse Bob loin du mur et vers le haut.
  - **Caméra stable** : léger recul de la caméra en `WALL_CLING` pour la lisibilité, **sans rotation de l'horizon à 90°**.

---

## 6. Monde : Centre-ville de Mulhouse (`src/world/`)

- **Emprise Goal 1** : carte compacte et lisible d'environ **220 × 220 m**, centrée sur la **Place de la Réunion** `(0, 0, 0)`, entourée de façades basses faisant office de limites douces naturelles.
- **6 lieux emblématiques en volumes stylisés (*blockout* coloré reconnaissable) + Tramway** :
  1. **Place de la Réunion** : sol pavé, fontaine du Hallebardier au centre.
  2. **Hôtel de Ville** (bord de place) : façade rose/ocre Renaissance rhénane, double escalier couvert, blason de la **Roue rouge** en évidence.
  3. **Temple Saint-Étienne** (face à l'Hôtel de Ville) : nef + haute flèche néo-gothique (~55 m en échelle ludique, escaladable).
  4. **Tour de l'Europe** (au nord-ouest) : tour prismatique emblématique (~65 m) servant de repère visuel majeur.
  5. **Bibliothèque Grand'Rue** (à l'est) : bâtiment patrimonial aux arcades.
  6. **Musée de l'Impression sur Étoffes** (au sud) : volume classique à façade rythmée.
  7. **Axe du Tramway** : rails traversant le centre, station et rame stylisée jaune/rouge statique (en attendant le convoi du Commandant Klepto).
- **Ambiance crépusculaire** : ciel dégradé (bleu nuit au zénith, violet/orange à l'horizon), lumière directionnelle rasante chaude + lumière hémisphérique, brume légère (`FogExp2`), lampadaires regroupés en `InstancedMesh` avec halos chauds.

---

## 7. Entités, Audio & Interface

### Entités (`src/entities/`)
- **Bob & Skunk** : silhouette 3D stylisée et articulée en primitives Three.js (corps, tête/mâchoire, pattes animées selon `GROUND / AIR / WALL_CLING`, queue balancière, selle en cuir, foulard rouge flottant, Skunk gris avec lunettes d'aviateur sur la selle).
- **VFX** : anneau d'onde de choc au *slam*, particules légères de poussière/étincelles magnétiques (recyclées via pool pour 0 allocation en boucle).

### Audio (`src/audio/`)
- Synthétiseur léger **Web Audio API** (aucun fichier audio externe lourd requis pour le Goal 1) :
  - Pas rythmés de Bob, montée sonore lors de la charge du saut, impulsion de saut, « clic » magnétique en `WALL_CLING`, gros impact grave au *slam*.
  - Déblocage propre au premier clic/tap (compatibilité iOS/Android) + bouton **Muet** dans le HUD.

### Interface (`src/ui/`)
- **HUD français épuré** :
  - Nom du quartier / monument actuellement visité (transition douce).
  - Jauge de charge du saut (uniquement visible pendant la charge).
  - Rappel discret des contrôles (adapté PC ou masqué sur tactile au profit des boutons).
  - **Bandeau « Flash Info »** en bas d'écran, alimenté dynamiquement depuis `src/data/patrimoine.json`.
  - Bouton **Muet** et overlay technique **`F3`** (FPS, état physique, position).

---

## 8. Feuille de route & Critères de réussite du Goal 1

### Goal 1 — Centre de Mulhouse + Mouvements de Bob (Prochaine étape)
Critères de validation :
1. `npm run build` et `npm run dev` fonctionnent sans erreur ni warning bloquant.
2. Les 6 monuments + l'axe du Tramway sont reconnaissables au crépuscule sur une carte de ~220 × 220 m, avec draw calls maîtrisés (`InstancedMesh` pour lampadaires/détails).
3. Bob (3,5 m) + Skunk se déplacent avec fluidité : course, sprint, saut chargé, escalade automatique `WALL_CLING` sur toutes les façades, *auto-mantle* sur les toits, et *slam* avec onde de choc + bruitages Web Audio.
4. Jouable aussi bien sur **PC (ZQSD/WASD + souris)** que sur **mobile tactile** (joystick + caméra tactile + boutons Saut/Slam).
5. HUD français fonctionnel avec bandeau Flash Info branché sur `src/data/patrimoine.json` et overlay `F3`.

### Goals ultérieurs (aperçu)
- **Goal 2** : Edgar (corbeau éclaireur) + Les Schnockis (Amiral Ciboulo, Général Akak, Commandant Klepto) et leurs 3 méthodes d'enlèvement (pylônes-boucliers, bulles de lévitation, convois de mini-soucoupes).
- **Goal 3** : Alliées sur les toits (Coco & Poppy) + **Carnet de Mulhouse** (fiches historiques + interprétations absurdes des Schnockis).
- **Goal 4** : Satire politique complète (Maire, Adjoint, Conseillère Com, Ministre), polish visuel/audio et équilibrage final.
