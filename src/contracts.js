/**
 * Contrats partagés, constantes et bus d'événements inter-modules.
 * Toute communication entre world/, player/, entities/, audio/ et ui/
 * passe exclusivement par ces structures.
 */

export const WORLD_SCALE = 1; // 1 unité Three.js = 1 mètre
export const WORLD_HALF_SIZE = 110; // Carte 220m x 220m centrée sur (0, 0, 0)
export const MAX_DELTA_TIME = 0.05; // Borne anti-tunneling (04-player-physics.md)

export const BOB_DIMENSIONS = Object.freeze({
  height: 3.5,
  radius: 1.05,
  eyeHeight: 2.75,
});

export const PLAYER_STATES = Object.freeze({
  GROUND: 'GROUND',
  AIR: 'AIR',
  WALL_CLING: 'WALL_CLING',
});

export const EVENTS = Object.freeze({
  PLAYER_JUMP: 'player:jump',
  PLAYER_STEP: 'player:step',
  PLAYER_SLAM_START: 'player:slam-start',
  PLAYER_SLAM_IMPACT: 'player:slam-impact',
  PLAYER_WALL_ATTACH: 'player:wall-attach',
  PLAYER_WALL_DETACH: 'player:wall-detach',
  PLAYER_MANTLE: 'player:mantle',
  MONUMENT_ENTER: 'world:monument-enter',
  AUDIO_TOGGLE_MUTE: 'audio:toggle-mute',
  // Goal 2 : Edgar & Les Schnockis
  EDGAR_STRIKE: 'edgar:strike',
  PYLON_DESTROYED: 'schnocki:pylon-destroyed',
  BUBBLE_POPPED: 'schnocki:bubble-popped',
  SAUCER_SHAKEN: 'schnocki:saucer-shaken',
  OBJECTIVE_SAVED: 'game:objective-saved',
  MISSION_PROGRESS: 'game:mission-progress',
  // Goal 3 : Coco, Poppy & Carnet de Mulhouse
  ALLY_COCO_DECOY: 'ally:coco-decoy',
  ALLY_POPPY_CHARGE: 'ally:poppy-charge',
  CARNET_UNLOCK: 'carnet:unlock',
  CARNET_TOGGLE: 'carnet:toggle',
  // Goal 4 : Satire politique & Victoire patrimoniale
  SATIRE_COMMUNIQUE: 'satire:communique',
  GAME_VICTORY: 'game:victory',
});

/**
 * Crée une boîte de collision AABB standardisée.
 * @param {object} params
 * @param {string} params.id
 * @param {number} params.minX
 * @param {number} params.maxX
 * @param {number} params.minY
 * @param {number} params.maxY
 * @param {number} params.minZ
 * @param {number} params.maxZ
 * @param {boolean} [params.climbable=true]
 * @param {string|null} [params.monumentId=null]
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
    slamJustPressed: false,
    edgarJustPressed: false,
    lookDeltaX: 0,
    lookDeltaY: 0,
    isTouchMode: false,
    isPointerLocked: false,
  };
}

/**
 * Crée un instantané de l'état de Bob transmis aux entités, caméra et HUD.
 */
export function createPlayerSnapshot() {
  return {
    state: PLAYER_STATES.GROUND,
    position: { x: 0, y: 0, z: 14 },
    velocity: { x: 0, y: 0, z: 0 },
    heading: Math.PI, // Regarde vers l'Hôtel de Ville au départ
    wallNormal: { x: 0, y: 0, z: 0 },
    jumpChargeRatio: 0,
    isChargingJump: false,
    isSlamming: false,
    isSprinting: false,
    speedHorizontal: 0,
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
