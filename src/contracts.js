/**
 * Contrats partagés, constantes et bus d'événements inter-modules.
 * Toute communication entre world/, player/, entities/, audio/ et ui/
 * passe exclusivement par ces structures.
 */

export const WORLD_SCALE = 1; // 1 unité Three.js = 1 mètre
export const WORLD_HALF_SIZE = 110; // Carte 220m x 220m centrée sur (0, 0, 0)
export const MAX_DELTA_TIME = 0.05; // Borne anti-tunneling (04-player-physics.md)

export const CAT_IDS = Object.freeze({
  SKUNK: 'skunk',
  COCO: 'coco',
  POPPY: 'poppy',
});

export const CAT_ORDER = Object.freeze([CAT_IDS.SKUNK, CAT_IDS.COCO, CAT_IDS.POPPY]);

export const CAT_DIMENSIONS = Object.freeze({
  height: 0.9,
  radius: 0.42,
  headPivotHeight: 0.95, // Ancrage du lookPivot au niveau de la tête du chat
});

export const PLAYER_STATES = Object.freeze({
  GROUND: 'GROUND',
  AIR: 'AIR',
  WALL_CLING: 'WALL_CLING',
});

export const EVENTS = Object.freeze({
  // Mouvements de base
  PLAYER_JUMP: 'player:jump',
  PLAYER_STEP: 'player:step',
  PLAYER_WALL_ATTACH: 'player:wall-attach',
  PLAYER_WALL_DETACH: 'player:wall-detach',
  PLAYER_MANTLE: 'player:mantle',
  // Switch & Pouvoirs des 3 chats
  CAT_SWITCH: 'cat:switch',
  SKUNK_SLAM_START: 'skunk:slam-start',
  SKUNK_SLAM_IMPACT: 'skunk:slam-impact',
  SKUNK_VISION_PULSE: 'skunk:vision-pulse',
  COCO_DASH: 'coco:dash',
  POPPY_CHARGE_START: 'poppy:charge-start',
  POPPY_FUR_WAVE: 'poppy:fur-wave',
  // Monde, Schnockis, Audio & UI
  MONUMENT_ENTER: 'world:monument-enter',
  AUDIO_TOGGLE_MUTE: 'audio:toggle-mute',
  PYLON_DESTROYED: 'schnocki:pylon-destroyed',
  BUBBLE_POPPED: 'schnocki:bubble-popped',
  SAUCER_SHAKEN: 'schnocki:saucer-shaken',
  OBJECTIVE_SAVED: 'game:objective-saved',
  MISSION_PROGRESS: 'game:mission-progress',
  CARNET_UNLOCK: 'carnet:unlock',
  CARNET_TOGGLE: 'carnet:toggle',
  SATIRE_COMMUNIQUE: 'satire:communique',
  GAME_VICTORY: 'game:victory',
});

/**
 * Crée une boîte de collision AABB standardisée.
 */
export function createColliderBox({
  id,
  minX,
  maxX,
  minY,
  maxY,
  minZ,
  maxZ,
  climbable = true,
  monumentId = null,
}) {
  return {
    id,
    minX,
    maxX,
    minY,
    maxY,
    minZ,
    maxZ,
    climbable,
    monumentId,
  };
}

/**
 * Crée une zone de détection de monument.
 */
export function createMonumentZone({ id, name, subtitle = '', x, y = 0, z, radius }) {
  return {
    id,
    name,
    subtitle,
    center: { x, y, z },
    radius,
  };
}

/**
 * Crée un état d'entrées neutre (PC + Mobile unifiés).
 */
export function createEmptyInputState() {
  return {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    jumpHeld: false,
    jumpJustPressed: false,
    jumpJustReleased: false,
    powerHeld: false,
    powerJustPressed: false,
    powerJustReleased: false,
    detachJustPressed: false,
    switchCatId: null, // 'skunk' | 'coco' | 'poppy' | null
    switchNextJustPressed: false,
    lookDeltaX: 0,
    lookDeltaY: 0,
    arrowLookX: 0,
    arrowLookY: 0,
    isTouchMode: false,
    isPointerLocked: false,
  };
}

/**
 * Crée un instantané de l'état du chat actif transmis aux entités, caméra et HUD.
 */
export function createPlayerSnapshot() {
  return {
    activeCatId: CAT_IDS.SKUNK,
    state: PLAYER_STATES.GROUND,
    position: { x: 0, y: 0, z: 14 },
    velocity: { x: 0, y: 0, z: 0 },
    heading: Math.PI, // Regarde vers l'Hôtel de Ville au départ
    wallNormal: { x: 0, y: 0, z: 0 },
    jumpChargeRatio: 0,
    isChargingJump: false,
    isSlamming: false,
    isDashing: false,
    isPoppyCharging: false,
    poppyChargeRatio: 0,
    isSprinting: false,
    speedHorizontal: 0,
    switchBounceTimer: 0,
    activeMonumentId: 'place-reunion',
  };
}

/**
 * Bus d'événements minimaliste et découplé (zéro dépendance).
 */
export function createEventBus() {
  const listeners = new Map();

  return {
    on(eventName, handler) {
      if (!listeners.has(eventName)) {
        listeners.set(eventName, new Set());
      }
      listeners.get(eventName).add(handler);
      return () => listeners.get(eventName)?.delete(handler);
    },
    emit(eventName, payload) {
      const set = listeners.get(eventName);
      if (!set) return;
      for (const handler of set) {
        handler(payload);
      }
    },
    clear() {
      listeners.clear();
    },
  };
}
