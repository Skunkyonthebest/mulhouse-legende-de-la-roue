import * as THREE from 'three';
import { EVENTS } from '../contracts.js';

/**
 * Gère les effets visuels légers (onde de choc au slam, éclats magnétiques)
 * avec pool pré-alloué et nettoyage dispose().
 */
export function createVfxManager(scene, eventBus) {
  const ringGeo = new THREE.RingGeometry(0.5, 1.1, 28);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const slamRing = new THREE.Mesh(ringGeo, ringMat);
  slamRing.rotation.x = -Math.PI * 0.5;
  slamRing.visible = false;
  scene.add(slamRing);

  const magGeo = new THREE.RingGeometry(0.3, 0.6, 16);
  const magMat = new THREE.MeshBasicMaterial({
    color: 0x4de1ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const magRing = new THREE.Mesh(magGeo, magMat);
  magRing.visible = false;
  scene.add(magRing);

  let slamTimer = 0;
  let slamDuration = 0.48;
  let magTimer = 0;
  let magDuration = 0.28;

  const unsubSlam = eventBus.on(EVENTS.PLAYER_SLAM_IMPACT, ({ position }) => {
    slamRing.position.set(position.x, position.y + 0.12, position.z);
    slamRing.scale.set(0.8, 0.8, 1);
    slamRing.visible = true;
    slamTimer = slamDuration;
  });

  const unsubWall = eventBus.on(EVENTS.PLAYER_WALL_ATTACH, ({ position, wallNormal }) => {
    magRing.position.set(
      position.x - wallNormal.x * 0.4,
      position.y + 1.5,
      position.z - wallNormal.z * 0.4
    );
    magRing.lookAt(
      magRing.position.x + wallNormal.x,
      magRing.position.y,
      magRing.position.z + wallNormal.z
    );
    magRing.scale.set(0.8, 0.8, 1);
    magRing.visible = true;
    magTimer = magDuration;
  });

  const fireworkColors = [0xffd24d, 0xff5964, 0x4de1ff];
  const fireworks = fireworkColors.map((hex, i) => {
    const mat = new THREE.MeshBasicMaterial({
      color: hex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(ringGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, mat, timer: 0, delay: i * 0.45, active: false };
  });

  const unsubVictory = eventBus.on(EVENTS.GAME_VICTORY, () => {
    fireworks.forEach((fw, i) => {
      fw.active = true;
      fw.timer = 1.6 + i * 0.45;
      fw.mesh.position.set((i - 1) * 14, 26 + i * 4, -8);
      fw.mesh.scale.set(0.5, 0.5, 1);
      fw.mesh.visible = true;
    });
  });

  function update(dt) {
    if (slamTimer > 0) {
      slamTimer = Math.max(0, slamTimer - dt);
      const t = 1 - slamTimer / slamDuration;
      const s = 0.8 + t * 6.8;
      slamRing.scale.set(s, s, 1);
      ringMat.opacity = (1 - t) * 0.85;
      if (slamTimer === 0) slamRing.visible = false;
    }

    if (magTimer > 0) {
      magTimer = Math.max(0, magTimer - dt);
      const t = 1 - magTimer / magDuration;
      const s = 0.8 + t * 2.4;
      magRing.scale.set(s, s, 1);
      magMat.opacity = (1 - t) * 0.8;
      if (magTimer === 0) magRing.visible = false;
    }

    for (const fw of fireworks) {
      if (!fw.active) continue;
      fw.timer = Math.max(0, fw.timer - dt);
      const t = Math.min(1, Math.max(0, 1 - fw.timer / 1.4));
      const s = 0.8 + t * 11.5;
      fw.mesh.scale.set(s, s, 1);
      fw.mesh.rotation.y += dt * 1.8;
      fw.mat.opacity = Math.sin(t * Math.PI) * 0.85;
      if (fw.timer === 0) {
        fw.active = false;
        fw.mesh.visible = false;
      }
    }
  }

  return {
    update,
    dispose() {
      unsubSlam();
      unsubWall();
      unsubVictory();
      scene.remove(slamRing, magRing);
      for (const fw of fireworks) {
        scene.remove(fw.mesh);
        fw.mat.dispose();
      }
      ringGeo.dispose();
      ringMat.dispose();
      magGeo.dispose();
      magMat.dispose();
    },
  };
}
