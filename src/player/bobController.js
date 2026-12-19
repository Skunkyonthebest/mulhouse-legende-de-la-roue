import {
  BOB_DIMENSIONS,
  EVENTS,
  MAX_DELTA_TIME,
  PLAYER_STATES,
  WORLD_HALF_SIZE,
  createPlayerSnapshot,
} from '../contracts.js';

// Paramètres de game feel (1 unité = 1 mètre)
const MOVE_SPEED = 11.5;
const SPRINT_SPEED = 16.5;
const AIR_CONTROL = 0.65;
const WALL_CLIMB_SPEED = 8.5;
const WALL_STRAFE_SPEED = 6.8;

const GRAVITY_UP = 26;
const GRAVITY_DOWN = 42; // Gravité asymétrique : chute plus nerveuse
const SLAM_VELOCITY = -56;

const JUMP_MIN_VELOCITY = 22.8; // ~10 m de hauteur sur appui court
const JUMP_MAX_VELOCITY = 51.5; // ~51 m de hauteur sur saut chargé (sommet Temple / Tour de l'Europe)
const JUMP_CHARGE_DELAY = 0.12;
const JUMP_CHARGE_MAX = 0.75;

const COYOTE_TIME = 0.13;
const JUMP_BUFFER_TIME = 0.13;
const WALL_DETACH_COOLDOWN = 0.24;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerpAngle(current, target, t) {
  let diff = ((target - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return current + diff * clamp(t, 0, 1);
}

/**
 * Contrôleur physique léger maison pour Bob (GROUND / AIR / WALL_CLING).
 * Aucun moteur physique tiers, aucun chrono d'échec.
 */
export function createBobController({ colliders, eventBus }) {
  const snapshot = createPlayerSnapshot();

  let coyoteTimer = 0;
  let jumpBufferTimer = 0;
  let jumpChargeTime = 0;
  let isChargingJump = false;
  let wallDetachTimer = 0;
  let activeWall = null;
  let stepTimer = 0;

  const pos = snapshot.position;
  const vel = snapshot.velocity;
  const wallNormal = snapshot.wallNormal;
  const radius = BOB_DIMENSIONS.radius;
  const height = BOB_DIMENSIONS.height;

  function performJump(chargeRatio) {
    const jumpVel =
      JUMP_MIN_VELOCITY + (JUMP_MAX_VELOCITY - JUMP_MIN_VELOCITY) * clamp(chargeRatio, 0, 1);
    vel.y = jumpVel;
    snapshot.state = PLAYER_STATES.AIR;
    snapshot.isSlamming = false;
    coyoteTimer = 0;
    jumpBufferTimer = 0;
    isChargingJump = false;
    jumpChargeTime = 0;
    snapshot.jumpChargeRatio = 0;
    snapshot.isChargingJump = false;

    eventBus.emit(EVENTS.PLAYER_JUMP, {
      chargeRatio,
      position: { ...pos },
    });
  }

  function detachFromWall(pushVelocity = 3.5) {
    snapshot.state = PLAYER_STATES.AIR;
    vel.x = wallNormal.x * pushVelocity;
    vel.z = wallNormal.z * pushVelocity;
    activeWall = null;
    wallDetachTimer = WALL_DETACH_COOLDOWN;
    eventBus.emit(EVENTS.PLAYER_WALL_DETACH, { position: { ...pos } });
  }

  /**
   * Résout les collisions horizontales avec les AABB et retourne le mur touché si escaladable.
   */
  function resolveHorizontalCollisions(wishDirX, wishDirZ) {
    let hitClimbableWall = null;
    let hitNormalX = 0;
    let hitNormalZ = 0;

    for (const box of colliders) {
      // Chevauchement vertical
      if (pos.y + height <= box.minY + 0.08 || pos.y >= box.maxY - 0.08) {
        continue;
      }

      const closestX = clamp(pos.x, box.minX, box.maxX);
      const closestZ = clamp(pos.z, box.minZ, box.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        let nx = 0;
        let nz = 0;
        let penetration = 0;

        if (dist > 0.0001) {
          nx = dx / dist;
          nz = dz / dist;
          penetration = radius - dist;
        } else {
          // Cas rare : centre exactement dans la boîte -> pousse vers la face la plus proche
          const dLeft = Math.abs(pos.x - box.minX);
          const dRight = Math.abs(box.maxX - pos.x);
          const dBack = Math.abs(pos.z - box.minZ);
          const dFront = Math.abs(box.maxZ - pos.z);
          const minD = Math.min(dLeft, dRight, dBack, dFront);
          if (minD === dLeft) {
            nx = -1;
            penetration = dLeft + radius;
          } else if (minD === dRight) {
            nx = 1;
            penetration = dRight + radius;
          } else if (minD === dBack) {
            nz = -1;
            penetration = dBack + radius;
          } else {
            nz = 1;
            penetration = dFront + radius;
          }
        }

        pos.x += nx * penetration;
        pos.z += nz * penetration;

        // Annule la composante de vitesse rentrante
        const vn = vel.x * nx + vel.z * nz;
        if (vn < 0) {
          vel.x -= vn * nx;
          vel.z -= vn * nz;
        }

        // Vérifie si le joueur pousse contre un mur escaladable
        const pushingIntoWall = wishDirX * nx + wishDirZ * nz < -0.35;
        const wallHeight = box.maxY - box.minY;
        if (
          box.climbable &&
          wallHeight >= 2.2 &&
          pushingIntoWall &&
          wallDetachTimer <= 0 &&
          !snapshot.isSlamming
        ) {
          // On garde la normale dominante (axe X ou Z) pour un WALL_CLING super propre
          if (Math.abs(nx) >= Math.abs(nz)) {
            hitNormalX = Math.sign(nx);
            hitNormalZ = 0;
          } else {
            hitNormalX = 0;
            hitNormalZ = Math.sign(nz);
          }
          hitClimbableWall = box;
        }
      }
    }

    return { hitClimbableWall, hitNormalX, hitNormalZ };
  }

  /**
   * Calcule la hauteur de sol/toit supportant Bob à sa position (x, z).
   */
  function findSupportY(prevY) {
    let supportY = 0; // Sol de Mulhouse
    for (const box of colliders) {
      if (
        pos.x + radius * 0.72 > box.minX &&
        pos.x - radius * 0.72 < box.maxX &&
        pos.z + radius * 0.72 > box.minZ &&
        pos.z - radius * 0.72 < box.maxZ
      ) {
        // On peut atterrir sur le dessus si on était au-dessus (avec tolérance marche)
        if (prevY >= box.maxY - 0.65 && pos.y <= box.maxY + 0.08) {
          if (box.maxY > supportY) {
            supportY = box.maxY;
          }
        }
      }
    }
    return supportY;
  }

  function update(rawDt, input, cameraYaw) {
    const dt = Math.min(Math.max(rawDt, 0.0001), MAX_DELTA_TIME);

    if (wallDetachTimer > 0) wallDetachTimer = Math.max(0, wallDetachTimer - dt);
    if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);

    // Direction désirée dans le repère de la caméra
    const sinYaw = Math.sin(cameraYaw);
    const cosYaw = Math.cos(cameraYaw);
    // Forward caméra = (-sinYaw, -cosYaw), Right caméra = (cosYaw, -sinYaw)
    const wishX = input.moveX * cosYaw + input.moveZ * sinYaw;
    const wishZ = -input.moveX * sinYaw + input.moveZ * cosYaw;
    const wishMag = Math.hypot(wishX, wishZ);
    const wishDirX = wishMag > 0.001 ? wishX / wishMag : 0;
    const wishDirZ = wishMag > 0.001 ? wishZ / wishMag : 0;

    // --- ÉTAT WALL_CLING (Escalade magnétique automatique) ---
    if (snapshot.state === PLAYER_STATES.WALL_CLING && activeWall) {
      isChargingJump = false;
      jumpChargeTime = 0;
      snapshot.jumpChargeRatio = 0;
      snapshot.isChargingJump = false;

      // Saut mural
      if (input.jumpJustPressed) {
        vel.y = 24.0;
        vel.x = wallNormal.x * 13.5;
        vel.z = wallNormal.z * 13.5;
        snapshot.heading = Math.atan2(wallNormal.x, wallNormal.z);
        snapshot.state = PLAYER_STATES.AIR;
        activeWall = null;
        wallDetachTimer = WALL_DETACH_COOLDOWN;
        eventBus.emit(EVENTS.PLAYER_JUMP, { chargeRatio: 0.35, position: { ...pos } });
        return snapshot;
      }

      // Lâcher prise volontaire
      if (input.slamJustPressed) {
        detachFromWall(4.0);
        return snapshot;
      }

      // Déplacement sur la façade : Haut/Bas = -input.moveZ, Gauche/Droite = tangente murale
      const climbInput = -input.moveZ;
      const strafeInput = input.moveX;
      // Tangente horizontale à droite quand on fait face au mur (-wallNormal)
      const tangentX = -wallNormal.z;
      const tangentZ = wallNormal.x;

      vel.y = climbInput * WALL_CLIMB_SPEED;
      vel.x = tangentX * strafeInput * WALL_STRAFE_SPEED;
      vel.z = tangentZ * strafeInput * WALL_STRAFE_SPEED;

      pos.y += vel.y * dt;
      pos.x += vel.x * dt;
      pos.z += vel.z * dt;

      // Oriente Bob face au mur
      snapshot.heading = Math.atan2(-wallNormal.x, -wallNormal.z);

      // Bruit de pas magnétiques en grimpant
      const climbSpeed = Math.hypot(vel.x, vel.y, vel.z);
      snapshot.speedHorizontal = climbSpeed;
      if (climbSpeed > 1.0) {
        stepTimer -= dt;
        if (stepTimer <= 0) {
          stepTimer = 0.28;
          eventBus.emit(EVENTS.PLAYER_STEP, { state: PLAYER_STATES.WALL_CLING });
        }
      }

      // Auto-mantle en arrivant en haut du toit !
      if (pos.y + height * 0.62 >= activeWall.maxY && climbInput >= 0) {
        pos.y = activeWall.maxY + 0.04;
        pos.x -= wallNormal.x * (radius + 0.45);
        pos.z -= wallNormal.z * (radius + 0.45);
        vel.x = -wallNormal.x * 5.0;
        vel.z = -wallNormal.z * 5.0;
        vel.y = 2.5;
        snapshot.state = PLAYER_STATES.GROUND;
        activeWall = null;
        wallDetachTimer = 0.25;
        eventBus.emit(EVENTS.PLAYER_MANTLE, { position: { ...pos } });
        return snapshot;
      }

      // Descente jusqu'au sol
      if (pos.y <= activeWall.minY + 0.05 && climbInput < -0.1) {
        pos.y = Math.max(0, activeWall.minY);
        snapshot.state = PLAYER_STATES.GROUND;
        activeWall = null;
        wallDetachTimer = 0.2;
        return snapshot;
      }

      // Si Bob sort latéralement de la largeur du mur -> décrochage doux
      const margin = 0.35;
      const onWallBounds =
        Math.abs(wallNormal.x) > 0.5
          ? pos.z >= activeWall.minZ - margin && pos.z <= activeWall.maxZ + margin
          : pos.x >= activeWall.minX - margin && pos.x <= activeWall.maxX + margin;

      if (!onWallBounds) {
        detachFromWall(2.5);
      }

      return snapshot;
    }

    // --- ÉTATS GROUND & AIR ---
    const isGround = snapshot.state === PLAYER_STATES.GROUND;
    if (isGround) {
      coyoteTimer = COYOTE_TIME;
    } else {
      coyoteTimer = Math.max(0, coyoteTimer - dt);
    }

    // Gestion du saut / saut chargé
    if (input.jumpJustPressed) {
      if (coyoteTimer > 0) {
        isChargingJump = true;
        jumpChargeTime = 0;
      } else {
        jumpBufferTimer = JUMP_BUFFER_TIME;
      }
    }

    if (isChargingJump) {
      if (input.jumpHeld && coyoteTimer > 0) {
        jumpChargeTime = Math.min(jumpChargeTime + dt, JUMP_CHARGE_MAX);
        const ratio =
          jumpChargeTime <= JUMP_CHARGE_DELAY
            ? 0
            : (jumpChargeTime - JUMP_CHARGE_DELAY) / (JUMP_CHARGE_MAX - JUMP_CHARGE_DELAY);
        snapshot.jumpChargeRatio = clamp(ratio, 0, 1);
        snapshot.isChargingJump = true;
      } else {
        performJump(snapshot.jumpChargeRatio);
      }
    } else if (jumpBufferTimer > 0 && isGround) {
      performJump(0);
    }

    // Piqué lourd (Slam) en l'air
    if (snapshot.state === PLAYER_STATES.AIR && input.slamJustPressed && !snapshot.isSlamming) {
      snapshot.isSlamming = true;
      vel.y = SLAM_VELOCITY;
      vel.x *= 0.25;
      vel.z *= 0.25;
      eventBus.emit(EVENTS.PLAYER_SLAM_START, { position: { ...pos } });
    }

    // Vitesse horizontale (légèrement réduite pendant la charge du saut pour l'ancrage)
    const maxSpeed =
      (input.sprint ? SPRINT_SPEED : MOVE_SPEED) * (isChargingJump ? 0.55 : 1.0);
    const targetVx = wishX * maxSpeed;
    const targetVz = wishZ * maxSpeed;
    const accel = isGround ? 14 : 14 * AIR_CONTROL;
    const blend = 1 - Math.exp(-accel * dt);

    if (!snapshot.isSlamming) {
      vel.x += (targetVx - vel.x) * blend;
      vel.z += (targetVz - vel.z) * blend;
    }

    // Rotation douce de Bob vers sa direction de marche
    const horizSpeed = Math.hypot(vel.x, vel.z);
    snapshot.speedHorizontal = horizSpeed;
    snapshot.isSprinting = input.sprint && horizSpeed > MOVE_SPEED * 0.9;
    if (wishMag > 0.08 && !snapshot.isSlamming) {
      const targetHeading = Math.atan2(wishDirX, wishDirZ);
      snapshot.heading = lerpAngle(snapshot.heading, targetHeading, 12 * dt);
    }

    // Gravité asymétrique
    if (!isGround) {
      if (snapshot.isSlamming) {
        vel.y = SLAM_VELOCITY;
      } else {
        const g = vel.y > 0 ? GRAVITY_UP : GRAVITY_DOWN;
        vel.y -= g * dt;
      }
    }

    // Intégration position
    const prevY = pos.y;
    pos.x += vel.x * dt;
    pos.z += vel.z * dt;
    pos.y += vel.y * dt;

    // Clamping doux dans la carte Mulhouse
    const limit = WORLD_HALF_SIZE - 9;
    pos.x = clamp(pos.x, -limit, limit);
    pos.z = clamp(pos.z, -limit, limit);

    // Collisions horizontales + déclenchement WALL_CLING automatique
    const { hitClimbableWall, hitNormalX, hitNormalZ } = resolveHorizontalCollisions(
      wishDirX,
      wishDirZ
    );

    if (hitClimbableWall) {
      activeWall = hitClimbableWall;
      wallNormal.x = hitNormalX;
      wallNormal.y = 0;
      wallNormal.z = hitNormalZ;
      snapshot.state = PLAYER_STATES.WALL_CLING;
      snapshot.isSlamming = false;
      isChargingJump = false;
      snapshot.isChargingJump = false;
      snapshot.jumpChargeRatio = 0;
      vel.x = 0;
      vel.y = 0;
      vel.z = 0;
      eventBus.emit(EVENTS.PLAYER_WALL_ATTACH, {
        position: { ...pos },
        wallNormal: { ...wallNormal },
      });
      return snapshot;
    }

    // Collisions verticales (sol & toits)
    const supportY = findSupportY(prevY);
    if (pos.y <= supportY && vel.y <= 0) {
      const wasSlamming = snapshot.isSlamming;
      pos.y = supportY;
      vel.y = 0;
      snapshot.state = PLAYER_STATES.GROUND;
      snapshot.isSlamming = false;

      if (wasSlamming) {
        eventBus.emit(EVENTS.PLAYER_SLAM_IMPACT, {
          position: { ...pos },
          radius: 6.5,
        });
      }
    } else if (pos.y > supportY + 0.12) {
      snapshot.state = PLAYER_STATES.AIR;
    }

    // Bruits de pas rythmés au sol
    if (snapshot.state === PLAYER_STATES.GROUND && horizSpeed > 1.8) {
      stepTimer -= dt;
      if (stepTimer <= 0) {
        stepTimer = snapshot.isSprinting ? 0.24 : 0.34;
        eventBus.emit(EVENTS.PLAYER_STEP, { state: PLAYER_STATES.GROUND });
      }
    } else {
      stepTimer = 0.08;
    }

    return snapshot;
  }

  return {
    snapshot,
    update,
  };
}
