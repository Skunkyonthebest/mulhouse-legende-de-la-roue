---
trigger: always_on
description: Architecture socle du projet Mulhouse : La Légende de la Roue (Vite, Three.js, langue, séparation des données et contrats).
---

# Architecture Socle

- **Stack technique** : Vite + Three.js (JavaScript/ES Modules).
- **Physique légère maison** : aucun moteur physique tiers lourd (pas de Cannon, Ammo, Rapier, Physijs). Les collisions et déplacements sont gérés par une physique custom dédiée au *game feel*.
- **Langue joueur** : tous les textes visibles par le joueur (UI, HUD, menus, Carnet de Mulhouse, bandeau Flash Info, dialogues) doivent être rédigés en **français**.
- **Isolation des données** : toutes les fiches historiques du patrimoine mulhousien, les interprétations absurdes des Schnockis et les gags/Flash Info doivent être centralisés dans `src/data/patrimoine.json` (jamais codés en dur dans les composants 3D ou la logique de jeu).
- **Contrats partagés** : toutes les interfaces, structures de données, constantes d'événements et signatures inter-modules doivent être déclarées dans `src/contracts.js`.
