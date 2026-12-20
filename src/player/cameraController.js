import * as THREE from 'three';
import { CAT_DIMENSIONS, EVENTS, PLAYER_STATES } from '../contracts.js';

const PITCH_MIN = -1.15; // ~-66° vers le bas
const PITCH_MAX = 1.42; // ~+81° quasi à la verticale vers le ciel
const NOMINAL_DISTANCE = 4.6;
const UP_LOOK_MIN_DISTANCE = 1.55;
const UP_LOOK_MIN_HORIZ_BACK = 1.25;
const MIN_COLLISION_DISTANCE = 0.95;
const OBSTACLE_OFFSET = 0.35;

const MOUSE_SENSITIVITY_PC = 0.0042;
const TOUCH_SENSITIVITY = 0.0058;
const ARROW_LOOK_SPEED = 2.2; // rad/s
export const TANK_TURN_SPEED = 2.65; // rad/s pour Q / D (style Tank)
const MOBILE_TURN_FOLLOW_SPEED = 2.1; // rad/s sur joystick gauche mobile
const HEADING_AUTO_FOLLOW_SPEED = 6.5; // rad/s quand le chat se retourne (saut mural, demi-tour mobile, etc.)

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function lerpAngle(current, target, t) {
  const diff = wrapAngle(target - current);
  return wrapAngle(current + diff * clamp(t, 0, 1));
}

/**
 * Source de vérité unique de la caméra 3e personne calée sur le regard du chat :
 * - Convention unifiée avec le modèle du chat : forwardXZ = (sin(yaw), cos(yaw)), yaw initial = Math.PI (-Z).
 * - Mode Tank (Q/D) : fait pivoter le chat ET la caméra derrière lui (hors escalade murale).
 * - Souris libre (sans clic ni Pointer Lock) + Flèches + Tactile : ajuste yaw et pitch librement.
 * - Suivi automatique du demi-tour : dès que le chat se retourne (saut mural, joystick mobile, etc.),
 *   la caméra se replace automatiquement derrière son regard.
 * - Axe vertical non inversé, quasi à la verticale (+81°) sans jamais plonger dans le sol ni clipper le chat.
 * - Spring Arm anti-collision uniquement contre les bâtiments (jamais contre le sol).
 */
