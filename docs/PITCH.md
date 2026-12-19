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

Alors que l'**Amiral Ciboulo** tente d'aspirer la Roue de l'Hôtel de Ville avec son rayon tracteur, le faisceau ricoche sur le blason et frappe une figurine de T-Rex rouge dans une vitrine. Agrandi à **3,5 mètres**, **Bob** prend vie, doté d'une adhérence magnétique sous les pattes lui permettant de grimper sur les façades mulhousiennes.

---

## 3. Casting

### Le Trio Principal (jouable / compagnons directs)
- **Bob (Le Dinosaure)** : T-Rex rouge musclé de 3,5 m, équipé d'une selle en cuir et d'un foulard rouge.
  - *Capacités* : course, saut chargé, escalade araignée sur les murs (adhérence magnétique), piqué lourd (*slam*).
- **Skunk (Le Chat Gris)** : Chat gris légèrement grassouillet aux yeux verts, portant des lunettes d'aviateur et un foulard rouge.
  - *Rôle* : pilote Bob depuis la selle.
- **Edgar (Le Corbeau)** : Grand corbeau noir du Temple Saint-Étienne.
  - *Rôle* : éclaireur aérien qui crève les bulles de lévitation et secoue les mini-soucoupes.

### Alliées Ponctuelles sur les Toits
- **Coco** *(chatte blanche et noire élancée)* : extrêmement agile, experte en voltige, parkour et équilibre sur câbles ; sert de guide et de leurre face aux aliens.
- **Poppy** *(chatte blanche et noire plus fluffy)* : méfiante en observation à couvert, puis capable d'un élan de charge à l'impact dévastateur contre les pylônes-boucliers et escouades schnockis.

---

## 4. Antagonistes — Les Schnockis

Trois chefs coordonnent le pillage avec trois méthodes d'enlèvement distinctes :
1. **Amiral Ciboulo** : grande soucoupe mère, rayon tracteur principal et pylônes-boucliers au sol.
2. **Général Akak** : escouades de fantassins équipés de pistolets à bulles de lévitation (pour emporter livres de la Bibliothèque Grand'Rue, étoffes du Musée, etc.).
3. **Commandant Klepto** : convois lents de mini-soucoupes à grappins chargés d'emporter des pièces lourdes (dont le tramway).

---

## 5. Volet Culturel, Humour & Satire

- **Carnet de Mulhouse** : chaque objet ou lieu sauvé débloque une **vraie fiche historique** sur le patrimoine mulhousien, précédée de l'**interprétation absurde** qu'en font les Schnockis pour leur Musée Galactique.
  - Toutes ces données (fiches historiques, gags, flashs info) sont centralisées dans `src/data/patrimoine.json`.
- **Satire politique légère** : des politiciens **100 % fictifs** (Maire, Adjoint à la Réglementation, Conseillère Com, Ministre) tentent de gérer l'invasion de manière bureaucratique et ridicule.
- **Bandeau « Flash Info »** : fil d'actualité humoristique défilant en bas d'écran pour commenter les exploits du trio et les réactions des autorités fictives.
