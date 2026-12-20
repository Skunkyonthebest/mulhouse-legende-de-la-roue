import { CAT_IDS } from '../contracts.js';

/**
 * Profils physiques et pouvoirs des 3 chats jouables (Skunk, Coco, Poppy).
 * Pilotés par un seul contrôleur cinématique unifié.
 */
export const CAT_PROFILES = Object.freeze({
  [CAT_IDS.SKUNK]: {
    id: CAT_IDS.SKUNK,
    nom: 'Skunk',
    surnom: 'L’Aviateur',
    powerName: 'Slam (Air) / Vision Aviateur (Sol)',
    powerShort: 'Slam / Vision',
    accentColor: '#ff7b47',
    moveSpeed: 11.5,
    sprintSpeed: 16.0,
    accelGround: 13.5,
    airControl: 0.65,
    wallClimbSpeed: 8.8,
    wallStrafeSpeed: 7.0,
    wallJumpY: 23.0,
    wallJumpPush: 13.0,
    gravityUp: 26,
    gravityDown: 47, // Gravité de chute légèrement renforcée
    jumpMinVel: 22.0,
    jumpMaxVel: 51.5, // Saut chargé très puissant (~50 m)
    jumpChargeMax: 0.72,
  },
  [CAT_IDS.COCO]: {
    id: CAT_IDS.COCO,
    nom: 'Coco',
    surnom: 'Voltige & Éclair',
    powerName: 'Bond éclair 3D (dans le regard)',
    powerShort: 'Bond éclair',
    accentColor: '#4de1ff',
    moveSpeed: 14.4,
    sprintSpeed: 19.6,
    accelGround: 17.5,
    airControl: 0.8,
    wallClimbSpeed: 12.6, // Escalade nettement plus rapide
    wallStrafeSpeed: 9.5,
    wallJumpY: 29.5, // Rebond mural amplifié
    wallJumpPush: 16.5,
    gravityUp: 25,
    gravityDown: 39,
    jumpMinVel: 20.5,
    jumpMaxVel: 44.0,
    jumpChargeMax: 0.62,
    dashSpeed: 34.0,
    dashDuration: 0.24,
    dashCooldown: 0.75,
  },
  [CAT_IDS.POPPY]: {
    id: CAT_IDS.POPPY,
    nom: 'Poppy',
    surnom: 'Onde Statique',
    powerName: 'Maintenir : Observation · Relâcher : Onde statique',
    powerShort: 'Onde statique',
    accentColor: '#ffd24d',
    moveSpeed: 10.6,
    sprintSpeed: 14.8,
    accelGround: 8.2, // Contrôle stable avec forte inertie
    airControl: 0.55,
    wallClimbSpeed: 8.2,
    wallStrafeSpeed: 6.5,
    wallJumpY: 22.0,
    wallJumpPush: 12.5,
    gravityUp: 26,
    gravityDown: 43,
    jumpMinVel: 20.0,
    jumpMaxVel: 43.0,
    jumpChargeMax: 0.75,
    chargeMaxTime: 0.85,
    surgeSpeed: 24.0,
    waveMinRadius: 7.5,
    waveMaxRadius: 13.5,
  },
});
