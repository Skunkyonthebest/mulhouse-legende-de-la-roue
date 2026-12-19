import * as THREE from 'three';
import { EVENTS } from '../contracts.js';

const STRIKE_RANGE = 42; // Portée généreuse pour le confort PC + Mobile
const STRIKE_SPEED = 46;

/**
 * Crée Edgar, le corbeau éclaireur du Temple Saint-Étienne.
 * Il orbite autour de Bob & Skunk et plonge en piqué sur les bulles de lévitation
 * et les mini-soucoupes dès que le joueur active son action (E / Clic / Bouton Edgar).
 */
export function createEdgarCompanion(scene, eventBus) {
  const root = new THREE.Group();
  root.name = 'EdgarCompanion';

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

  const featherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x182136,
      roughness: 0.45,
      metalness: 0.35,
    })
  );
  const beakMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.5 })
  );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0x996d00,
      emissiveIntensity: 0.7,
    })
  );

  // Corps profilé
  const bodyGeo = trackGeo(new THREE.SphereGeometry(0.42, 10, 8));
  const body = new THREE.Mesh(bodyGeo, featherMat);
  body.scale.set(0.85, 0.75, 1.55);
  body.castShadow = true;
  root.add(body);

  // Tête + bec
  const headGeo = trackGeo(new THREE.SphereGeometry(0.26, 8, 8));
  const head = new THREE.Mesh(headGeo, featherMat);
  head.position.set(0, 0.22, 0.52);
  root.add(head);

  const beakGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.42, 5));
  const beak = new THREE.Mesh(beakGeo, beakMat);
  beak.rotation.x = Math.PI * 0.5;
  beak.position.set(0, 0.19, 0.85);
  root.add(beak);

  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.045, 6, 6));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(side * 0.16, 0.28, 0.65);
    root.add(eye);
  }

  // Queue en éventail
  const tailGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.08, 0.68));
  const tail = new THREE.Mesh(tailGeo, featherMat);
  tail.position.set(0, 0.02, -0.78);
  tail.rotation.x = 0.15;
  root.add(tail);

  // Ailes articulées
  const wingGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.08, 0.52));
  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-0.28, 0.08, 0.05);
  const leftWing = new THREE.Mesh(wingGeo, featherMat);
  leftWing.position.set(-0.55, 0, 0);
  leftWing.castShadow = true;
  leftWingPivot.add(leftWing);
  root.add(leftWingPivot);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.28, 0.08, 0.05);
  const rightWing = new THREE.Mesh(wingGeo, featherMat);
  rightWing.position.set(0.55, 0, 0);
  rightWing.castShadow = true;
  rightWingPivot.add(rightWing);
  root.add(rightWingPivot);

  root.position.set(4, 7, 12);
  scene.add(root);

  let orbitAngle = 0;
  let flapTime = 0;
  let strikeTarget = null; // { id, type, position, onHit }
  let strikeCooldown = 0;
  const desiredPos = new THREE.Vector3();
  const targetVec = new THREE.Vector3();

  function triggerStrike(playerPos, targets) {
    if (strikeTarget || strikeCooldown > 0) return false;

    let best = null;
    let bestDistSq = STRIKE_RANGE * STRIKE_RANGE;
    for (const t of targets) {
      const dx = t.position.x - playerPos.x;
      const dy = t.position.y - (playerPos.y + 2.5);
      const dz = t.position.z - playerPos.z;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = t;
      }
    }

    if (!best) {
      // Même sans cible à portée, Edgar fait un petit piqué éclaireur joyeux
      eventBus.emit(EVENTS.EDGAR_STRIKE, { hasTarget: false, position: { ...root.position } });
      strikeCooldown = 0.45;
      return false;
    }

    strikeTarget = best;
    eventBus.emit(EVENTS.EDGAR_STRIKE, {
      hasTarget: true,
      targetType: best.type,
      position: { ...best.position },
    });
    return true;
  }

  function update(dt, playerSnapshot, input, aerialTargets = []) {
    flapTime += dt;
    if (strikeCooldown > 0) strikeCooldown = Math.max(0, strikeCooldown - dt);

    if (input.edgarJustPressed) {
      triggerStrike(playerSnapshot.position, aerialTargets);
    }

    if (strikeTarget) {
      targetVec.set(
        strikeTarget.position.x,
        strikeTarget.position.y,
        strikeTarget.position.z
      );
      const toTarget = targetVec.clone().sub(root.position);
      const dist = toTarget.length();
      if (dist <= 1.8) {
        strikeTarget.onHit?.();
        strikeTarget = null;
        strikeCooldown = 0.32;
      } else {
        toTarget.normalize();
        root.position.addScaledVector(toTarget, Math.min(dist, STRIKE_SPEED * dt));
        root.lookAt(targetVec);
      }
      const fastFlap = Math.sin(flapTime * 28) * 0.78;
      leftWingPivot.rotation.z = fastFlap;
      rightWingPivot.rotation.z = -fastFlap;
      return;
    }

    // Vol orbital fluide autour de Bob & Skunk
    orbitAngle += dt * 1.45;
    const p = playerSnapshot.position;
    desiredPos.set(
      p.x + Math.cos(orbitAngle) * 4.4,
      p.y + 5.4 + Math.sin(flapTime * 2.6) * 0.55,
      p.z + Math.sin(orbitAngle) * 4.4
    );

    const prevX = root.position.x;
    const prevZ = root.position.z;
    root.position.lerp(desiredPos, Math.min(1, dt * 4.5));

    const moveX = root.position.x - prevX;
    const moveZ = root.position.z - prevZ;
    if (Math.hypot(moveX, moveZ) > 0.002) {
      root.rotation.y = Math.atan2(moveX, moveZ);
      root.rotation.x = 0;
    }

    const flap = Math.sin(flapTime * 11) * 0.52;
    leftWingPivot.rotation.z = flap;
    rightWingPivot.rotation.z = -flap;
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
