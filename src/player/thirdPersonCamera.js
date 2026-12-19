import * as THREE from 'three';
import { EVENTS, PLAYER_STATES } from '../contracts.js';

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

/**
 * Caméra 3e personne orbitale fluide (PC Pointer Lock + Mobile tactile).
 * Garde un horizon stable en WALL_CLING (sans basculer à 90°).
 */
export function createThirdPersonCamera(camera, eventBus) {
  let yaw = 0; // Regarde vers -Z (Hôtel de Ville) au lancement
  let pitch = 0.28;
  let currentDist = 11.0;
  let shakeIntensity = 0;

  const targetPos = new THREE.Vector3();
  const desiredCamPos = new THREE.Vector3();
  const smoothLookAt = new THREE.Vector3(0, 2.5, 14);

  const unsubSlam = eventBus.on(EVENTS.PLAYER_SLAM_IMPACT, () => {
    shakeIntensity = 0.55;
  });

  function update(dt, playerSnapshot, input) {
    const sensitivity = input.isTouchMode ? 0.0055 : 0.0024;
    if (Math.abs(input.lookDeltaX) > 0 || Math.abs(input.lookDeltaY) > 0) {
      yaw -= input.lookDeltaX * sensitivity;
      pitch = clamp(pitch + input.lookDeltaY * sensitivity, -0.35, 1.15);
    }

    // En WALL_CLING, recule doucement la caméra pour bien voir la façade et le ciel
    const targetDist =
      playerSnapshot.state === PLAYER_STATES.WALL_CLING
        ? 13.8
        : playerSnapshot.isChargingJump
          ? 9.6
          : 11.2;
    currentDist += (targetDist - currentDist) * Math.min(1, dt * 6);

    const p = playerSnapshot.position;
    targetPos.set(p.x, p.y + 2.6, p.z);
    smoothLookAt.lerp(targetPos, Math.min(1, dt * 12));

    const horizDist = Math.cos(pitch) * currentDist;
    const vertOffset = Math.sin(pitch) * currentDist;

    desiredCamPos.set(
      smoothLookAt.x + Math.sin(yaw) * horizDist,
      Math.max(1.2, smoothLookAt.y + vertOffset),
      smoothLookAt.z + Math.cos(yaw) * horizDist
    );

    // Micro-secousse caméra à l'impact du slam
    if (shakeIntensity > 0.005) {
      desiredCamPos.x += (Math.random() - 0.5) * shakeIntensity;
      desiredCamPos.y += (Math.random() - 0.5) * shakeIntensity;
      shakeIntensity *= Math.exp(-9 * dt);
    } else {
      shakeIntensity = 0;
    }

    camera.position.lerp(desiredCamPos, Math.min(1, dt * 14));
    camera.lookAt(smoothLookAt);
  }

  return {
    getYaw() {
      return yaw;
    },
    update,
    dispose() {
      unsubSlam();
    },
  };
}
