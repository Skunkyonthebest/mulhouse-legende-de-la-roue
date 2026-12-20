## 2026-12-19 — Initialisation & Spécification (Grill Me)
- Création du brief créatif, des 4 règles Antigravity, du workflow Grill Me et de la spécification technique complète (PC + Mobile tactile).
- Fichiers créés : `docs/PITCH.md`, `docs/DEVLOG.md`, `.agent/rules/01..04`, `.agent/workflows/grill-me.md`, `SPEC.md`.
- Décisions clés : clavier/souris + contrôles tactiles mobiles, `WALL_CLING` automatique avec *auto-mantle*, blockout complet des 6 monuments dès le Goal 1, silhouette articulée Bob+Skunk, Web Audio procédural.
- Prochain point d'attention : valider `SPEC.md` avec l'utilisateur avant d'initialiser Vite/Three.js et de lancer l'implémentation du Goal 1.

## 2026-12-19 — Goal 1 : Centre de Mulhouse & Mouvements de Bob (PC + Mobile)
- Implémentation complète du Goal 1 en Vite + Three.js : Mulhouse au crépuscule (~220×220 m, 6 monuments + tramway, lampadaires/arbres en `InstancedMesh`), physique maison (`GROUND/AIR/WALL_CLING`, saut chargé, *auto-mantle*, gravité asymétrique, *slam*), Bob + Skunk articulés, VFX, audio Web Audio procédural et HUD français avec contrôles tactiles mobiles.
- Fichiers touchés : `package.json`, `vite.config.js`, `index.html`, `src/contracts.js`, `src/data/patrimoine.json`, `src/world/*`, `src/player/*`, `src/entities/*`, `src/audio/soundEngine.js`, `src/ui/*`, `src/main.js`.
- Vérification live navigateur : `npm run build` OK, rendu 3D et déplacements validés, toit de l'Hôtel de Ville symétrisé, favicon SVG ajouté et bouton `F3` rendu cliquable sur PC/mobile.
- Prochain point d'attention : lancer le Goal 2 (Edgar le corbeau + les Schnockis et leurs 3 méthodes d'enlèvement) en mode Swarm sur les dossiers isolés.

## 2026-12-19 — Goal 2 : Edgar le Corbeau & Les Schnockis (3 méthodes d'enlèvement)
- Ajout d'Edgar (vol orbital + piqué éclair via `E` / clic gauche / bouton tactile `Edgar`) et des 3 chefs Schnockis : Amiral Ciboulo (soucoupe mère + rayon tracteur + 3 pylônes-boucliers à l'Hôtel de Ville), Général Akak (fantassins + bulles de lévitation à la Bibliothèque & au Musée) et Commandant Klepto (3 mini-soucoupes à grappins sur le Tramway).
- Fichiers touchés : `src/contracts.js`, `src/player/inputManager.js`, `src/entities/edgarCompanion.js`, `src/entities/schnockisManager.js`, `src/audio/soundEngine.js`, `src/ui/hud.js`, `src/ui/touchControls.js`, `src/ui/styles.css`, `src/main.js`.
- Vérification live navigateur : zéro erreur console/404, toit symétrique de l'Hôtel de Ville validé, soucoupe/rayon/pylônes et Edgar visibles, piqué `E`, compteur `Patrimoine : X / 4`, carte culturelle Schnocki + historique et overlay `F3` opérationnels.
- Prochain point d'attention : préparer le Goal 3 (alliées Coco & Poppy sur les toits + Carnet de Mulhouse complet consultable à tout moment).

## 2026-12-19 — Ajustement Game Feel : Super Saut de Bob (~50 m)
- Réglage de la physique de saut de Bob pour atteindre ~50 m de hauteur sur un saut chargé complet (`JUMP_MAX_VELOCITY = 51.5`), ~10 m sur appui court, saut mural et piqué lourd (*slam* à `-56 m/s`) renforcés.
- Fichiers touchés : `src/player/bobController.js`.
- Vérification : `npm run build` OK (rechargement à chaud actif sur Vite).
- Prochain point d'attention : tester en jeu le survol de la Place de la Réunion et du Temple Saint-Étienne avant d'enchaîner sur le Goal 3.

