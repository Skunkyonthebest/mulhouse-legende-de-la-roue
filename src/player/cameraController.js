import * as THREE from 'three';
import { CAT_DIMENSIONS, EVENTS, PLAYER_STATES } from '../contracts.js';

const PITCH_MIN = -1.12; // ~-64° vers le bas
const PITCH_MAX = 1.42; // ~+81° quasi à la verticale vers le ciel

// Cadrage & élasticité façon Spider-Man 2 (PS2)
const NOMINAL_DISTANCE = 5.5; // Vue plus aérée pour bien se repérer dans Mulhouse
const SPRINT_EXTRA_DIST = 0.7;
const AIR_EXTRA_DIST = 1.05;
const DASH_EXTRA_DIST = 1.35;
const WALL_EXTRA_DIST = 1.15; // Recul en escalade pour voir la façade ET le toit au-dessus

const BASE_FOV = 62;
const SPRINT_FOV = 66.5;
const AIR_FOV = 68;
const DASH_FOV = 71;

const UP_LOOK_MIN_DISTANCE = 1.85;
const UP_LOOK_MIN_HORIZ_BACK = 1.35;
const MIN_COLLISION_DISTANCE = 1.0;
const OBSTACLE_OFFSET = 0.35;

// Sensibilités adoucies + inertie fluide
const MOUSE_SENSITIVITY_PC = 0.0016; // ~2,6x plus doux qu'avant
const TOUCH_SENSITIVITY = 0.0038;
const ARROW_LOOK_SPEED = 1.45; // rad/s
export const TANK_TURN_SPEED = 1.55; // ~89°/s pour Q / D (style Tank fluide)
const MOBILE_TURN_FOLLOW_SPEED = 1.5; // rad/s sur joystick gauche mobile
const HEADING_AUTO_FOLLOW_SPEED = 3.6; // Suivi souple quand le chat se retourne (saut mural / mobile)

// Constantes d'amortissement exponentiel (plus petit = plus cinématique et fluide)
const ANGLE_DAMPING = 9.5; // Amortissement cible -> courant sur yaw & pitch
const TURN_VEL_DAMPING = 10.0; // Inertie douce au démarrage/arrêt de Q/D
const PIVOT_XZ_DAMPING = 10.5; // Légère élasticité horizontale sur la trajectoire du chat
const PIVOT_Y_DAMPING = 7.5; // Amortissement vertical doux lors des sauts
const DIST_DAMPING_OUT = 4.2; // Retour très fluide du dézoom / Spring Arm
const FOV_DAMPING = 5.0; // Transition FOV imperceptible et confortable

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function expBlend(rate, dt) {
  return 1 - Math.exp(-rate * dt);
}

function lerpAngle(current, target, t) {
  const diff = wrapAngle(target - current);
  return wrapAngle(current + diff * clamp(t, 0, 1));
}

/**
 * Source de vérité unique de la caméra 3e personne — inspirée de Spider-Man 2 (PS2) :
 * - Mouvements doux et amortis (cible -> courant sur yaw, pitch, pivot 3D, distance et FOV)
 *   pour un confort spatial maximal dans Mulhouse en 3D.
 * - Souris libre (sans clic ni Pointer Lock) à sensibilité réduite + amortissement fluide.
 * - Mode Tank Q/D (~90°/s avec rampe d'inertie douce) + suivi automatique du regard quand le chat se retourne.
 * - Dézoom léger + FOV dynamique en sprint, en saut et en escalade de façade.
 * - Regard vertical non inversé jusqu'à +81° (quasi-vertical) sans jamais plonger dans le sol ni clipper le chat.
 */
