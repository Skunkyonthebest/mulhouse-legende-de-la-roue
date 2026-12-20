---
trigger: glob
globs:
  - src/world/**
  - src/entities/**
description: Conventions Three.js pour la ville de Mulhouse et les entités 3D (échelle des chats, draw calls, nettoyage mémoire).
---

# Three.js — Monde & Entités

- **Échelle métrique & chats stylisés** : `1 unité Three.js = 1 mètre` pour la ville de Mulhouse ; les chats jouables (Skunk, Coco, Poppy) sont stylisés à une hauteur d'environ **`0.8` à `1.0` m** afin de rester parfaitement lisibles dans les rues et sur les façades.
- **Optimisation des draw calls** : regrouper les géométries statiques répétitives (`InstancedMesh`, fusion de géométries ou partage de matériaux/géométries) pour garder un framerate fluide dans le navigateur.
- **Gestion mémoire obligatoire** : tout objet, groupe, géométrie, matériau ou texture retiré de la scène ou détruit doit exposer et appeler un nettoyage propre via `.dispose()` (géométries, matériaux, textures) pour éviter toute fuite mémoire.