## 2026-12-19 — Goal 3 : Alliées sur les toits (Coco & Poppy) & Carnet de Mulhouse
- Création de Coco (toit Est : parkour, leurre/dispersion des fantassins et faisceau guide doré vers le prochain objectif) et Poppy (corniche Hôtel de Ville : posture méfiante puis charge dévastatrice pulvérisant un pylône-bouclier), plus le Carnet de Mulhouse consultable à tout moment (`Carnet (X/7)` ou `Tab`/`B`).
- Fichiers touchés : `src/contracts.js`, `src/player/inputManager.js`, `src/entities/rooftopAllies.js`, `src/entities/schnockisManager.js`, `src/audio/soundEngine.js`, `src/ui/carnetModal.js`, `src/ui/hud.js`, `src/ui/styles.css`, `src/main.js`.
- Vérification live navigateur : `npm run build` OK, zéro erreur console, modale Carnet (7 fiches issues de `patrimoine.json` + suivi Coco & Poppy) testée en ouverture/fermeture.
- Prochain point d'attention : préparer le Goal 4 (satire politique complète avec dialogues/communiqués fictifs, écran de victoire patrimoniale et polish final).

## 2026-12-19 — Déploiement GitHub & GitHub Pages
- Création du dépôt public `Skunkyonthebest/mulhouse-legende-de-la-roue`, passage de `vite.config.js` en `base: './'`, push du code source sur `main` et du bundle statique sur `gh-pages`.
- Fichiers touchés : `vite.config.js`, `docs/DEVLOG.md` + dépôt GitHub (`main` et `gh-pages`).
- Déploiement GitHub Pages activé sur `https://skunkyonthebest.github.io/mulhouse-legende-de-la-roue/` (jouable PC & téléphone portable).
- Prochain point d'attention : recueillir les retours de test sur PC et téléphone avant de lancer le Goal 4 (satire politique & polish final).

## 2026-12-19 — Goal 4 : Satire politique complète, Victoire patrimoniale & Polish final
- Ajout des communiqués satiriques des 4 politiciens 100 % fictifs (Maire, Adjoint à la Réglementation, Conseillère Com, Ministre) lus depuis `src/data/patrimoine.json`, boussole d'objectif en temps réel dans le HUD (`Cap : ... (XX m)`), feu d'artifice crépusculaire, fanfare de victoire Web Audio et modale de victoire non-bloquante (`4/4` sauvés).
- Fichiers touchés : `src/data/patrimoine.json`, `src/contracts.js`, `src/entities/schnockisManager.js`, `src/entities/vfxManager.js`, `src/audio/soundEngine.js`, `src/ui/satireFeed.js`, `src/ui/victoryModal.js`, `src/ui/hud.js`, `src/ui/styles.css`, `src/main.js`.
- Vérification live navigateur : `npm run build` OK (24 modules), zéro erreur console, boussole et communiqué de crise validés visuellement, puis redéploiement complet sur GitHub (`main` + `gh-pages`).
- Prochain point d'attention : tester l'ensemble des 4 Goals sur PC et téléphone portable via GitHub Pages pour les prochains ajustements ou épisodes de la série vidéo.