export function createCameraController(camera, eventBus, collisionMeshes = []) {
  // Angles cibles (pilotés par les entrées) et angles courants (lissés pour la fluidité)
  let targetYaw = Math.PI;
  let targetPitch = -0.14;
  let yaw = Math.PI;
  let pitch = -0.14;

  let turnVelocity = 0; // Inertie douce sur Q/D
  let currentDist = NOMINAL_DISTANCE;
  let currentFov = BASE_FOV;
  let shakeIntensity = 0;
  let manualLookCooldown = 0;
  let lastHeading = Math.PI;
  let pivotInitialized = false;

  const smoothedPivot = new THREE.Vector3(0, CAT_DIMENSIONS.headPivotHeight, 14);
  const pivotOrigin = new THREE.Vector3(0, CAT_DIMENSIONS.headPivotHeight, 14);
  const forwardDir = new THREE.Vector3(0, 0, -1);
  const idealCamPos = new THREE.Vector3();
  const rayDir = new THREE.Vector3();
  const finalCamPos = new THREE.Vector3();
  const lookTarget = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();

  const unsubSlam = eventBus.on(EVENTS.SKUNK_SLAM_IMPACT, () => {
    shakeIntensity = 0.24;
  });
  const unsubPoppy = eventBus.on(EVENTS.POPPY_FUR_WAVE, () => {
    shakeIntensity = 0.18;
  });

  function computeForwardDir() {
    const cosPitch = Math.cos(pitch);
    forwardDir.set(Math.sin(yaw) * cosPitch, Math.sin(pitch), Math.cos(yaw) * cosPitch).normalize();
  }

  /**
   * Phase 1 (avant catController.update) : met à jour les angles cibles puis amortit yaw & pitch.
   */
  function updateAngles(dt, input, playerState) {
    if (manualLookCooldown > 0) {
      manualLookCooldown = Math.max(0, manualLookCooldown - dt);
    }

    const isWall = playerState === PLAYER_STATES.WALL_CLING;

    // 1. Rotation Tank par Q/D sur PC avec rampe d'inertie douce (~90°/s max)
    const desiredTurnVel = !isWall && !input.isTouchMode ? -input.moveX * TANK_TURN_SPEED : 0;
    turnVelocity += (desiredTurnVel - turnVelocity) * expBlend(TURN_VEL_DAMPING, dt);
    if (Math.abs(turnVelocity) > 0.001) {
      targetYaw = wrapAngle(targetYaw + turnVelocity * dt);
    }

    // 2. Sur mobile, l'inclinaison gauche/droite du joystick tourne doucement la caméra avec le chat
    if (!isWall && input.isTouchMode && Math.abs(input.moveX) > 0.15 && input.lookDeltaX === 0) {
      targetYaw = wrapAngle(targetYaw - input.moveX * MOBILE_TURN_FOLLOW_SPEED * dt);
    }

    // 3. Souris libre (ou glisser tactile) : sensibilité adoucie, axe vertical non inversé
    const sens = input.isTouchMode ? TOUCH_SENSITIVITY : MOUSE_SENSITIVITY_PC;
    if (input.lookDeltaX !== 0 || input.lookDeltaY !== 0) {
      targetYaw = wrapAngle(targetYaw - input.lookDeltaX * sens);
      // Souris vers le haut (lookDeltaY < 0) => pitch augmente => regarde vers le ciel
      targetPitch = clamp(targetPitch - input.lookDeltaY * sens, PITCH_MIN, PITCH_MAX);
      if (input.lookDeltaX !== 0) {
        manualLookCooldown = input.isTouchMode ? 0.4 : 0.16;
      }
    }

    // 4. Flèches directionnelles (complément clavier fluide)
    if (input.arrowLookX !== 0 || input.arrowLookY !== 0) {
      targetYaw = wrapAngle(targetYaw - input.arrowLookX * ARROW_LOOK_SPEED * dt);
      targetPitch = clamp(targetPitch + input.arrowLookY * ARROW_LOOK_SPEED * dt, PITCH_MIN, PITCH_MAX);
      if (input.arrowLookX !== 0) {
        manualLookCooldown = 0.16;
      }
    }

    // Amortissement exponentiel cible -> courant (fluidité cinématique sans à-coups)
    const angleBlend = expBlend(ANGLE_DAMPING, dt);
    yaw = lerpAngle(yaw, targetYaw, angleBlend);
    pitch += (targetPitch - pitch) * angleBlend;

    computeForwardDir();
  }

  /**
   * Phase 2 (après catController.update) : suivi élastique Spider-Man 2 (PS2),
   * dézoom & FOV dynamiques, Spring Arm bâtiments et visée exacte (yaw, pitch).
   */
  function updateTransform(dt, playerSnapshot) {
    // Suivi automatique fluide quand le chat se retourne (saut mural 180°, escalade, demi-tour mobile)
    const headingChanged = Math.abs(wrapAngle(playerSnapshot.heading - lastHeading)) > 0.002;
    const headingDelta = Math.abs(wrapAngle(playerSnapshot.heading - targetYaw));
    if (manualLookCooldown <= 0 && (headingChanged || headingDelta > 0.015)) {
      const followRate =
        playerSnapshot.state === PLAYER_STATES.WALL_CLING
          ? HEADING_AUTO_FOLLOW_SPEED * 0.7
          : HEADING_AUTO_FOLLOW_SPEED;
      const followBlend = expBlend(followRate, dt);
      targetYaw = lerpAngle(targetYaw, playerSnapshot.heading, followBlend);
      yaw = lerpAngle(yaw, targetYaw, expBlend(ANGLE_DAMPING, dt));
    }
    lastHeading = playerSnapshot.heading;

    computeForwardDir();

    // 1. Pivot 3D lissé avec légère élasticité spatiale (XZ + Y)
    const p = playerSnapshot.position;
    const targetPivotY = p.y + CAT_DIMENSIONS.headPivotHeight;
    if (!pivotInitialized) {
      smoothedPivot.set(p.x, targetPivotY, p.z);
      pivotInitialized = true;
    } else {
      const xzBlend = expBlend(PIVOT_XZ_DAMPING, dt);
      const yBlend = expBlend(PIVOT_Y_DAMPING, dt);
      smoothedPivot.x += (p.x - smoothedPivot.x) * xzBlend;
      smoothedPivot.z += (p.z - smoothedPivot.z) * xzBlend;
      smoothedPivot.y += (targetPivotY - smoothedPivot.y) * yBlend;
    }

    // Légère élévation continue (C1) du pivot à l'horizontale, qui s'efface en douceur vers la verticale
    const verticalLift = 0.34 * Math.max(0, Math.cos(pitch));
    pivotOrigin.set(smoothedPivot.x, smoothedPivot.y + verticalLift, smoothedPivot.z);

    // 2. Distance & FOV dynamiques selon l'action (sprint, saut, dash, escalade de façade)
    const isWall = playerSnapshot.state === PLAYER_STATES.WALL_CLING;
    const isAir = playerSnapshot.state === PLAYER_STATES.AIR;
    let dynamicDist = NOMINAL_DISTANCE;
    let desiredFov = BASE_FOV;

    if (playerSnapshot.isDashing) {
      dynamicDist += DASH_EXTRA_DIST;
      desiredFov = DASH_FOV;
    } else if (isWall) {
      dynamicDist += WALL_EXTRA_DIST;
      desiredFov = BASE_FOV + 3;
    } else if (isAir) {
      dynamicDist += AIR_EXTRA_DIST;
      desiredFov = AIR_FOV;
    } else if (playerSnapshot.isSprinting) {
      dynamicDist += SPRINT_EXTRA_DIST;
      desiredFov = SPRINT_FOV;
    }

    const nextFov = currentFov + (desiredFov - currentFov) * expBlend(FOV_DAMPING, dt);
    if (Math.abs(nextFov - currentFov) > 0.02) {
      currentFov = nextFov;
      camera.fov = currentFov;
      camera.updateProjectionMatrix();
    }

    // 3. Position idéale derrière le regard (fluide de -64° jusqu'à +81° quasi-vertical)
    if (pitch <= 0) {
      idealCamPos.copy(pivotOrigin).addScaledVector(forwardDir, -dynamicDist);
    } else {
      const upRatio = clamp(pitch / PITCH_MAX, 0, 1);
      const orbitDist =
        dynamicDist - (dynamicDist - UP_LOOK_MIN_DISTANCE) * Math.pow(upRatio, 0.75);
      const horizBack = Math.max(UP_LOOK_MIN_HORIZ_BACK, orbitDist * Math.cos(pitch));
      const floorClampY = Math.max(0.34, p.y + 0.34);
      const camY = Math.max(floorClampY, pivotOrigin.y - Math.sin(pitch) * orbitDist);

      const sinYaw = Math.sin(yaw);
      const cosYaw = Math.cos(yaw);
      idealCamPos.set(
        pivotOrigin.x - sinYaw * horizBack,
        camY,
        pivotOrigin.z - cosYaw * horizBack
      );
    }

    // 4. Spring Arm anti-collision contre les bâtiments uniquement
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

    // Rapprochement rapide devant un mur, retour très fluide quand la vue se dégage
    if (targetDist < currentDist) {
      currentDist += (targetDist - currentDist) * expBlend(18, dt);
    } else {
      currentDist += (targetDist - currentDist) * expBlend(DIST_DAMPING_OUT, dt);
    }

    finalCamPos.copy(pivotOrigin).addScaledVector(rayDir, currentDist);
    if (finalCamPos.y < 0.32) {
      finalCamPos.y = 0.32;
    }

    // Micro-secousse caméra adoucie lors des impacts puissants
    if (shakeIntensity > 0.005) {
      finalCamPos.x += (Math.random() - 0.5) * shakeIntensity;
      finalCamPos.y += (Math.random() - 0.5) * shakeIntensity;
      shakeIntensity *= Math.exp(-10 * dt);
    } else {
      shakeIntensity = 0;
    }

    camera.position.copy(finalCamPos);

    // Visée exacte le long du vecteur regard (yaw, pitch)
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
