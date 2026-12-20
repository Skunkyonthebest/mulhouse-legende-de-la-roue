# Mulhouse : La Légende de la Roue

> Jeu d'action-aventure 3D dans le navigateur (Vite + Three.js), conçu dans le cadre d'une série de vidéos de démonstration d'Antigravity.

---

## 1. Concept & Ambiance

- **Cadre** : Le centre-ville de **Mulhouse au crépuscule** (lumières chaudes des lampadaires, ciel orangé/violacé, façades historiques).
- **Lieux emblématiques** :
  - Place de la Réunion
  - Hôtel de Ville (et son blason à la Roue de moulin rouge)
  - Temple Saint-Étienne
  - Bibliothèque Grand'Rue
  - Tour de l'Europe
  - Musée de l'Impression sur Étoffes
  - Lignes et rames du Tramway de Mulhouse
- **Philosophie de jeu** : **Aucun chrono d'échec.** Priorité absolue au plaisir de déplacement (*game feel*), à l'exploration verticale (toits, façades, places) et à la découverte culturelle teintée d'humour.

---

## 2. Scénario

Les **Schnockis** — des extraterrestres rétro-SF à la *Mars Attacks*, mais mignons et maladroits — débarquent sur Mulhouse pour piller son patrimoine au profit de leur **Musée Galactique**.

Alors que l'**Amiral Ciboulo** tente d'aspirer la Roue de l'Hôtel de Ville avec son rayon tracteur, le faisceau ricoche sur le blason et frappe trois chats mulhousiens perchés sur la Place de la Réunion : **Skunk**, **Coco** et **Poppy**. Chargés d'une intense **énergie statique**, ils gagnent des **super-bonds** vertigineux, une **adhérence magnétique** sur les façades et chacun un pouvoir unique pour défendre la ville !

---

## 3. Casting — Le Trio Félin Jouable (Switch libre à tout moment)

Le joueur incarne et échange librement les 3 chats au sol, en l'air ou en pleine escalade murale (`1`, `2`, `3`, `E` ou boutons tactiles) :

- **Skunk** *(chat gris légèrement grassouillet, lunettes d'aviateur, foulard rouge)* :
  - *Profil* : vitesse équilibrée, saut chargé très puissant, chute nerveuse.
  - *Pouvoir* : **Piqué lourd (*Slam*)** en l'air ; **Vision Aviateur** au sol (impulsion qui met brièvement en surbrillance les objectifs et les Schnockis).
- **Coco** *(chatte blanche et noire, silhouette fine et élancée, sans foulard)* :
  - *Profil* : course et escalade `WALL_CLING` plus rapides, rebond mural amplifié.
  - *Pouvoir* : **Bond éclair** (*dash* rapide dans la direction 3D du regard, y compris vers le haut).
- **Poppy** *(chatte blanche et noire, silhouette plus fluffy et ronde, sans foulard)* :
  - *Profil* : contrôle stable et forte inertie.
  - *Pouvoir* : **Observation & Onde statique** — maintenir pour s'accroupir et charger l'énergie statique, relâcher pour foncer vers l'avant et déclencher une **onde de fourrure statique** qui percute pylônes, bulles et escouades proches.

---

## 4. Antagonistes — Les Schnockis

Trois chefs coordonnent le pillage avec trois méthodes d'enlèvement distinctes :
1. **Amiral Ciboulo** : grande soucoupe mère, rayon tracteur principal et pylônes-boucliers au sol.
2. **Général Akak** : escouades de fantassins équipés de pistolets à bulles de lévitation (pour emporter livres de la Bibliothèque Grand'Rue, étoffes du Musée, etc.).
3. **Commandant Klepto** : convois lents de mini-soucoupes à grappins chargés d'emporter des pièces lourdes (dont le tramway).

---

## 5. Volet Culturel, Humour & Satire

- **Carnet de Mulhouse** : chaque objet ou lieu visité ou sauvé débloque une **vraie fiche historique** sur le patrimoine mulhousien, précédée de l'**interprétation absurde** qu'en font les Schnockis pour leur Musée Galactique.
  - Toutes ces données (fiches historiques, gags, communiqués, flashs info) sont centralisées dans `src/data/patrimoine.json`.
- **Satire politique légère** : des politiciens **100 % fictifs** (Maire, Adjoint à la Réglementation, Conseillère Com, Ministre) tentent de gérer la crise de façon bureaucratique et ridicule.
- **Bandeau « Flash Info »** : fil d'actualité humoristique défilant en bas d'écran pour commenter les exploits du trio félin et les réactions des autorités fictives.
