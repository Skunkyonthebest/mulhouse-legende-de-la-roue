---
description: Interview technique structurée (3 à 5 questions par tour) pour lever toute ambiguïté avant le code et produire SPEC.md.
---

# Workflow : Grill Me (Mulhouse : La Légende de la Roue)

Objectif : interroger le créateur point par point sur les choix techniques, ergonomiques et de périmètre restants **avant toute ligne de code**, afin de produire un `SPEC.md` solide et prêt pour le **Goal 1** (centre de Mulhouse en volumes simples + mouvements de Bob).

## Règles de conduite de l'interview

1. **Lire le contexte** : s'appuyer sur `docs/PITCH.md` et les règles dans `.agent/rules/`.
2. **Rythme maîtrisé** : poser **3 à 5 questions maximum par tour**, numérotées, avec des options concrètes et une recommandation par défaut lorsque c'est pertinent.
3. **Ne jamais coder pendant la phase Grill me** : tant que `SPEC.md` n'est pas validé, aucun fichier applicatif (`src/`, `package.json`, etc.) n'est créé.
4. **Thèmes à couvrir progressivement** :
   - **Contrôles & Caméra** : clavier (AZERTY/ZQSD + WASD), souris (Pointer Lock vs caméra libre/auto), support manette, comportement caméra en `WALL_CLING`.
   - **Physique & Mouvements de Bob** : sensations attendues (vitesse de course, hauteur du saut chargé, déclenchement de l'escalade magnétique, portée/impact du *slam*).
   - **Périmètre du Goal 1 (Mulhouse en volumes simples)** : taille de la zone jouable, bâtiments présents dès le Goal 1, collisions AABB/boîtes orientées, ambiance crépusculaire minimale.
   - **Direction visuelle & Assets** : style low-poly / stylisé procédural, gestion des silhouettes (Bob + Skunk dès le Goal 1 ?), HUD minimal et debug overlay.
   - **Architecture & Découpage Swarm** : arborescence `src/`, contrats initiaux dans `src/contracts.js`, et critères de réussite vérifiables du Goal 1.
5. **Clôture** : dès que toutes les décisions clés sont tranchées, rédiger `SPEC.md` à la racine du projet (avec un plan clair pour le Goal 1) et demander validation avant de passer au code.
