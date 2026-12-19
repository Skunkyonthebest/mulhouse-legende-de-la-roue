import * as THREE from 'three';
import { EVENTS } from '../contracts.js';

/**
 * Gère les Schnockis et leurs 3 méthodes d'enlèvement à travers Mulhouse :
 * 1. Amiral Ciboulo : grande soucoupe + rayon tracteur + 3 pylônes-boucliers (Hôtel de Ville)
 * 2. Général Akak : fantassins + bulles de lévitation (Bibliothèque Grand'Rue & Musée des Étoffes)
 * 3. Commandant Klepto : 3 mini-soucoupes à grappins (Tramway de Mulhouse)
 *
 * Zéro chrono d'échec : les enlèvements oscillent paisiblement jusqu'à l'intervention du trio.
 */
export function createSchnockisManager(scene, eventBus, patrimoineData) {
  const root = new THREE.Group();
  root.name = 'SchnockisManager';
  scene.add(root);

  const geometries = [];
  const materials = [];
  const trackGeo = (g) => {
    geometries.push(g);
    return g;
  };
  const trackMat = (m) => {
    materials.push(m);
    return m;
  };

  const monumentMap = new Map(
    (patrimoineData?.monuments ?? []).map((m) => [m.id, m])
  );

  // --- Matériaux Schnockis partagés ---
  const saucerMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9aa9b8, metalness: 0.72, roughness: 0.28 })
  );
  const domeGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa8ecff,
      transparent: true,
      opacity: 0.42,
      roughness: 0.1,
      metalness: 0.15,
    })
  );
  const pinkBrainMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf497a9, roughness: 0.55 })
  );
  const greenBrainMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8be263, roughness: 0.55 })
  );
  const alienSuitMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b8c6e, roughness: 0.55 })
  );
  const alienSkinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9bc456, roughness: 0.6 })
  );
  const capeRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.65 })
  );
  const pylonBodyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3d4859, metalness: 0.55, roughness: 0.4 })
  );
  const pylonCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4de1ff,
      emissive: 0x24b8ff,
      emissiveIntensity: 1.6,
    })
  );
  const tractorBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x5ff0ff,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const bubbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9cecff,
      emissive: 0x37a8e0,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.48,
      roughness: 0.12,
    })
  );
  const grappleBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd24d,
      transparent: true,
      opacity: 0.65,
    })
  );
  const bookMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8c3b2b, roughness: 0.7 })
  );
  const fabricMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe8488a, roughness: 0.65 })
  );

  // Géométries partagées
  const sphereUnit = trackGeo(new THREE.SphereGeometry(1, 14, 12));
  const cylUnit = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 12));
  const boxUnit = trackGeo(new THREE.BoxGeometry(1, 1, 1));

  // Helper pour un petit Schnocki (casque bulle + cerveau + combinaison)
  function createSchnockiFigure({ greenBrain = false, withCape = false, scale = 1 }) {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(cylUnit, alienSuitMat);
    torso.scale.set(0.32, 0.75, 0.28);
    torso.position.y = 0.65;
    g.add(torso);

    const head = new THREE.Mesh(sphereUnit, alienSkinMat);
    head.scale.set(0.32, 0.28, 0.3);
    head.position.y = 1.2;
    g.add(head);

    const brain = new THREE.Mesh(sphereUnit, greenBrain ? greenBrainMat : pinkBrainMat);
    brain.scale.set(0.36, 0.32, 0.35);
    brain.position.y = 1.42;
    g.add(brain);

    const helmet = new THREE.Mesh(sphereUnit, domeGlassMat);
    helmet.scale.set(0.48, 0.48, 0.48);
    helmet.position.y = 1.32;
    g.add(helmet);

    if (withCape) {
      const cape = new THREE.Mesh(boxUnit, capeRedMat);
      cape.scale.set(0.7, 0.85, 0.08);
      cape.position.set(0, 0.65, -0.25);
      cape.rotation.x = 0.2;
      g.add(cape);
    }

    g.scale.setScalar(scale);
    return g;
  }

  // --- Suivi global des 4 objectifs patrimoniaux ---
  const savedObjectives = new Set();
  const TOTAL_OBJECTIVES = 4;

  function emitProgress() {
    eventBus.emit(EVENTS.MISSION_PROGRESS, {
      savedCount: savedObjectives.size,
      totalCount: TOTAL_OBJECTIVES,
      savedIds: Array.from(savedObjectives),
    });
  }

  function markObjectiveSaved(monumentId, methodLabel) {
    if (savedObjectives.has(monumentId)) return;
    savedObjectives.add(monumentId);
    const meta = monumentMap.get(monumentId);
    eventBus.emit(EVENTS.OBJECTIVE_SAVED, {
      id: monumentId,
      nom: meta?.nom ?? monumentId,
      sousTitre: meta?.sousTitre ?? '',
      interpretationSchnocki: meta?.interpretationSchnocki ?? '',
      ficheHistorique: meta?.ficheHistorique ?? '',
      methodLabel,
      savedCount: savedObjectives.size,
      totalCount: TOTAL_OBJECTIVES,
    });
    emitProgress();
    if (savedObjectives.size >= TOTAL_OBJECTIVES) {
      eventBus.emit(EVENTS.GAME_VICTORY, {
        savedCount: savedObjectives.size,
        totalCount: TOTAL_OBJECTIVES,
      });
    }
  }

  // =========================================================================
  // 1. AMIRAL CIBOULO — Grande soucoupe + rayon tracteur + 3 pylônes-boucliers
  // =========================================================================
  const mothership = new THREE.Group();
  mothership.position.set(0, 31, -15);
  const hullGeo = trackGeo(new THREE.CylinderGeometry(6.5, 9.2, 2.8, 24));
  const hull = new THREE.Mesh(hullGeo, saucerMetalMat);
  hull.castShadow = true;
  mothership.add(hull);

  const rimGeo = trackGeo(new THREE.TorusGeometry(8.5, 0.45, 8, 24));
  const rimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: 0xff7b29,
      emissiveIntensity: 1.4,
    })
  );
  const rim = new THREE.Mesh(rimGeo, rimMat);
  rim.rotation.x = Math.PI * 0.5;
  mothership.add(rim);

  const topDomeGeo = trackGeo(new THREE.SphereGeometry(4.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55));
  const topDome = new THREE.Mesh(topDomeGeo, domeGlassMat);
  topDome.position.y = 1.2;
  mothership.add(topDome);

  const admiralFigure = createSchnockiFigure({ greenBrain: false, withCape: true, scale: 1.8 });
  admiralFigure.position.set(0, 1.0, 0);
  mothership.add(admiralFigure);

  const beamGeo = trackGeo(new THREE.ConeGeometry(5.2, 23, 18, 1, true));
  const tractorBeam = new THREE.Mesh(beamGeo, tractorBeamMat);
  tractorBeam.position.set(0, -12.5, 0);
  mothership.add(tractorBeam);

  root.add(mothership);

  let cibouloDefeated = false;
  const pylons = [
    { id: 'pylon-1', x: -11, z: -9 },
    { id: 'pylon-2', x: 11, z: -9 },
    { id: 'pylon-3', x: 0, z: -5 },
  ].map((cfg) => {
    const g = new THREE.Group();
    g.position.set(cfg.x, 0, cfg.z);

    const base = new THREE.Mesh(cylUnit, pylonBodyMat);
    base.scale.set(1.15, 2.6, 1.15);
    base.position.y = 1.3;
    base.castShadow = true;
    g.add(base);

    const core = new THREE.Mesh(sphereUnit, pylonCoreMat);
    core.scale.setScalar(0.75);
    core.position.y = 3.1;
    g.add(core);

    const halo = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.4, 0.08, 6, 16)),
      pylonCoreMat
    );
    halo.rotation.x = Math.PI * 0.5;
    halo.position.y = 3.1;
    g.add(halo);

    root.add(g);
    return {
      id: cfg.id,
      mesh: g,
      core,
      halo,
      position: new THREE.Vector3(cfg.x, 1.8, cfg.z),
      active: true,
    };
  });

  function destroyPylon(pylon) {
    if (!pylon.active) return;
    pylon.active = false;
    pylon.mesh.visible = false;
    eventBus.emit(EVENTS.PYLON_DESTROYED, {
      id: pylon.id,
      position: { x: pylon.position.x, y: pylon.position.y, z: pylon.position.z },
    });

    if (pylons.every((p) => !p.active)) {
      cibouloDefeated = true;
      tractorBeam.visible = false;
      markObjectiveSaved('hotel-de-ville', 'Pylônes-boucliers brisés par Bob');
    }
  }

  // =========================================================================
  // 2. GÉNÉRAL AKAK — Fantassins + Bulles de lévitation (Biblio & Musée)
  // =========================================================================
  const footSoldiers = [
    { x: 42, z: -10, phase: 0 },
    { x: 41, z: -19, phase: 1.8 },
    { x: 43, z: 36, phase: 0.7 },
    { x: 54, z: 36, phase: 2.5 },
  ].map((s) => {
    const fig = createSchnockiFigure({ greenBrain: false, scale: 1.15 });
    fig.position.set(s.x, 0, s.z);
    root.add(fig);
    return { ...s, mesh: fig, panicTimer: 0 };
  });

  const bubbles = [
    { id: 'bubble-biblio-1', monumentId: 'bibliotheque-grand-rue', x: 41, y: 7.5, z: -12, kind: 'book' },
    { id: 'bubble-biblio-2', monumentId: 'bibliotheque-grand-rue', x: 42, y: 11.0, z: -18, kind: 'book' },
    { id: 'bubble-musee-1', monumentId: 'musee-etoffes', x: 44, y: 7.2, z: 35, kind: 'fabric' },
    { id: 'bubble-musee-2', monumentId: 'musee-etoffes', x: 52, y: 10.5, z: 36, kind: 'fabric' },
  ].map((cfg, idx) => {
    const g = new THREE.Group();
    g.position.set(cfg.x, cfg.y, cfg.z);

    const shell = new THREE.Mesh(sphereUnit, bubbleMat);
    shell.scale.setScalar(1.55);
    g.add(shell);

    const cargo = new THREE.Mesh(
      cfg.kind === 'book' ? boxUnit : cylUnit,
      cfg.kind === 'book' ? bookMat : fabricMat
    );
    cargo.scale.set(cfg.kind === 'book' ? 1.1 : 0.45, cfg.kind === 'book' ? 0.85 : 1.35, 0.75);
    g.add(cargo);

    root.add(g);
    return {
      ...cfg,
      baseY: cfg.y,
      phase: idx * 1.4,
      mesh: g,
      cargo,
      position: g.position,
      active: true,
    };
  });

  function popBubble(bubble) {
    if (!bubble.active) return;
    bubble.active = false;
    bubble.mesh.visible = false;
    eventBus.emit(EVENTS.BUBBLE_POPPED, {
      id: bubble.id,
      monumentId: bubble.monumentId,
      position: { x: bubble.position.x, y: bubble.position.y, z: bubble.position.z },
    });

    const remainingForMonument = bubbles.filter(
      (b) => b.active && b.monumentId === bubble.monumentId
    );
    if (remainingForMonument.length === 0) {
      markObjectiveSaved(bubble.monumentId, 'Bulles crevées par Edgar & Bob');
    }
  }

  // =========================================================================
  // 3. COMMANDANT KLEPTO — 3 mini-soucoupes à grappins (Tramway de Mulhouse)
  // =========================================================================
  const miniSaucers = [
    { id: 'klepto-1', x: -28, y: 9.0, z: 0 },
    { id: 'klepto-2', x: -28, y: 9.6, z: 6 },
    { id: 'klepto-3', x: -28, y: 9.0, z: 12 },
  ].map((cfg, idx) => {
    const g = new THREE.Group();
    g.position.set(cfg.x, cfg.y, cfg.z);

    const disc = new THREE.Mesh(cylUnit, saucerMetalMat);
    disc.scale.set(2.1, 0.65, 2.1);
    disc.castShadow = true;
    g.add(disc);

    const pilot = createSchnockiFigure({ greenBrain: true, scale: 0.75 });
    pilot.position.set(0, -0.25, 0);
    g.add(pilot);

    const grapple = new THREE.Mesh(cylUnit, grappleBeamMat);
    grapple.scale.set(0.14, 5.5, 0.14);
    grapple.position.set(0, -3.1, 0);
    g.add(grapple);

    root.add(g);
    return {
      ...cfg,
      baseY: cfg.y,
      phase: idx * 2.1,
      mesh: g,
      grapple,
      position: g.position,
      active: true,
      fleeing: false,
    };
  });

  function shakeMiniSaucer(saucer) {
    if (!saucer.active) return;
    saucer.active = false;
    saucer.fleeing = true;
    saucer.grapple.visible = false;
    eventBus.emit(EVENTS.SAUCER_SHAKEN, {
      id: saucer.id,
      position: { x: saucer.position.x, y: saucer.position.y, z: saucer.position.z },
    });

    if (miniSaucers.every((s) => !s.active)) {
      markObjectiveSaved('tramway-mulhouse', 'Convoi de Klepto dispersé');
    }
  }

  // --- Réaction au Piqué Lourd (Slam) de Bob ---
  const unsubSlam = eventBus.on(EVENTS.PLAYER_SLAM_IMPACT, ({ position, radius = 6.5 }) => {
    const slamR = radius + 2.0;

    for (const p of pylons) {
      if (!p.active) continue;
      if (Math.hypot(p.position.x - position.x, p.position.z - position.z) <= slamR) {
        destroyPylon(p);
      }
    }

    for (const s of footSoldiers) {
      if (Math.hypot(s.mesh.position.x - position.x, s.mesh.position.z - position.z) <= slamR + 3) {
        s.panicTimer = 2.0;
      }
    }

    for (const m of miniSaucers) {
      if (!m.active) continue;
      const d = Math.hypot(
        m.position.x - position.x,
        m.position.y - (position.y + 2),
        m.position.z - position.z
      );
      if (d <= slamR + 3.5) {
        shakeMiniSaucer(m);
      }
    }
  });

  let elapsed = 0;

  /**
   * Retourne les cibles aériennes actives pour le piqué d'Edgar (bulles + mini-soucoupes).
   */
  function getAerialTargets() {
    const list = [];
    for (const b of bubbles) {
      if (b.active) {
        list.push({
          id: b.id,
          type: 'bubble',
          position: b.position,
          onHit: () => popBubble(b),
        });
      }
    }
    for (const s of miniSaucers) {
      if (s.active) {
        list.push({
          id: s.id,
          type: 'saucer',
          position: s.position,
          onHit: () => shakeMiniSaucer(s),
        });
      }
    }
    return list;
  }

  function update(dt, playerSnapshot) {
    elapsed += dt;
    const bp = playerSnapshot.position;

    // 1. Grande soucoupe de l'Amiral Ciboulo
    mothership.rotation.y += dt * (cibouloDefeated ? 3.2 : 0.7);
    if (cibouloDefeated) {
      mothership.position.y += dt * 14;
      mothership.rotation.z = Math.sin(elapsed * 12) * 0.25;
      if (mothership.position.y > 160) mothership.visible = false;
    } else {
      mothership.position.y = 31 + Math.sin(elapsed * 1.6) * 0.8;
    }

    // Pylônes-boucliers (Bob peut aussi les briser en fonçant/sautant dessus)
    for (const p of pylons) {
      if (!p.active) continue;
      p.halo.rotation.z += dt * 2.5;
      p.core.position.y = 3.1 + Math.sin(elapsed * 4 + p.position.x) * 0.18;
      const dist = Math.hypot(bp.x - p.position.x, bp.z - p.position.z);
      if (dist < 2.4 && bp.y < 4.5 && (playerSnapshot.isSprinting || playerSnapshot.isSlamming)) {
        destroyPylon(p);
      }
    }

    // 2. Fantassins du Général Akak + Bulles de lévitation
    for (const s of footSoldiers) {
      if (s.panicTimer > 0) {
        s.panicTimer = Math.max(0, s.panicTimer - dt);
        s.mesh.position.y = Math.abs(Math.sin(elapsed * 16)) * 1.4;
        s.mesh.rotation.y += dt * 12;
      } else {
        s.mesh.position.y = 0;
        s.mesh.rotation.y = Math.sin(elapsed * 1.3 + s.phase) * 0.8;
      }
    }

    for (const b of bubbles) {
      if (!b.active) continue;
      b.mesh.position.y = b.baseY + Math.sin(elapsed * 2.1 + b.phase) * 0.85;
      b.cargo.rotation.y += dt * 1.2;
      // Bob peut aussi éclater une bulle en sautant/grimpant directement dedans
      const d = Math.hypot(
        bp.x - b.mesh.position.x,
        bp.y + 1.8 - b.mesh.position.y,
        bp.z - b.mesh.position.z
      );
      if (d < 2.6) {
        popBubble(b);
      }
    }

    // 3. Mini-soucoupes du Commandant Klepto
    for (const m of miniSaucers) {
      if (m.fleeing) {
        m.mesh.position.y += dt * 18;
        m.mesh.position.x -= dt * 9;
        m.mesh.rotation.y += dt * 10;
        m.mesh.rotation.z = Math.sin(elapsed * 18) * 0.35;
        if (m.mesh.position.y > 110) m.mesh.visible = false;
        continue;
      }
      if (!m.active) continue;
      m.mesh.position.y = m.baseY + Math.sin(elapsed * 2.4 + m.phase) * 0.45;
      m.mesh.rotation.y += dt * 1.6;
      // Bob peut aussi les percuter en sautant depuis le toit du tramway
      const d = Math.hypot(
        bp.x - m.mesh.position.x,
        bp.y + 2.0 - m.mesh.position.y,
        bp.z - m.mesh.position.z
      );
      if (d < 3.0) {
        shakeMiniSaucer(m);
      }
    }
  }

  function getNearestActivePylonPosition(fromPos) {
    let best = null;
    let bestDistSq = Infinity;
    for (const p of pylons) {
      if (!p.active) continue;
      const dSq =
        (p.position.x - fromPos.x) ** 2 + (p.position.z - fromPos.z) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = p.position;
      }
    }
    return best ? best.clone() : null;
  }

  function destroyNearestPylon(fromPos, maxRadius = 8) {
    let best = null;
    let bestDist = maxRadius;
    for (const p of pylons) {
      if (!p.active) continue;
      const d = Math.hypot(p.position.x - fromPos.x, p.position.z - fromPos.z);
      if (d <= bestDist) {
        bestDist = d;
        best = p;
      }
    }
    if (best) {
      destroyPylon(best);
      return true;
    }
    return false;
  }

  function scatterSoldiersNear(fromPos, radius = 25) {
    for (const s of footSoldiers) {
      if (Math.hypot(s.mesh.position.x - fromPos.x, s.mesh.position.z - fromPos.z) <= radius) {
        s.panicTimer = 3.5;
      }
    }
  }

  function getNextObjectivePosition() {
    const activePylon = pylons.find((p) => p.active);
    if (activePylon) return activePylon.position;
    const activeBubble = bubbles.find((b) => b.active);
    if (activeBubble) return activeBubble.position;
    const activeSaucer = miniSaucers.find((s) => s.active);
    if (activeSaucer) return activeSaucer.position;
    return null;
  }

  function getNextObjectiveInfo() {
    const activePylon = pylons.find((p) => p.active);
    if (activePylon) {
      return { label: 'Pylônes — Hôtel de Ville', position: activePylon.position };
    }
    const activeBubble = bubbles.find((b) => b.active);
    if (activeBubble) {
      const meta = monumentMap.get(activeBubble.monumentId);
      return {
        label: `Bulles — ${meta?.nom ?? activeBubble.monumentId}`,
        position: activeBubble.position,
      };
    }
    const activeSaucer = miniSaucers.find((s) => s.active);
    if (activeSaucer) {
      return { label: 'Mini-soucoupes — Tramway', position: activeSaucer.position };
    }
    return null;
  }

  return {
    root,
    getAerialTargets,
    getNearestActivePylonPosition,
    destroyNearestPylon,
    scatterSoldiersNear,
    getNextObjectivePosition,
    getNextObjectiveInfo,
    emitProgress,
    update,
    dispose() {
      unsubSlam();
      scene.remove(root);
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
