import * as THREE from 'three';
import { EVENTS } from '../contracts.js';

/**
 * Effets visuels pré-alloués pour le trio félin :
 * - Étincelles statiques lors du switch de chat
 * - Onde de choc Slam & impulsion Vision Aviateur (Skunk)
 * - Éclat Bond éclair (Coco)
 * - Sphère d'onde de fourrure statique (Poppy)
 * - Éclat magnétique en WALL_CLING & feu d'artifice de victoire
 */
export function createVfxManager(scene, eventBus) {
  const ringGeo = new THREE.RingGeometry(0.5, 1.05, 28);
  const sphereGeo = new THREE.SphereGeometry(1, 20, 14);
  const sparkGeo = new THREE.OctahedronGeometry(0.14, 0);

  // 1. Onde de choc Slam (Skunk)
  const slamMat = new THREE.MeshBasicMaterial({
    color: 0xff9f43,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const slamRing = new THREE.Mesh(ringGeo, slamMat);
  slamRing.rotation.x = -Math.PI * 0.5;
  slamRing.visible = false;
  scene.add(slamRing);

  // 2. Impulsion Vision Aviateur (Skunk)
  const visionMat = new THREE.MeshBasicMaterial({
    color: 0x4de1ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const visionRing = new THREE.Mesh(ringGeo, visionMat);
  visionRing.rotation.x = -Math.PI * 0.5;
  visionRing.visible = false;
  scene.add(visionRing);

  // 3. Sphère d'onde de fourrure statique (Poppy)
  const poppySphereMat = new THREE.MeshBasicMaterial({
    color: 0xffd24d,
    transparent: true,
    opacity: 0,
    wireframe: false,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const poppySphere = new THREE.Mesh(sphereGeo, poppySphereMat);
  poppySphere.visible = false;
  scene.add(poppySphere);

  // 4. Anneau magnétique WALL_CLING / Dash Coco
  const magMat = new THREE.MeshBasicMaterial({
    color: 0x4de1ff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const magRing = new THREE.Mesh(ringGeo, magMat);
  magRing.visible = false;
  scene.add(magRing);

  // 5. Pool de 12 particules statiques pour le switch de chat
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0x80f0ff,
    transparent: true,
    opacity: 0,
  });
  const sparks = Array.from({ length: 12 }, (_, idx) => {
    const mesh = new THREE.Mesh(sparkGeo, sparkMat);
    mesh.visible = false;
    scene.add(mesh);
    const angle = (idx / 12) * Math.PI * 2;
    return {
      mesh,
      dirX: Math.cos(angle),
      dirY: 0.35 + (idx % 3) * 0.3,
      dirZ: Math.sin(angle),
    };
  });

  // 6. Feux d'artifice de victoire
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

  let slamTimer = 0;
  let visionTimer = 0;
  let poppyTimer = 0;
  let poppyTargetRadius = 10;
  let magTimer = 0;
  let sparkTimer = 0;
  const sparkOrigin = new THREE.Vector3();

  const unsubs = [
    eventBus.on(EVENTS.SKUNK_SLAM_IMPACT, ({ position }) => {
      slamRing.position.set(position.x, position.y + 0.12, position.z);
      slamRing.scale.set(0.6, 0.6, 1);
      slamRing.visible = true;
      slamTimer = 0.45;
    }),
    eventBus.on(EVENTS.SKUNK_VISION_PULSE, ({ position }) => {
      visionRing.position.set(position.x, position.y + 0.35, position.z);
      visionRing.scale.set(1, 1, 1);
      visionRing.visible = true;
      visionTimer = 0.85;
    }),
    eventBus.on(EVENTS.POPPY_FUR_WAVE, ({ position, radius = 10 }) => {
      poppySphere.position.set(position.x, position.y, position.z);
      poppySphere.scale.setScalar(0.8);
      poppySphere.visible = true;
      poppyTargetRadius = radius;
      poppyTimer = 0.55;
    }),
    eventBus.on(EVENTS.COCO_DASH, ({ position, direction }) => {
      magRing.position.set(position.x, position.y + 0.5, position.z);
      magRing.lookAt(
        position.x + direction.x,
        position.y + 0.5 + direction.y,
        position.z + direction.z
      );
      magRing.scale.set(0.7, 0.7, 1);
      magRing.visible = true;
      magTimer = 0.3;
    }),
    eventBus.on(EVENTS.PLAYER_WALL_ATTACH, ({ position, wallNormal }) => {
      magRing.position.set(
        position.x - wallNormal.x * 0.25,
        position.y + 0.5,
        position.z - wallNormal.z * 0.25
      );
      magRing.lookAt(
        magRing.position.x + wallNormal.x,
        magRing.position.y,
        magRing.position.z + wallNormal.z
      );
      magRing.scale.set(0.5, 0.5, 1);
      magRing.visible = true;
      magTimer = 0.26;
    }),
    eventBus.on(EVENTS.CAT_SWITCH, ({ position }) => {
      sparkOrigin.set(position.x, position.y + 0.55, position.z);
      sparkTimer = 0.34;
      for (const s of sparks) {
        s.mesh.position.copy(sparkOrigin);
        s.mesh.visible = true;
      }
    }),
    eventBus.on(EVENTS.GAME_VICTORY, () => {
      fireworks.forEach((fw, i) => {
        fw.active = true;
        fw.timer = 1.6 + i * 0.45;
        fw.mesh.position.set((i - 1) * 14, 26 + i * 4, -8);
        fw.mesh.scale.set(0.5, 0.5, 1);
        fw.mesh.visible = true;
      });
    }),
  ];

  function update(dt) {
    if (slamTimer > 0) {
      slamTimer = Math.max(0, slamTimer - dt);
      const t = 1 - slamTimer / 0.45;
      const s = 0.6 + t * 7.2;
      slamRing.scale.set(s, s, 1);
      slamMat.opacity = (1 - t) * 0.85;
      if (slamTimer === 0) slamRing.visible = false;
    }

    if (visionTimer > 0) {
      visionTimer = Math.max(0, visionTimer - dt);
      const t = 1 - visionTimer / 0.85;
      const s = 1 + t * 48;
      visionRing.scale.set(s, s, 1);
      visionMat.opacity = (1 - t) * 0.72;
      if (visionTimer === 0) visionRing.visible = false;
    }

    if (poppyTimer > 0) {
      poppyTimer = Math.max(0, poppyTimer - dt);
      const t = 1 - poppyTimer / 0.55;
      const s = 0.8 + t * poppyTargetRadius;
      poppySphere.scale.setScalar(s);
      poppySphereMat.opacity = (1 - t) * 0.42;
      if (poppyTimer === 0) poppySphere.visible = false;
    }

    if (magTimer > 0) {
      magTimer = Math.max(0, magTimer - dt);
      const t = 1 - magTimer / 0.3;
      const s = 0.5 + t * 2.2;
      magRing.scale.set(s, s, 1);
      magMat.opacity = (1 - t) * 0.85;
      if (magTimer === 0) magRing.visible = false;
    }

    if (sparkTimer > 0) {
      sparkTimer = Math.max(0, sparkTimer - dt);
      const t = 1 - sparkTimer / 0.34;
      sparkMat.opacity = 1 - t;
      for (const s of sparks) {
        s.mesh.position.set(
          sparkOrigin.x + s.dirX * t * 1.9,
          sparkOrigin.y + s.dirY * t * 1.5,
          sparkOrigin.z + s.dirZ * t * 1.9
        );
        s.mesh.rotation.y += dt * 10;
        if (sparkTimer === 0) s.mesh.visible = false;
      }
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
      for (const u of unsubs) u();
      scene.remove(slamRing, visionRing, poppySphere, magRing);
      for (const s of sparks) scene.remove(s.mesh);
      for (const fw of fireworks) {
        scene.remove(fw.mesh);
        fw.mat.dispose();
      }
      ringGeo.dispose();
      sphereGeo.dispose();
      sparkGeo.dispose();
      slamMat.dispose();
      visionMat.dispose();
      poppySphereMat.dispose();
      magMat.dispose();
      sparkMat.dispose();
    },
  };
}