export function createCameraController(camera, eventBus, collisionMeshes = []) {
  let yaw = Math.PI; // Regarde vers -Z (Hôtel de Ville) au départ
  let pitch = -0.12; // Légère inclinaison naturelle sur la Place de la Réunion
  let currentDist = NOMINAL_DISTANCE;
  let smoothedPivotY = CAT_DIMENSIONS.headPivotHeight;
  let shakeIntensity = 0;
  let manualLookCooldown = 0;
  let lastHeading = Math.PI;

  const pivotOrigin = new THREE.Vector3(0, CAT_DIMENSIONS.headPivotHeight, 14);
  const forwardDir = new THREE.Vector3(0, 0, -1);
  const idealCamPos = new THREE.Vector3();
  const rayDir = new THREE.Vector3();
  const finalCamPos = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();

  const unsubSlam = eventBus.on(EVENTS.SKUNK_SLAM_IMPACT, () => {
    shakeIntensity = 0.32;
  });
  const unsubPoppy = eventBus.on(EVENTS.POPPY_FUR_WAVE, () => {
    shakeIntensity = 0.24;
  });

  function computeForwardDir() {
    const cosPitch = Math.cos(pitch);
    forwardDir.set(Math.sin(yaw) * cosPitch, Math.sin(pitch), Math.cos(yaw) * cosPitch).normalize();
  }

  /**
   * Phase 1 (avant catController.update) : met à jour yaw & pitch à la frame courante
   * pour supprimer tout décalage d'une frame entre la caméra, le contrôleur et la tête du chat.
   */
  function updateAngles(dt, input, playerState) {
    if (manualLookCooldown > 0) {
      manualLookCooldown = Math.max(0, manualLookCooldown - dt);
    }

    // 1. Rotation Tank par Q/D sur PC (hors escalade murale où Q/D longent la façade)
    const isWall = playerState === PLAYER_STATES.WALL_CLING;
    if (!isWall && !input.isTouchMode && input.moveX !== 0) {
      yaw = wrapAngle(yaw - input.moveX * TANK_TURN_SPEED * dt);
    }

    // 2. Sur mobile, l'inclinaison gauche/droite du joystick aide la caméra à tourner avec le chat
    if (!isWall && input.isTouchMode && Math.abs(input.moveX) > 0.15 && input.lookDeltaX === 0) {
      yaw = wrapAngle(yaw - input.moveX * MOBILE_TURN_FOLLOW_SPEED * dt);
    }

    // 3. Souris libre (ou glisser tactile) : axe vertical non inversé
    const sens = input.isTouchMode ? TOUCH_SENSITIVITY : MOUSE_SENSITIVITY_PC;
    if (input.lookDeltaX !== 0 || input.lookDeltaY !== 0) {
      yaw = wrapAngle(yaw - input.lookDeltaX * sens);
      // Souris vers le haut (lookDeltaY < 0) => pitch augmente => regarde vers le ciel
      pitch = clamp(pitch - input.lookDeltaY * sens, PITCH_MIN, PITCH_MAX);
      if (input.lookDeltaX !== 0) {
        manualLookCooldown = input.isTouchMode ? 0.35 : 0.12;
      }
    }

    // 4. Flèches directionnelles (complément clavier fluide)
    if (input.arrowLookX !== 0 || input.arrowLookY !== 0) {
      yaw = wrapAngle(yaw - input.arrowLookX * ARROW_LOOK_SPEED * dt);
      pitch = clamp(pitch + input.arrowLookY * ARROW_LOOK_SPEED * dt, PITCH_MIN, PITCH_MAX);
      if (input.arrowLookX !== 0) {
        manualLookCooldown = 0.12;
      }
    }

    computeForwardDir();
  }

  /**
   * Phase 2 (après catController.update) : place la caméra derrière le chat et vise exactement (yaw, pitch).
   * Suit automatiquement le regard du chat dès qu'il se retourne (saut mural, demi-tour, etc.).
   */
  function updateTransform(dt, playerSnapshot) {
    // Détecte si le chat s'est retourné (ex. saut mural 180°, escalade, demi-tour joystick mobile)
    const headingChanged = Math.abs(wrapAngle(playerSnapshot.heading - lastHeading)) > 0.002;
    const headingDelta = Math.abs(wrapAngle(playerSnapshot.heading - yaw));
    if (manualLookCooldown <= 0 && (headingChanged || headingDelta > 0.01)) {
      const followRate =
        playerSnapshot.state === PLAYER_STATES.WALL_CLING
          ? HEADING_AUTO_FOLLOW_SPEED * 0.7
          : HEADING_AUTO_FOLLOW_SPEED;
      yaw = lerpAngle(yaw, playerSnapshot.heading, followRate * dt);
    }
    lastHeading = playerSnapshot.heading;

    computeForwardDir();

    const p = playerSnapshot.position;
    const targetPivotY = p.y + CAT_DIMENSIONS.headPivotHeight;
    smoothedPivotY += (targetPivotY - smoothedPivotY) * Math.min(1, dt * 18);

    // Légère élévation continue (C1) du pivot à l'horizontale, qui s'efface en douceur vers la verticale
    const verticalLift = 0.28 * Math.max(0, Math.cos(pitch));
    pivotOrigin.set(p.x, smoothedPivotY + verticalLift, p.z);

    if (pitch <= 0) {
      // Horizon ou regard vers le bas : orbite sphérique naturelle au-dessus/derrière le chat
      idealCamPos.copy(pivotOrigin).addScaledVector(forwardDir, -NOMINAL_DISTANCE);
    } else {
      // Regard vers le haut (jusqu'à +81° quasi-vertical) :
      // la caméra se rapproche progressivement tout en restant derrière la queue et au-dessus du sol
      const upRatio = clamp(pitch / PITCH_MAX, 0, 1);
      const orbitDist =
        NOMINAL_DISTANCE - (NOMINAL_DISTANCE - UP_LOOK_MIN_DISTANCE) * Math.pow(upRatio, 0.75);
      const horizBack = Math.max(UP_LOOK_MIN_HORIZ_BACK, orbitDist * Math.cos(pitch));
      const floorClampY = Math.max(0.32, p.y + 0.32);
      const camY = Math.max(floorClampY, pivotOrigin.y - Math.sin(pitch) * orbitDist);

      const sinYaw = Math.sin(yaw);
      const cosYaw = Math.cos(yaw);
      idealCamPos.set(
        pivotOrigin.x - sinYaw * horizBack,
        camY,
        pivotOrigin.z - cosYaw * horizBack
      );
    }

    // Spring Arm anti-collision contre les bâtiments uniquement
    rayDir.subVectors(idealCamPos, pivotOrigin);
    const idealDist = rayDir.length();
    let targetDist = idealDist;

    if (idealDist > 0.001) {
      rayDir.divideScalar(idealDist);
      if (collisionMeshes.length > 0) {
        raycaster.set(pivotOrigin, rayDir);
        raycaster.near = 0.08;
        raycaster.far = idealDist + 0.25;
        const hits = raycaster.intersectObjects(collisionMeshes, false);
        if (hits.length > 0) {
          const clampedHit = Math.max(MIN_COLLISION_DISTANCE, hits[0].distance - OBSTACLE_OFFSET);
          if (clampedHit < targetDist) {
            targetDist = clampedHit;
          }
        }
      }
    }

    // Rapprochement immédiat devant un mur, retour fluide quand la vue se dégage
    if (targetDist < currentDist) {
      currentDist = targetDist;
    } else {
      currentDist += (targetDist - currentDist) * Math.min(1, dt * 10);
    }

    finalCamPos.copy(pivotOrigin).addScaledVector(rayDir, currentDist);
    if (finalCamPos.y < 0.3) {
      finalCamPos.y = 0.3;
    }

    // Micro-secousse caméra lors des impacts puissants
    if (shakeIntensity > 0.005) {
      finalCamPos.x += (Math.random() - 0.5) * shakeIntensity;
      finalCamPos.y += (Math.random() - 0.5) * shakeIntensity;
      shakeIntensity *= Math.exp(-10 * dt);
    } else {
      shakeIntensity = 0;
    }

    camera.position.copy(finalCamPos);

    // Visée exacte le long du vecteur regard (yaw, pitch) depuis la position finale de la caméra
    lookTarget.copy(finalCamPos).addScaledVector(forwardDir, 30);
    camera.lookAt(lookTarget);
  }

  return {
    getAngles() {
      return {
        yaw,
        pitch,
        forward: { x: forwardDir.x, y: forwardDir.y, z: forwardDir.z },
      };
    },
    updateAngles,
    updateTransform,
    dispose() {
      unsubSlam();
      unsubPoppy();
    },
  };
}
