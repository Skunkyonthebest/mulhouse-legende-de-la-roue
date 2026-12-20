import * as THREE from 'three';
import { CAT_DIMENSIONS, EVENTS } from '../contracts.js';

const PITCH_MIN = -1.2; // ~-70° vers le bas
const PITCH_MAX = 1.3; // ~+75° vers le haut
const NOMINAL_DISTANCE = 4.6; // Distance sphérique ~4,2 à 5,0 m
const MIN_DISTANCE = 1.0;
const OBSTACLE_OFFSET = 0.35;
const ARROW_LOOK_SPEED = 2.1; // rad/s aux flèches directionnelles

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Nouvelle caméra calée sur le regard du chat actif :
 * - yaw libre sur 360°, pitch borné [-1.2, +1.3] rad
 * - lookPivot ancré à la tête du chat (~0,95 m), légèrement lissé en Y
 * - coordonnées sphériques derrière le regard avec léger décalage au-dessus du chat
 * - Spring Arm anti-collision par Raycast contre bâtiments et sol (rapprochement immédiat, retour doux)
 */
export function createCatCamera(camera, eventBus, collisionMeshes = []) {
  let yaw = 0; // Regarde vers -Z (Hôtel de Ville) au départ
  let pitch = -0.14; // Légèrement incliné pour une lecture naturelle de la Place
  let currentDist = NOMINAL_DISTANCE;
  let smoothedPivotY = CAT_DIMENSIONS.headPivotHeight;
  let shakeIntensity = 0;

  const lookPivot = new THREE.Vector3(0, CAT_DIMENSIONS.headPivotHeight, 14);
  const lookTarget = new THREE.Vector3();
  const rayDir = new THREE.Vector3();
  const desiredCamPos = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();

  const unsubSlam = eventBus.on(EVENTS.SKUNK_SLAM_IMPACT, () => {
    shakeIntensity = 0.32;
  });
  const unsubPoppy = eventBus.on(EVENTS.POPPY_FUR_WAVE, () => {
    shakeIntensity = 0.24;
  });

  function update(dt, playerSnapshot, input) {
    // 1. Mise à jour des angles du regard (Souris Pointer Lock / Clic droit / Tactile / Flèches)
    const mouseSens = input.isTouchMode ? 0.0058 : 0.0025;
    if (input.lookDeltaX !== 0 || input.lookDeltaY !== 0) {
      yaw -= input.lookDeltaX * mouseSens;
      // Mouvement souris vers le haut (deltaY < 0) -> regarder vers le haut (pitch augmente)
      pitch = clamp(pitch - input.lookDeltaY * mouseSens, PITCH_MIN, PITCH_MAX);
    }

    if (input.arrowLookX !== 0 || input.arrowLookY !== 0) {
      yaw -= input.arrowLookX * ARROW_LOOK_SPEED * dt;
      pitch = clamp(pitch + input.arrowLookY * ARROW_LOOK_SPEED * dt, PITCH_MIN, PITCH_MAX);
    }

    // 2. lookPivot ancré à la tête du chat (~0,95 m), très légèrement lissé en Y
    const p = playerSnapshot.position;
    const targetPivotY = p.y + CAT_DIMENSIONS.headPivotHeight;
    smoothedPivotY += (targetPivotY - smoothedPivotY) * Math.min(1, dt * 18);
    lookPivot.set(p.x, smoothedPivotY, p.z);

    // 3. Direction depuis le pivot vers l'arrière du regard (coordonnées sphériques)
    // Regard avant = (-sin(yaw)*cos(pitch), sin(pitch), -cos(yaw)*cos(pitch))
    // Caméra derrière le regard = -forward = (sin(yaw)*cos(pitch), -sin(pitch), cos(yaw)*cos(pitch))
    const cosPitch = Math.cos(pitch);
    rayDir.set(Math.sin(yaw) * cosPitch, -Math.sin(pitch), Math.cos(yaw) * cosPitch).normalize();

    // Léger décalage au-dessus du chat pour ne jamais masquer la visée vers le bas
    const verticalLift = pitch < 0 ? 0.42 : 0.26;
    const pivotOrigin = lookPivot.clone();
    pivotOrigin.y += verticalLift;

    // 4. Spring Arm anti-collision (Raycast contre bâtiments & sol)
    let targetDist = NOMINAL_DISTANCE;
    if (collisionMeshes.length > 0) {
      raycaster.set(pivotOrigin, rayDir);
      raycaster.near = 0.05;
      raycaster.far = NOMINAL_DISTANCE + 0.4;
      const hits = raycaster.intersectObjects(collisionMeshes, false);
      if (hits.length > 0) {
        const clampedHit = Math.max(MIN_DISTANCE, hits[0].distance - OBSTACLE_OFFSET);
        if (clampedHit < targetDist) {
          targetDist = clampedHit;
        }
      }
    }

    // Rapprochement immédiat devant l'obstacle, retour fluide quand la vue se dégage
    if (targetDist < currentDist) {
      currentDist = targetDist;
    } else {
      currentDist += (targetDist - currentDist) * Math.min(1, dt * 8);
    }

    desiredCamPos.copy(pivotOrigin).addScaledVector(rayDir, currentDist);

    // Empêche la caméra de passer sous le sol quand on regarde fortement vers le haut (pitch > 0)
    if (desiredCamPos.y < 0.38) {
      desiredCamPos.y = 0.38;
    }

    // Micro-secousse caméra lors des impacts puissants
    if (shakeIntensity > 0.005) {
      desiredCamPos.x += (Math.random() - 0.5) * shakeIntensity;
      desiredCamPos.y += (Math.random() - 0.5) * shakeIntensity;
      shakeIntensity *= Math.exp(-10 * dt);
    } else {
      shakeIntensity = 0;
    }

    camera.position.copy(desiredCamPos);

    // La caméra regarde dans la direction exacte du regard du chat depuis le pivot
    lookTarget.set(
      pivotOrigin.x - Math.sin(yaw) * cosPitch * 12,
      pivotOrigin.y + Math.sin(pitch) * 12,
      pivotOrigin.z - Math.cos(yaw) * cosPitch * 12
    );
    camera.lookAt(lookTarget);
  }

  return {
    getAngles() {
      return { yaw, pitch };
    },
    update,
    dispose() {
      unsubSlam();
      unsubPoppy();
    },
  };
}
