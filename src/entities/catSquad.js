import * as THREE from 'three';
import { CAT_IDS, PLAYER_STATES } from '../contracts.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function wrapAngle(a) {
  let diff = ((a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Construit les 3 modèles Three.js procéduraux distincts (~0,85 à 1,0 m de haut) :
 * - Skunk : chat gris légèrement grassouillet, lunettes d'aviateur, foulard rouge.
 * - Coco  : chatte blanche et noire, silhouette fine et élancée (sans foulard).
 * - Poppy : chatte blanche et noire, silhouette plus fluffy/ronde (sans foulard).
 *
 * Chaque chat expose un sous-groupe `head` pivotant pour suivre le regard de la caméra.
 */
export function createCatSquad(scene) {
  const root = new THREE.Group();
  root.name = 'CatSquad';
  const rig = new THREE.Group();
  root.add(rig);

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

  // --- Matériaux partagés ---
  const greyFurMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6c7380, roughness: 0.78 }));
  const greyBellyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f97a6, roughness: 0.82 }));
  const whiteFurMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.78 }));
  const blackPatchMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x252730, roughness: 0.72 }));
  const scarfRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc9242b, roughness: 0.62 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9a145, metalness: 0.65, roughness: 0.35 }));
  const lensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x80dcff,
      emissive: 0x1d587a,
      emissiveIntensity: 0.45,
      metalness: 0.3,
      roughness: 0.15,
    })
  );
  const greenEyeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9ce655, emissive: 0x366e10, emissiveIntensity: 0.45 })
  );
  const amberEyeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffcb47, emissive: 0x7d4c00, emissiveIntensity: 0.45 })
  );
  const noseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeb9ca8, roughness: 0.6 }));
  const staticPawMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4de1ff,
      emissive: 0x24b8ff,
      emissiveIntensity: 0,
      roughness: 0.3,
    })
  );

  // Géométries partagées
  const sphereGeo = trackGeo(new THREE.SphereGeometry(1, 14, 12));
  const boxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const earGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.24, 4));
  const torusGeo = trackGeo(new THREE.TorusGeometry(1, 0.22, 8, 16));
  const lensCircleGeo = trackGeo(new THREE.CircleGeometry(0.085, 12));

  const cast = (m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  function buildCatModel({
    id,
    bodyMat,
    bellyMat = null,
    eyeMat,
    bodyScale,
    headScale,
    legHeight,
    legThickness,
    tailScale,
    hasPatches = false,
    fluffy = false,
    hasScarf = false,
    hasGoggles = false,
  }) {
    const group = new THREE.Group();
    group.name = `Cat_${id}`;

    const bodyPivot = new THREE.Group();
    bodyPivot.position.set(0, legHeight + bodyScale[1] * 0.65, 0);
    group.add(bodyPivot);

    // Torse
    const torso = cast(new THREE.Mesh(sphereGeo, bodyMat));
    torso.scale.set(...bodyScale);
    bodyPivot.add(torso);

    if (bellyMat) {
      const belly = new THREE.Mesh(sphereGeo, bellyMat);
      belly.scale.set(bodyScale[0] * 0.78, bodyScale[1] * 0.72, bodyScale[2] * 0.8);
      belly.position.set(0, -bodyScale[1] * 0.22, 0.03);
      bodyPivot.add(belly);
    }

    if (fluffy) {
      // Collerette/poitrail duveteux pour Poppy
      const fluffChest = cast(new THREE.Mesh(sphereGeo, bodyMat));
      fluffChest.scale.set(bodyScale[0] * 0.85, bodyScale[1] * 0.78, bodyScale[2] * 0.55);
      fluffChest.position.set(0, 0.04, bodyScale[2] * 0.52);
      bodyPivot.add(fluffChest);
    }

    if (hasPatches) {
      const dorsalPatch = new THREE.Mesh(sphereGeo, blackPatchMat);
      dorsalPatch.scale.set(bodyScale[0] * 0.72, bodyScale[1] * 0.65, bodyScale[2] * 0.45);
      dorsalPatch.position.set(0, bodyScale[1] * 0.42, -0.05);
      bodyPivot.add(dorsalPatch);

      const hipPatch = new THREE.Mesh(sphereGeo, blackPatchMat);
      hipPatch.scale.set(bodyScale[0] * 0.52, bodyScale[1] * 0.5, bodyScale[2] * 0.35);
      hipPatch.position.set(bodyScale[0] * 0.3, 0.05, -bodyScale[2] * 0.42);
      bodyPivot.add(hipPatch);
    }

    // Foulard rouge (Skunk uniquement)
    let scarfTailPivot = null;
    if (hasScarf) {
      const scarf = cast(new THREE.Mesh(torusGeo, scarfRedMat));
      scarf.scale.setScalar(0.24);
      scarf.rotation.x = Math.PI * 0.45;
      scarf.position.set(0, bodyScale[1] * 0.45, bodyScale[2] * 0.55);
      bodyPivot.add(scarf);

      scarfTailPivot = new THREE.Group();
      scarfTailPivot.position.set(0, bodyScale[1] * 0.42, bodyScale[2] * 0.32);
      bodyPivot.add(scarfTailPivot);
      const scarfTail = cast(new THREE.Mesh(boxGeo, scarfRedMat));
      scarfTail.scale.set(0.14, 0.05, 0.44);
      scarfTail.position.set(0.1, 0.04, -0.2);
      scarfTail.rotation.y = 0.25;
      scarfTailPivot.add(scarfTail);
    }

    // --- Sous-groupe HEAD pivotant pour suivre le regard de la caméra ---
    const head = new THREE.Group();
    head.name = 'head';
    head.rotation.order = 'YXZ';
    head.position.set(0, bodyScale[1] * 0.72, bodyScale[2] * 0.68);
    bodyPivot.add(head);

    const cranium = cast(new THREE.Mesh(sphereGeo, bodyMat));
    cranium.scale.set(headScale * (fluffy ? 1.12 : 1.0), headScale * 0.96, headScale * 1.04);
    head.add(cranium);

    if (fluffy) {
      // Joues duveteuses pour Poppy
      for (const side of [-1, 1]) {
        const cheek = new THREE.Mesh(sphereGeo, bodyMat);
        cheek.scale.set(headScale * 0.55, headScale * 0.45, headScale * 0.48);
        cheek.position.set(side * headScale * 0.62, -headScale * 0.14, headScale * 0.15);
        head.add(cheek);
      }
    }

    if (hasPatches) {
      const headPatch = new THREE.Mesh(sphereGeo, blackPatchMat);
      headPatch.scale.set(
        headScale * (fluffy ? 1.02 : 0.76),
        headScale * 0.56,
        headScale * (fluffy ? 0.85 : 0.72)
      );
      headPatch.position.set(0, headScale * 0.46, headScale * 0.06);
      head.add(headPatch);
    }

    // Oreilles
    const earMat = hasPatches ? blackPatchMat : bodyMat;
    for (const side of [-1, 1]) {
      const ear = cast(new THREE.Mesh(earGeo, earMat));
      ear.position.set(side * headScale * 0.58, headScale * 0.98, -headScale * 0.04);
      ear.rotation.z = -side * 0.22;
      head.add(ear);
    }

    // Museau & nez
    const nose = new THREE.Mesh(sphereGeo, noseMat);
    nose.scale.setScalar(0.042);
    nose.position.set(0, -headScale * 0.08, headScale * 1.02);
    head.add(nose);

    // Yeux
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(sphereGeo, eyeMat);
      eye.scale.setScalar(0.058);
      eye.position.set(side * headScale * 0.38, headScale * 0.08, headScale * 0.92);
      head.add(eye);
    }

    // Lunettes d'aviateur (Skunk uniquement)
    if (hasGoggles) {
      const strap = new THREE.Mesh(torusGeo, brassMat);
      strap.scale.set(headScale * 1.02, headScale * 1.02, headScale * 0.25);
      strap.rotation.x = Math.PI * 0.5;
      strap.position.set(0, headScale * 0.45, 0);
      head.add(strap);

      for (const side of [-1, 1]) {
        const rim = new THREE.Mesh(torusGeo, brassMat);
        rim.scale.setScalar(0.095);
        rim.position.set(side * headScale * 0.38, headScale * 0.48, headScale * 0.86);
        head.add(rim);

        const lens = new THREE.Mesh(lensCircleGeo, lensMat);
        lens.position.set(side * headScale * 0.38, headScale * 0.48, headScale * 0.88);
        head.add(lens);
      }
    }

    // Queue articulée
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, bodyScale[1] * 0.25, -bodyScale[2] * 0.82);
    bodyPivot.add(tailPivot);
    const tailMat = hasPatches ? blackPatchMat : bodyMat;
    const tail = cast(new THREE.Mesh(sphereGeo, tailMat));
    tail.scale.set(...tailScale);
    tail.position.set(0, tailScale[2] * 0.48, -tailScale[2] * 0.62);
    tail.rotation.x = 0.65;
    tailPivot.add(tail);

    // 4 pattes articulées + coussinets statiques
    const legs = [];
    const legOffsets = [
      [-bodyScale[0] * 0.52, bodyScale[2] * 0.48],
      [bodyScale[0] * 0.52, bodyScale[2] * 0.48],
      [-bodyScale[0] * 0.52, -bodyScale[2] * 0.48],
      [bodyScale[0] * 0.52, -bodyScale[2] * 0.48],
    ];
    for (const [lx, lz] of legOffsets) {
      const hip = new THREE.Group();
      hip.position.set(lx, legHeight, lz);
      group.add(hip);

      const limb = cast(new THREE.Mesh(boxGeo, bodyMat));
      limb.scale.set(legThickness, legHeight, legThickness * 1.1);
      limb.position.set(0, -legHeight * 0.5, 0);
      hip.add(limb);

      const pad = new THREE.Mesh(boxGeo, staticPawMat);
      pad.scale.set(legThickness * 1.05, 0.05, legThickness * 1.25);
      pad.position.set(0, -legHeight + 0.02, 0.02);
      hip.add(pad);

      legs.push(hip);
    }

    return {
      id,
      group,
      bodyPivot,
      head,
      tailPivot,
      scarfTailPivot,
      legs,
      baseBodyY: legHeight + bodyScale[1] * 0.65,
    };
  }

  // Création des 3 modèles distincts (~0,85 à 0,98 m de hauteur visuelle)
  const models = {
    [CAT_IDS.SKUNK]: buildCatModel({
      id: CAT_IDS.SKUNK,
      bodyMat: greyFurMat,
      bellyMat: greyBellyMat,
      eyeMat: greenEyeMat,
      bodyScale: [0.34, 0.28, 0.52], // Légèrement grassouillet
      headScale: 0.26,
      legHeight: 0.34,
      legThickness: 0.12,
      tailScale: [0.075, 0.075, 0.42],
      hasPatches: false,
      fluffy: false,
      hasScarf: true,
      hasGoggles: true,
    }),
    [CAT_IDS.COCO]: buildCatModel({
      id: CAT_IDS.COCO,
      bodyMat: whiteFurMat,
      eyeMat: greenEyeMat,
      bodyScale: [0.24, 0.22, 0.54], // Fine et élancée
      headScale: 0.23,
      legHeight: 0.42, // Pattes plus longues et agiles
      legThickness: 0.095,
      tailScale: [0.055, 0.055, 0.48],
      hasPatches: true,
      fluffy: false,
      hasScarf: false,
      hasGoggles: false,
    }),
    [CAT_IDS.POPPY]: buildCatModel({
      id: CAT_IDS.POPPY,
      bodyMat: whiteFurMat,
      eyeMat: amberEyeMat,
      bodyScale: [0.38, 0.31, 0.54], // Plus fluffy et ronde
      headScale: 0.27,
      legHeight: 0.32,
      legThickness: 0.13,
      tailScale: [0.13, 0.14, 0.46], // Queue très touffue
      hasPatches: true,
      fluffy: true,
      hasScarf: false,
      hasGoggles: false,
    }),
  };

  for (const m of Object.values(models)) {
    rig.add(m.group);
    m.group.visible = m.id === CAT_IDS.SKUNK;
  }

  scene.add(root);

  let animTime = 0;

  function update(dt, snapshot, cameraAngles) {
    animTime += dt;

    // Affiche uniquement le chat actif
    for (const m of Object.values(models)) {
      m.group.visible = m.id === snapshot.activeCatId;
    }
    const active = models[snapshot.activeCatId] || models[CAT_IDS.SKUNK];

    root.position.set(snapshot.position.x, snapshot.position.y, snapshot.position.z);
    root.rotation.y = snapshot.heading;

    const isWall = snapshot.state === PLAYER_STATES.WALL_CLING;
    const isAir = snapshot.state === PLAYER_STATES.AIR;
    const speedRatio = Math.min(1, snapshot.speedHorizontal / 14);

    // Inclinaison en escalade, dash ou slam
    const targetPitch = isWall
      ? -Math.PI * 0.45
      : snapshot.isSlamming
        ? 0.72
        : snapshot.isDashing
          ? -cameraAngles.pitch * 0.5
          : 0;
    rig.rotation.x += (targetPitch - rig.rotation.x) * Math.min(1, dt * 16);

    // Squash & stretch (charge saut, charge Poppy, switch bounce, dash)
    let targetScaleY = 1.0;
    let targetScaleXZ = 1.0;
    if (snapshot.switchBounceTimer > 0) {
      const b = Math.sin((snapshot.switchBounceTimer / 0.25) * Math.PI);
      targetScaleY = 1 + b * 0.26;
      targetScaleXZ = 1 - b * 0.14;
    } else if (snapshot.isPoppyCharging) {
      targetScaleY = 0.68 - snapshot.poppyChargeRatio * 0.12;
      targetScaleXZ = 1.2 + snapshot.poppyChargeRatio * 0.16;
    } else if (snapshot.isChargingJump) {
      targetScaleY = 1 - snapshot.jumpChargeRatio * 0.28;
      targetScaleXZ = 1 + snapshot.jumpChargeRatio * 0.18;
    } else if (snapshot.isDashing) {
      targetScaleY = 0.85;
      targetScaleXZ = 0.92;
    } else if (isAir && snapshot.velocity.y > 5) {
      targetScaleY = 1.14;
      targetScaleXZ = 0.92;
    }

    rig.scale.y += (targetScaleY - rig.scale.y) * Math.min(1, dt * 18);
    rig.scale.x += (targetScaleXZ - rig.scale.x) * Math.min(1, dt * 18);
    rig.scale.z += (targetScaleXZ - rig.scale.z) * Math.min(1, dt * 18);

    // Animation des pattes et de la queue
    const strideFreq = isWall ? 14 : snapshot.isSprinting ? 17 : 12;
    const strideAmp = isAir ? 0.42 : speedRatio * 0.78;
    active.legs[0].rotation.x = Math.sin(animTime * strideFreq) * strideAmp;
    active.legs[1].rotation.x = Math.sin(animTime * strideFreq + 0.5) * strideAmp;
    active.legs[2].rotation.x = -Math.sin(animTime * strideFreq) * strideAmp;
    active.legs[3].rotation.x = -Math.sin(animTime * strideFreq + 0.5) * strideAmp;

    active.bodyPivot.position.y =
      active.baseBodyY +
      (isAir ? 0 : Math.abs(Math.sin(animTime * strideFreq)) * speedRatio * 0.08);
    active.tailPivot.rotation.y =
      Math.sin(animTime * (isAir ? 7 : strideFreq * 0.55)) * (0.25 + speedRatio * 0.35);

    if (active.scarfTailPivot) {
      active.scarfTailPivot.rotation.y = Math.sin(animTime * 11) * (0.18 + speedRatio * 0.4);
    }

    // --- Suivi temps réel du regard de la caméra sur le sous-groupe `head` (ordre YXZ) ---
    // Convention unifiée : cameraAngles.yaw et snapshot.heading utilisent le même repère (+Z = 0, -Z = PI)
    const relYaw = clamp(wrapAngle(cameraAngles.yaw - snapshot.heading), -1.05, 1.05);
    // pitch > 0 regarde vers le haut -> en repère local Three.js (+Z devant), rotation.x négatif lève la tête
    const rawRelPitch = isWall
      ? -cameraAngles.pitch * 0.55 - rig.rotation.x * 0.5
      : -cameraAngles.pitch * 0.82;
    const relPitch = clamp(rawRelPitch, -1.05, 0.72);

    active.head.rotation.y += (relYaw - active.head.rotation.y) * Math.min(1, dt * 20);
    active.head.rotation.x += (relPitch - active.head.rotation.x) * Math.min(1, dt * 20);

    // Lueur statique sous les pattes en WALL_CLING ou pendant charge Poppy
    const targetGlow = isWall || snapshot.isPoppyCharging || snapshot.isDashing ? 2.4 : 0.15;
    staticPawMat.emissiveIntensity +=
      (targetGlow - staticPawMat.emissiveIntensity) * Math.min(1, dt * 12);
  }

  return {
    root,
    update,
    dispose() {
      scene.remove(root);
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
    },
  };
}
