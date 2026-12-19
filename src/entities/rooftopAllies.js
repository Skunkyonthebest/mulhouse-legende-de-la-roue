import * as THREE from 'three';
import { EVENTS } from '../contracts.js';

/**
 * Crée les deux alliées ponctuelles sur les toits de Mulhouse :
 * - Coco (chatte blanche/noire élancée) : Voltige & Parkour, Leurre & Esquive, guide lumineux.
 * - Poppy (chatte blanche/noire plus fluffy) : Méfiance & Observation, puis Charge dévastatrice contre les pylônes/escouades.
 */
export function createRooftopAllies(scene, eventBus) {
  const root = new THREE.Group();
  root.name = 'RooftopAllies';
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

  const whiteFurMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.78 })
  );
  const blackPatchMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x262830, roughness: 0.72 })
  );
  const cocoEyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8be655,
      emissive: 0x2f6e10,
      emissiveIntensity: 0.5,
    })
  );
  const poppyEyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffc94d,
      emissive: 0x7d4c00,
      emissiveIntensity: 0.5,
    })
  );
  const beaconGoldMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd24d,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const chargeGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff7b29,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );

  const sphereGeo = trackGeo(new THREE.SphereGeometry(1, 10, 8));
  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.28, 4));
  const ringGeo = trackGeo(new THREE.RingGeometry(0.7, 1.15, 20));

  function buildCat({ fluffy = false, eyeMat }) {
    const g = new THREE.Group();
    const scaleBody = fluffy ? [0.58, 0.5, 0.85] : [0.42, 0.38, 0.88];

    const body = new THREE.Mesh(sphereGeo, whiteFurMat);
    body.scale.set(...scaleBody);
    body.position.set(0, 0.58, 0);
    body.castShadow = true;
    g.add(body);

    // Tache dorsale noire
    const backPatch = new THREE.Mesh(sphereGeo, blackPatchMat);
    backPatch.scale.set(scaleBody[0] * 0.72, scaleBody[1] * 0.6, scaleBody[2] * 0.45);
    backPatch.position.set(0, 0.74, -0.05);
    g.add(backPatch);

    // Tête
    const head = new THREE.Mesh(sphereGeo, whiteFurMat);
    head.scale.setScalar(fluffy ? 0.4 : 0.34);
    head.position.set(0, 0.92, 0.62);
    head.castShadow = true;
    g.add(head);

    // Masque noir sur le haut de la tête (plus marqué chez Poppy)
    const headPatch = new THREE.Mesh(sphereGeo, blackPatchMat);
    headPatch.scale.set(fluffy ? 0.38 : 0.26, 0.2, 0.28);
    headPatch.position.set(0, 1.1, 0.6);
    g.add(headPatch);

    // Oreilles
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(coneGeo, blackPatchMat);
      ear.position.set(side * 0.2, 1.24, 0.6);
      ear.rotation.z = -side * 0.18;
      g.add(ear);
    }

    // Yeux
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(sphereGeo, eyeMat);
      eye.scale.setScalar(0.065);
      eye.position.set(side * 0.14, 0.94, 0.94);
      g.add(eye);
    }

    // Pattes
    for (const sx of [-0.22, 0.22]) {
      for (const sz of [-0.38, 0.38]) {
        const leg = new THREE.Mesh(boxGeo, whiteFurMat);
        leg.scale.set(0.14, 0.46, 0.16);
        leg.position.set(sx, 0.23, sz);
        g.add(leg);
      }
    }

    // Queue noire (plus touffue chez Poppy)
    const tail = new THREE.Mesh(sphereGeo, blackPatchMat);
    tail.scale.set(fluffy ? 0.22 : 0.11, fluffy ? 0.24 : 0.11, 0.75);
    tail.position.set(0, 0.85, -0.82);
    tail.rotation.x = 0.55;
    g.add(tail);

    // Halo de repérage doux au sol
    const beacon = new THREE.Mesh(ringGeo, beaconGoldMat);
    beacon.rotation.x = -Math.PI * 0.5;
    beacon.position.y = 0.08;
    g.add(beacon);

    g.scale.setScalar(1.35); // Bien lisible en 3e personne à côté de Bob (3,5 m)
    return { group: g, tail, beacon };
  }

  // --- 1. COCO : Toit tremplin Est (34, 9.5, 16) — Voltige, Guide & Leurre ---
  const cocoHome = new THREE.Vector3(34, 9.55, 16);
  const coco = buildCat({ fluffy: false, eyeMat: cocoEyeMat });
  coco.group.position.copy(cocoHome);
  root.add(coco.group);

  // Rayon guide doré que Coco projette vers le prochain objectif
  const guideBeamGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 1, 8));
  const guideBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffdf70,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const guideBeam = new THREE.Mesh(guideBeamGeo, guideBeamMat);
  guideBeam.visible = false;
  root.add(guideBeam);

  let cocoCooldown = 0;
  let cocoDecoyTimer = 0;
  let cocoMet = false;

  // --- 2. POPPY : Corniche de l'Hôtel de Ville (-4.5, 4.5, -13.2) — Méfiance & Charge dévastatrice ---
  const poppyHome = new THREE.Vector3(-4.5, 4.55, -13.2);
  const poppy = buildCat({ fluffy: true, eyeMat: poppyEyeMat });
  poppy.group.position.copy(poppyHome);
  root.add(poppy.group);

  const poppyImpactRing = new THREE.Mesh(ringGeo, chargeGlowMat);
  poppyImpactRing.rotation.x = -Math.PI * 0.5;
  poppyImpactRing.visible = false;
  root.add(poppyImpactRing);

  let poppyState = 'OBSERVE'; // OBSERVE | CHARGE | RETURN
  let poppyTarget = new THREE.Vector3();
  let poppyCooldown = 0;
  let poppyImpactTimer = 0;
  let poppyMet = false;

  let animTime = 0;

  function update(dt, playerSnapshot, schnockisApi) {
    animTime += dt;
    const bp = playerSnapshot.position;

    if (cocoCooldown > 0) cocoCooldown = Math.max(0, cocoCooldown - dt);
    if (poppyCooldown > 0) poppyCooldown = Math.max(0, poppyCooldown - dt);

    // --- Mise à jour COCO ---
    coco.tail.rotation.y = Math.sin(animTime * 6.5) * 0.4;
    coco.beacon.rotation.z += dt * 1.4;

    const distCoco = Math.hypot(
      bp.x - coco.group.position.x,
      bp.y - coco.group.position.y,
      bp.z - coco.group.position.z
    );

    if (distCoco < 11 && cocoCooldown <= 0) {
      cocoCooldown = 7.5;
      cocoDecoyTimer = 4.5;
      cocoMet = true;
      schnockisApi?.scatterSoldiersNear(cocoHome, 38);
      eventBus.emit(EVENTS.ALLY_COCO_DECOY, {
        firstTime: cocoMet,
        position: { x: cocoHome.x, y: cocoHome.y, z: cocoHome.z },
      });
    }

    if (cocoDecoyTimer > 0) {
      cocoDecoyTimer = Math.max(0, cocoDecoyTimer - dt);
      // Parkour agile en arc sur le toit !
      const angle = animTime * 4.5;
      coco.group.position.set(
        cocoHome.x + Math.cos(angle) * 3.2,
        cocoHome.y + Math.abs(Math.sin(animTime * 8)) * 2.2,
        cocoHome.z + Math.sin(angle) * 3.2
      );
      coco.group.rotation.y = -angle;

      // Faisceau guide vers le prochain objectif non sauvé
      const nextTarget = schnockisApi?.getNextObjectivePosition?.();
      if (nextTarget) {
        guideBeam.visible = true;
        guideBeamMat.opacity = Math.min(0.65, cocoDecoyTimer * 0.35);
        guideBeam.position.set(nextTarget.x, 18, nextTarget.z);
        guideBeam.scale.set(2.4, 36, 2.4);
      }
    } else {
      guideBeam.visible = false;
      coco.group.position.lerp(cocoHome, Math.min(1, dt * 4));
      coco.group.position.y = cocoHome.y + Math.abs(Math.sin(animTime * 3.5)) * 0.45;
      coco.group.lookAt(bp.x, coco.group.position.y, bp.z);
    }

    // --- Mise à jour POPPY ---
    poppy.tail.rotation.y = Math.sin(animTime * 4.5) * 0.3;
    poppy.beacon.rotation.z -= dt * 1.4;

    if (poppyImpactTimer > 0) {
      poppyImpactTimer = Math.max(0, poppyImpactTimer - dt);
      const t = 1 - poppyImpactTimer / 0.5;
      const s = 1 + t * 6.0;
      poppyImpactRing.scale.set(s, s, 1);
      chargeGlowMat.opacity = (1 - t) * 0.9;
      if (poppyImpactTimer === 0) poppyImpactRing.visible = false;
    }

    const distPoppy = Math.hypot(
      bp.x - poppy.group.position.x,
      bp.y - poppy.group.position.y,
      bp.z - poppy.group.position.z
    );

    if (poppyState === 'OBSERVE') {
      // Posture méfiante accroupie
      poppy.group.scale.set(1.35, 1.15, 1.42);
      poppy.group.lookAt(bp.x, poppy.group.position.y, bp.z);

      if (distPoppy < 10.5 && poppyCooldown <= 0) {
        const pylonPos = schnockisApi?.getNearestActivePylonPosition?.(poppyHome);
        if (pylonPos) {
          poppyTarget.copy(pylonPos);
        } else {
          poppyTarget.set(0, 0.2, -5);
        }
        poppyState = 'CHARGE';
        poppyCooldown = 7.0;
        poppyMet = true;
      }
    } else if (poppyState === 'CHARGE') {
      poppy.group.scale.set(1.45, 1.35, 1.55);
      const toTarget = poppyTarget.clone().sub(poppy.group.position);
      const dist = toTarget.length();
      if (dist < 1.6) {
        // Impact dévastateur !
        const destroyed = schnockisApi?.destroyNearestPylon?.(poppyTarget, 5.5);
        schnockisApi?.scatterSoldiersNear?.(poppyTarget, 18);
        poppyImpactRing.position.set(poppyTarget.x, 0.18, poppyTarget.z);
        poppyImpactRing.scale.set(1, 1, 1);
        poppyImpactRing.visible = true;
        poppyImpactTimer = 0.5;
        eventBus.emit(EVENTS.ALLY_POPPY_CHARGE, {
          destroyedPylon: Boolean(destroyed),
          position: { x: poppyTarget.x, y: poppyTarget.y, z: poppyTarget.z },
        });
        poppyState = 'RETURN';
      } else {
        toTarget.normalize();
        poppy.group.position.addScaledVector(toTarget, Math.min(dist, 28 * dt));
        poppy.group.lookAt(poppyTarget);
      }
    } else if (poppyState === 'RETURN') {
      const toHome = poppyHome.clone().sub(poppy.group.position);
      const dist = toHome.length();
      if (dist < 0.6) {
        poppy.group.position.copy(poppyHome);
        poppyState = 'OBSERVE';
      } else {
        toHome.normalize();
        poppy.group.position.addScaledVector(toHome, Math.min(dist, 14 * dt));
        poppy.group.position.y = Math.max(poppy.group.position.y, poppyHome.y * 0.5);
        poppy.group.lookAt(poppyHome);
      }
    }
  }

  return {
    root,
    getStatus() {
      return { cocoMet, poppyMet };
    },
    update,
    dispose() {
      scene.remove(root);
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
