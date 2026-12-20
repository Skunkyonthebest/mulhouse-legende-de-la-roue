import * as THREE from 'three';
import './ui/styles.css';
import patrimoineData from './data/patrimoine.json';
import { EVENTS, MAX_DELTA_TIME, createEventBus } from './contracts.js';
import { createTwilightAtmosphere } from './world/skyAndLighting.js';
import { createMulhouseWorld } from './world/mulhouseWorld.js';
import { createInputManager } from './player/inputManager.js';
import { createCatController } from './player/catController.js';
import { createCameraController } from './player/cameraController.js';
import { createCatSquad } from './entities/catSquad.js';
import { createSchnockisManager } from './entities/schnockisManager.js';
import { createVfxManager } from './entities/vfxManager.js';
import { createSoundEngine } from './audio/soundEngine.js';
import { createHud } from './ui/hud.js';
import { createCarnetModal } from './ui/carnetModal.js';
import { createSatireFeed } from './ui/satireFeed.js';
import { createVictoryModal } from './ui/victoryModal.js';

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const hudRoot = document.getElementById('hud-root');
  if (!canvas || !hudRoot) return;

  const isMobile =
    (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
    'ontouchstart' in window;

  // --- Renderer & Scène Three.js ---
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !isMobile,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    62,
    window.innerWidth / window.innerHeight,
    0.15,
    400
  );

  // --- Bus d'événements & Modules ---
  const eventBus = createEventBus();
  const atmosphere = createTwilightAtmosphere(scene, { isMobile });
  const world = createMulhouseWorld(scene, patrimoineData);
  const soundEngine = createSoundEngine(eventBus);
  const vfxManager = createVfxManager(scene, eventBus);
  const catSquad = createCatSquad(scene);
  const schnockis = createSchnockisManager(scene, eventBus, patrimoineData);

  let hud = null;
  let carnet = null;
  const inputManager = createInputManager(canvas, {
    onDebugToggle: () => hud?.toggleDebug(),
    onCarnetToggle: () => carnet?.toggle(),
  });

  const catController = createCatController({
    colliders: world.colliders,
    eventBus,
  });
  const cameraController = createCameraController(camera, eventBus, world.cameraCollisionMeshes);

  hud = createHud({
    rootElement: hudRoot,
    patrimoineData,
    eventBus,
    inputManager,
  });
  carnet = createCarnetModal({
    rootElement: hudRoot,
    patrimoineData,
    eventBus,
  });
  const satireFeed = createSatireFeed({
    rootElement: hudRoot,
    patrimoineData,
    eventBus,
  });
  const victoryModal = createVictoryModal({
    rootElement: hudRoot,
    patrimoineData,
    eventBus,
  });
  schnockis.emitProgress();

  // --- Redimensionnement responsive (PC + rotation mobile) ---
  const onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  // --- Boucle de jeu principale ---
  let lastMonumentId = 'place-reunion';
  let lastTime = performance.now();
  let rafId = 0;

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    const rawDt = (now - lastTime) / 1000;
    lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.0001), MAX_DELTA_TIME);

    const input = inputManager.poll();
    const isPausedByModal = carnet.isOpen() || victoryModal.isOpen();

    // 1. Mise à jour des angles caméra (Tank Q/D + souris libre + flèches) AVANT le contrôleur (zéro latence)
    if (!isPausedByModal) {
      cameraController.updateAngles(dt, input, catController.snapshot.state);
    }
    const cameraAngles = cameraController.getAngles();

    // 2. Déplacement & physique du chat alignés sur les angles de la frame courante
    const snapshot = isPausedByModal
      ? catController.snapshot
      : catController.update(dt, input, cameraAngles);

    // Détection de la zone monument courante
    const activeMonument = world.findActiveMonument(snapshot.position);
    const nextMonumentId = activeMonument ? activeMonument.id : 'centre-mulhouse';
    if (nextMonumentId !== lastMonumentId) {
      lastMonumentId = nextMonumentId;
      snapshot.activeMonumentId = nextMonumentId;
      eventBus.emit(EVENTS.MONUMENT_ENTER, {
        id: nextMonumentId,
        name: activeMonument ? activeMonument.name : 'Centre-ville de Mulhouse',
        subtitle: activeMonument
          ? activeMonument.subtitle
          : 'Exploration libre au crépuscule',
      });
    }

    // 3. Positionnement caméra (Spring Arm bâtiments + visée exacte) & suivi tête du chat
    cameraController.updateTransform(dt, snapshot);
    catSquad.update(dt, snapshot, cameraAngles);
    schnockis.update(dt, snapshot);
    vfxManager.update(dt);
    hud.update(
      rawDt > 0 ? rawDt : dt,
      snapshot,
      input,
      schnockis.getNextObjectiveInfo(),
      cameraAngles
    );

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  // --- Nettoyage propre à la fermeture ---
  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    inputManager.dispose();
    cameraController.dispose();
    catSquad.dispose();
    schnockis.dispose();
    vfxManager.dispose();
    world.dispose();
    atmosphere.dispose();
    soundEngine.dispose();
    satireFeed.dispose();
    victoryModal.dispose();
    carnet.dispose();
    hud.dispose();
    eventBus.clear();
    renderer.dispose();
  });
}

bootstrap();
