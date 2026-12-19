---
trigger: always_on
description: Règles d'isolation en mode Swarm et tenue automatique du journal de bord docs/DEVLOG.md.
---

# Mode Swarm & Devlog

- **Isolation des dossiers en Swarm** : chaque agent/worker écrit **uniquement** dans son dossier ou périmètre explicitement assigné.
- **Protection de `src/main.js`** : aucun worker ne modifie `src/main.js` ; seule la phase d'intégration menée par l'Orchestrateur est autorisée à câbler `src/main.js`.
- **Contrats d'abord** : les échanges entre modules passent exclusivement par les contrats définis dans `src/contracts.js`.
- **Journal de bord automatique** : après chaque tâche terminée, ajouter une entrée concise de **4 à 5 lignes** dans `docs/DEVLOG.md` (date/étape, ce qui a été fait, fichiers touchés, prochain point d'attention).
