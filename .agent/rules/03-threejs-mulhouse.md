---
trigger: glob
globs:
  - src/world/**
  - src/entities/**
description: Conventions Three.js pour la ville de Mulhouse et les entités 3D (échelle, draw calls, nettoyage mémoire).
---

# Three.js — Monde & Entités

- **Échelle métrique stricte** : `1 unité Three.js = 1 mètre` (ex. Bob mesure `3.5` unités de haut, les façades et la Place de la Réunion respectent des proportions réalistes).
- **Optimisation des draw calls** : regrouper les géométries statiques répétitives (`InstancedMesh`, fusion de géométries ou partage de matériaux/géométries) pour garder un framerate fluide dans le navigateur.
- **Gestion mémoire obligatoire** : tout objet, groupe, géométrie, matériau ou texture retiré de la scène ou détruit doit exposer et appeler un nettoyage propre via `.dispose()` (géométries, matériaux, textures) pour éviter toute fuite mémoire.
