import * as THREE from 'three';
import { PLAYER_STATES } from '../contracts.js';

/**
 * Crée la silhouette 3D stylisée et articulée de Bob (T-Rex rouge 3,5 m)
 * et Skunk (chat gris à lunettes d'aviateur sur la selle).
 */
export function createBobAndSkunk(scene) {
  const root = new THREE.Group();
  root.name = 'BobAndSkunk';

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

  // --- Matériaux de Bob ---
  const redSkinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc9352b, roughness: 0.62 })
  );
  const bellyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6b58a, roughness: 0.75 })
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6e4326, roughness: 0.72 })
  );
  const scarfMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xb81d24, roughness: 0.65 })
  );
  const eyeYellowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd24d,
      emissive: 0x6e4a00,
      emissiveIntensity: 0.4,
      roughness: 0.3,
    })
  );
  const clawMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x261d1c, roughness: 0.5 })
  );
  const magnetGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4de1ff,
      emissive: 0x24b8ff,
      emissiveIntensity: 0,
      roughness: 0.3,
    })
  );

  // --- Matériaux de Skunk ---
  const skunkGreyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x686e78, roughness: 0.78 })
  );
  const skunkGreenEyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9de655,
      emissive: 0x3b6e12,
      emissiveIntensity: 0.35,
    })
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd49c46, metalness: 0.65, roughness: 0.35 })
  );
  const lensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7fd8ff,
      emissive: 0x1b4f70,
      emissiveIntensity: 0.35,
      metalness: 0.3,
      roughness: 0.15,
    })
  );

  const shadow = (mesh) => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  // --- Corps de Bob (hauteur totale ~3,5 m) ---
  const bodyGroup = new THREE.Group();
  bodyGroup.position.set(0, 1.85, 0);
  rig.add(bodyGroup);

  const torsoGeo = trackGeo(new THREE.BoxGeometry(1.15, 1.25, 2.05));
  const torso = shadow(new THREE.Mesh(torsoGeo, redSkinMat));
  torso.rotation.x = -0.18;
  bodyGroup.add(torso);

  const bellyGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.9, 1.6));
  const belly = shadow(new THREE.Mesh(bellyGeo, bellyMat));
  belly.position.set(0, -0.22, 0.12);
  belly.rotation.x = -0.18;
  bodyGroup.add(belly);

  // Tête + mâchoire articulée
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.85, 1.02);
  bodyGroup.add(headPivot);

  const skullGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.72, 1.22));
  const skull = shadow(new THREE.Mesh(skullGeo, redSkinMat));
  skull.position.set(0, 0.25, 0.35);
  headPivot.add(skull);

  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.05, 0.1);
  headPivot.add(jawPivot);
  const jawGeo = trackGeo(new THREE.BoxGeometry(0.72, 0.28, 1.02));
  const jaw = shadow(new THREE.Mesh(jawGeo, redSkinMat));
  jaw.position.set(0, -0.08, 0.36);
  jawPivot.add(jaw);

  // Yeux de Bob
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 8));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeYellowMat);
    eye.position.set(side * 0.42, 0.42, 0.55);
    headPivot.add(eye);
  }

  // Foulard rouge de Bob + pans flottants
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.55, 0.12, 8, 14));
  const collar = shadow(new THREE.Mesh(collarGeo, scarfMat));
  collar.rotation.x = Math.PI * 0.45;
  collar.position.set(0, 0.55, 0.82);
  bodyGroup.add(collar);

  const scarfTailPivot = new THREE.Group();
  scarfTailPivot.position.set(0, 0.55, 0.45);
  bodyGroup.add(scarfTailPivot);
  const scarfTailGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.12, 0.95));
  const scarfTail = shadow(new THREE.Mesh(scarfTailGeo, scarfMat));
  scarfTail.position.set(0.22, 0.08, -0.45);
  scarfTail.rotation.y = 0.25;
  scarfTailPivot.add(scarfTail);

  // Petits bras de T-Rex
  const armGeo = trackGeo(new THREE.BoxGeometry(0.2, 0.55, 0.26));
  for (const side of [-1, 1]) {
    const arm = shadow(new THREE.Mesh(armGeo, redSkinMat));
    arm.position.set(side * 0.62, -0.1, 0.85);
    arm.rotation.x = -0.65;
    bodyGroup.add(arm);
  }

  // Queue articulée
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.05, -0.95);
  bodyGroup.add(tailPivot);
  const tailSeg1Geo = trackGeo(new THREE.BoxGeometry(0.75, 0.72, 1.35));
  const tailSeg1 = shadow(new THREE.Mesh(tailSeg1Geo, redSkinMat));
  tailSeg1.position.set(0, 0, -0.6);
  tailPivot.add(tailSeg1);
  const tailSeg2Geo = trackGeo(new THREE.ConeGeometry(0.36, 1.45, 6));
  const tailSeg2 = shadow(new THREE.Mesh(tailSeg2Geo, redSkinMat));
  tailSeg2.rotation.x = -Math.PI * 0.5;
  tailSeg2.position.set(0, -0.04, -1.85);
  tailPivot.add(tailSeg2);

  // Selle en cuir
  const saddleGeo = trackGeo(new THREE.BoxGeometry(1.22, 0.22, 0.95));
  const saddle = shadow(new THREE.Mesh(saddleGeo, leatherMat));
  saddle.position.set(0, 0.68, -0.05);
  bodyGroup.add(saddle);

  // --- Jambes articulées + coussinets magnétiques ---
  const thighGeo = trackGeo(new THREE.BoxGeometry(0.46, 1.05, 0.62));
  const shinGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.85, 0.44));
  const footGeo = trackGeo(new THREE.BoxGeometry(0.5, 0.22, 0.78));
  const magnetPadGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.08, 0.72));

  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.64, 1.55, -0.1);
    rig.add(hip);

    const thigh = shadow(new THREE.Mesh(thighGeo, redSkinMat));
    thigh.position.set(0, -0.45, 0.05);
    hip.add(thigh);

    const shin = shadow(new THREE.Mesh(shinGeo, redSkinMat));
    shin.position.set(0, -1.1, -0.08);
    hip.add(shin);

    const foot = shadow(new THREE.Mesh(footGeo, clawMat));
    foot.position.set(0, -1.44, 0.14);
    hip.add(foot);

    const pad = new THREE.Mesh(magnetPadGeo, magnetGlowMat);
    pad.position.set(0, -1.52, 0.14);
    hip.add(pad);

    return hip;
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // --- Skunk (Chat gris grassouillet sur la selle) ---
  const skunkGroup = new THREE.Group();
  skunkGroup.position.set(0, 0.86, -0.05);
  bodyGroup.add(skunkGroup);

  const skunkBodyGeo = trackGeo(new THREE.SphereGeometry(0.38, 12, 10));
  const skunkBody = shadow(new THREE.Mesh(skunkBodyGeo, skunkGreyMat));
  skunkBody.scale.set(1.05, 0.92, 1.15);
  skunkBody.position.set(0, 0.28, 0);
  skunkGroup.add(skunkBody);

  const skunkHeadGeo = trackGeo(new THREE.SphereGeometry(0.3, 12, 10));
  const skunkHead = shadow(new THREE.Mesh(skunkHeadGeo, skunkGreyMat));
  skunkHead.position.set(0, 0.72, 0.16);
  skunkGroup.add(skunkHead);

  // Oreilles de chat
  const earGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.22, 4));
  for (const side of [-1, 1]) {
    const ear = shadow(new THREE.Mesh(earGeo, skunkGreyMat));
    ear.position.set(side * 0.18, 0.98, 0.15);
    ear.rotation.z = -side * 0.2;
    skunkGroup.add(ear);
  }

  // Yeux verts de Skunk
  const skunkEyeGeo = trackGeo(new THREE.SphereGeometry(0.055, 8, 8));
  for (const side of [-1, 1]) {
    const sEye = new THREE.Mesh(skunkEyeGeo, skunkGreenEyeMat);
    sEye.position.set(side * 0.11, 0.72, 0.42);
    skunkGroup.add(sEye);
  }

  // Lunettes d'aviateur sur le front de Skunk
  const goggleRimGeo = trackGeo(new THREE.TorusGeometry(0.09, 0.025, 6, 12));
  const goggleLensGeo = trackGeo(new THREE.CircleGeometry(0.08, 10));
  for (const side of [-1, 1]) {
    const rim = new THREE.Mesh(goggleRimGeo, brassMat);
    rim.position.set(side * 0.11, 0.86, 0.39);
    skunkGroup.add(rim);
    const lens = new THREE.Mesh(goggleLensGeo, lensMat);
    lens.position.set(side * 0.11, 0.86, 0.4);
    skunkGroup.add(lens);
  }

  // Foulard rouge de Skunk
  const skunkScarfGeo = trackGeo(new THREE.TorusGeometry(0.24, 0.06, 6, 12));
  const skunkScarf = new THREE.Mesh(skunkScarfGeo, scarfMat);
  skunkScarf.rotation.x = Math.PI * 0.48;
  skunkScarf.position.set(0, 0.52, 0.12);
  skunkGroup.add(skunkScarf);

  // Queue de Skunk
  const skunkTailGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.07, 0.65, 6));
  const skunkTail = shadow(new THREE.Mesh(skunkTailGeo, skunkGreyMat));
  skunkTail.position.set(0, 0.42, -0.45);
  skunkTail.rotation.x = -0.65;
  skunkGroup.add(skunkTail);

  scene.add(root);

  let animTime = 0;

  function update(dt, snapshot) {
    animTime += dt;

    root.position.set(snapshot.position.x, snapshot.position.y, snapshot.position.z);
    root.rotation.y = snapshot.heading;

    const isWall = snapshot.state === PLAYER_STATES.WALL_CLING;
    const isAir = snapshot.state === PLAYER_STATES.AIR;
    const speedRatio = Math.min(1, snapshot.speedHorizontal / 14);

    // Inclinaison de Bob en escalade magnétique ou en slam
    const targetPitch = isWall ? -Math.PI * 0.42 : snapshot.isSlamming ? 0.55 : 0;
    rig.rotation.x += (targetPitch - rig.rotation.x) * Math.min(1, dt * 14);

    // Squash & stretch pendant la charge du saut
    const charge = snapshot.jumpChargeRatio;
    const targetScaleY = snapshot.isChargingJump
      ? 1 - charge * 0.24
      : isAir && snapshot.velocity.y > 4
        ? 1.09
        : 1.0;
    const targetScaleXZ = snapshot.isChargingJump ? 1 + charge * 0.16 : 1.0;
    rig.scale.y += (targetScaleY - rig.scale.y) * Math.min(1, dt * 16);
    rig.scale.x += (targetScaleXZ - rig.scale.x) * Math.min(1, dt * 16);
    rig.scale.z += (targetScaleXZ - rig.scale.z) * Math.min(1, dt * 16);

    // Animation des pattes, de la queue et du foulard
    const strideFreq = isWall ? 11 : snapshot.isSprinting ? 14 : 10;
    const strideAmp = isAir ? 0.35 : speedRatio * 0.72;
    leftLeg.rotation.x = Math.sin(animTime * strideFreq) * strideAmp;
    rightLeg.rotation.x = -Math.sin(animTime * strideFreq) * strideAmp;

    bodyGroup.position.y =
      1.85 + (isAir ? 0 : Math.abs(Math.sin(animTime * strideFreq)) * speedRatio * 0.16);
    tailPivot.rotation.y = Math.sin(animTime * (isAir ? 6 : strideFreq * 0.5)) * (0.18 + speedRatio * 0.22);
    scarfTailPivot.rotation.y = Math.sin(animTime * 9) * (0.15 + speedRatio * 0.35);

    // Mâchoire ouverte lors du saut chargé ou du slam
    const targetJaw = snapshot.isSlamming ? 0.45 : snapshot.isChargingJump ? 0.15 + charge * 0.25 : 0.04;
    jawPivot.rotation.x += (targetJaw - jawPivot.rotation.x) * Math.min(1, dt * 14);

    // Skunk se penche en avant quand Bob fonce
    skunkGroup.rotation.x = speedRatio * 0.2 + (snapshot.isChargingJump ? 0.18 : 0);
    skunkTail.rotation.z = Math.sin(animTime * 5) * 0.25;

    // Lueur magnétique sous les pattes en WALL_CLING
    const targetGlow = isWall ? 2.2 : 0;
    magnetGlowMat.emissiveIntensity +=
      (targetGlow - magnetGlowMat.emissiveIntensity) * Math.min(1, dt * 12);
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
