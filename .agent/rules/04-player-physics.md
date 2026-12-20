---
trigger: glob
globs:
  - src/player/**
description: Règles de physique et game feel pour le contrôleur cinématique des 3 chats (Skunk, Coco, Poppy).
---

# Physique Joueur & Game Feel

- **Contrôleur cinématique unifié par profils** : un seul contrôleur pilote directement le chat actif (**Skunk**, **Coco** ou **Poppy**) via des profils paramétrés (`CAT_PROFILES`), avec switch libre en `GROUND`, `AIR` et `WALL_CLING`.
- **Machine à états explicite** : états `GROUND`, `AIR` et `WALL_CLING` (adhérence statique sur les façades) avec cylindre de collision adapté aux chats (rayon `~0.42 m`, hauteur `~0.9 m`).
- **Stabilité temporelle** : borner systématiquement `deltaTime` (ex. `Math.min(dt, 0.05)`) afin d'éviter le tunneling ou les sauts aberrants lors d'un lag ou d'un changement d'onglet.
- **Gravité asymétrique** : appliquer une gravité plus forte en phase de chute qu'en montée (et adaptée au profil du chat actif) pour un *game feel* nerveux et satisfaisant.
- **Zéro chrono d'échec** : ne jamais introduire de timer de game over ou de pénalité punitive sur les mouvements ; privilégier la fluidité et le plaisir d'exploration.
