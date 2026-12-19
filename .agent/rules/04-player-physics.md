---
trigger: glob
globs:
  - src/player/**
description: Règles de physique et game feel pour les déplacements de Bob (états, deltaTime, gravité, philosophie sans échec).
---

# Physique Joueur & Game Feel

- **Machine à états explicite** : le contrôleur de Bob repose sur les états `GROUND`, `AIR` et `WALL_CLING` (escalade magnétique sur les façades).
- **Stabilité temporelle** : borner systématiquement `deltaTime` (ex. `Math.min(dt, 0.05)`) afin d'éviter le tunneling ou les sauts aberrants lors d'un lag ou d'un changement d'onglet.
- **Gravité asymétrique** : appliquer une gravité plus forte en phase de chute qu'en montée (ainsi que pour le piqué lourd / *slam*) pour un *game feel* nerveux et satisfaisant.
- **Zéro chrono d'échec** : ne jamais introduire de timer de game over ou de pénalité punitive sur les mouvements ; privilégier la fluidité et le plaisir d'exploration.