## 2026-12-20 — Refonte majeure : Trio de 3 chats jouables (Skunk, Coco, Poppy) & Caméra regard Spring Arm
- Suppression définitive de Bob (T-Rex) et Edgar (corbeau) dans la doc, les règles, les données et le code (`0` référence résiduelle), et création de 3 chats procéduraux distincts (~0,85-1,0 m) avec suivi temps réel du regard (`head`), switch libre (`1/2/3/E` + mobile, cooldown 0,25 s, étincelles + squash & stretch) et pouvoirs uniques (`CAT_PROFILES`).
- Refonte complète de la caméra (`src/player/catCamera.js`) : `yaw` 360°, `pitch` borné `[-1.2, +1.3] rad`, `lookPivot` tête lissé en Y, Pointer Lock + clic droit maintenu + flèches + tactile, et anti-collision Spring Arm par Raycast contre bâtiments et sol.
- Fichiers touchés : `docs/PITCH.md`, `.agent/rules/03..04`, `src/data/patrimoine.json`, `src/contracts.js`, `src/world/mulhouseWorld.js`, `src/player/{catProfiles,catController,catCamera,inputManager}.js`, `src/entities/{catSquad,vfxManager,schnockisManager}.js`, `src/audio/soundEngine.js`, `src/ui/*`, `src/main.js`.
- Vérification live navigateur (`npm run build` OK, zéro erreur console, switch `1/2/3/E`, `Vision Aviateur`, `pitch` haut/bas validés) et redéploiement sur GitHub (`main` + `gh-pages`).

## 2026-12-20 — Refonte caméra unique (`cameraController.js`) & Contrôles Tank + Souris libre
- Suppression de l'ancienne `catCamera.js` et création d'une source de vérité unique `src/player/cameraController.js` (convention d'angle unifiée avec `heading`, zéro latence d'1 frame, suppression du saut vertical à `pitch = 0`, retrait du sol de `cameraCollisionMeshes`).
- Contrôles verrouillés selon les choix joueur : souris libre sans clic ni Pointer Lock (correction du faux positif `isTouchMode` sur PC tactiles), `Q/D` en style Tank faisant pivoter le chat et la caméra derrière lui, regard vertical non inversé jusqu'à `+81°` quasi-vertical sans plonger dans le sol, tête du chat en ordre `YXZ` avec compensation d'escalade.
- Fichiers touchés : `src/player/cameraController.js` (créé), `src/player/catCamera.js` (supprimé), `src/player/inputManager.js`, `src/player/catController.js`, `src/entities/catSquad.js`, `src/world/mulhouseWorld.js`, `src/ui/hud.js`, `src/main.js`, `docs/DEVLOG.md`.
- Prochain point d'attention : validation du build et test live dans le navigateur (souris libre haut/bas/gauche/droite, rotation `Q/D`, avancée `Z/S`, zéro erreur console).

## 2026-12-20 — Correctif suivi caméra lors des demi-tours (PC & Mobile)
- Correction du bug de modulo négatif JS dans `lerpAngle`/`wrapAngle` (remplacé par `Math.atan2(sin, cos)`) qui cassait la synchronisation au-delà d'un tour complet, et suppression de la zone morte de 30° sur PC.
- Ajout d'un suivi automatique de `snapshot.heading` dans `cameraController.js` (saut mural 180°, escalade, demi-tour au joystick mobile) avec `externalTurnTimer` dans `catController.js` pour ne jamais contrecarrer le retournement.
- Fichiers touchés : `src/player/cameraController.js`, `src/player/catController.js`, `src/entities/catSquad.js`, `docs/DEVLOG.md`.
- Déploiement immédiat sur `main` et `gh-pages` après validation `npm run build`.

## 2026-12-20 — Caméra fluide façon Spider-Man 2 (PS2) & Repérage spatial
- Adoucissement complet de `cameraController.js` : sensibilité souris libre divisée par ~2,6 (`0.0016 rad/px`), double étage cible → courant amorti exponentiellement (`yaw`, `pitch`), rotation `Q/D` ralentie à ~`90°/s` avec inertie douce, et pivot 3D élastique (`XZ` + `Y`).
- Amélioration du repérage spatial dans Mulhouse : distance nominale portée à `5,5 m`, léger dézoom + FOV dynamique (`62° → 71°`) en sprint, saut, dash et escalade de façade (`+1,15 m` pour voir façade + toit), sans touche de recentrage supplémentaire.
- Fichiers touchés : `src/player/cameraController.js`, `src/player/catController.js`, `docs/DEVLOG.md`.
- Validation build + navigateur et redéploiement `main` + `gh-pages`.
