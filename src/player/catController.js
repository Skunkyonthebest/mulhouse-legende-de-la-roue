import {
  CAT_DIMENSIONS,
  CAT_IDS,
  CAT_ORDER,
  EVENTS,
  MAX_DELTA_TIME,
  PLAYER_STATES,
  WORLD_HALF_SIZE,
  createPlayerSnapshot,
} from '../contracts.js';
import { CAT_PROFILES } from './catProfiles.js';

const JUMP_CHARGE_DELAY = 0.11;
const COYOTE_TIME = 0.13;
const JUMP_BUFFER_TIME = 0.13;
const WALL_DETACH_COOLDOWN = 0.22;
const SWITCH_COOLDOWN = 0.25;
const SKUNK_SLAM_VELOCITY = -54;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerpAngle(current, target, t) {
  let diff = ((target - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return current + diff * clamp(t, 0, 1);
}

/**
 * Contrôleur cinématique unifié pilotant directement Skunk, Coco ou Poppy
 * via CAT_PROFILES (GROUND / AIR / WALL_CLING, switch libre, aucun chrono d'échec).
 */
export function createCatController({ colliders, eventBus }) {
  const snapshot = createPlayerSnapshot();

  let coyoteTimer = 0;
  let jumpBufferTimer = 0;
  let jumpChargeTime = 0;
  let isChargingJump = false;
  let wallDetachTimer = 0;
  let activeWall = null;
  let stepTimer = 0;

  let switchCooldown = 0;
  let dashTimer = 0;
  let dashCooldown = 0;
  const dashDir = { x: 0, y: 0, z: 0 };
  let visionCooldown = 0;
  let poppyChargeTime = 0;

  const pos = snapshot.position;
  const vel = snapshot.velocity;
  const wallNormal = snapshot.wallNormal;
  const radius = CAT_DIMENSIONS.radius;
  const height = CAT_DIMENSIONS.height;

  function getProfile() {
    return CAT_PROFILES[snapshot.activeCatId] || CAT_PROFILES[CAT_IDS.SKUNK];
  }

  function switchCat(targetId) {
    if (!targetId || targetId === snapshot.activeCatId || switchCooldown > 0) return;
    if (!CAT_PROFILES[targetId]) return;

    const prevId = snapshot.activeCatId;
    snapshot.activeCatId = targetId;
    switchCooldown = SWITCH_COOLDOWN;
    snapshot.switchBounceTimer = 0.25;

    // Annule proprement les états de pouvoir spécifiques à l'ancien chat
    snapshot.isPoppyCharging = false;
    snapshot.poppyChargeRatio = 0;
    poppyChargeTime = 0;
    if (targetId !== CAT_IDS.SKUNK) {
      snapshot.isSlamming = false;
    }
    if (targetId !== CAT_IDS.COCO) {
      snapshot.isDashing = false;
      dashTimer = 0;
    }

    eventBus.emit(EVENTS.CAT_SWITCH, {
      fromId: prevId,
      toId: targetId,
      profile: CAT_PROFILES[targetId],
      position: { ...pos },
    });
  }

  function performJump(chargeRatio) {
    const profile = getProfile();
    const jumpVel =
      profile.jumpMinVel + (profile.jumpMaxVel - profile.jumpMinVel) * clamp(chargeRatio, 0, 1);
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
      catId: snapshot.activeCatId,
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

  function resolveHorizontalCollisions(wishDirX, wishDirZ) {
    let hitClimbableWall = null;
    let hitNormalX = 0;
    let hitNormalZ = 0;

    for (const box of colliders) {
      if (pos.y + height <= box.minY + 0.06 || pos.y >= box.maxY - 0.06) {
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

        const vn = vel.x * nx + vel.z * nz;
        if (vn < 0) {
          vel.x -= vn * nx;
          vel.z -= vn * nz;
        }

        const pushingIntoWall = wishDirX * nx + wishDirZ * nz < -0.35;
        const wallHeight = box.maxY - box.minY;
        if (
          box.climbable &&
          wallHeight >= 1.6 &&
          pushingIntoWall &&
          wallDetachTimer <= 0 &&
          !snapshot.isSlamming
        ) {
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

  function findSupportY(prevY) {
    let supportY = 0;
    for (const box of colliders) {
      if (
        pos.x + radius * 0.72 > box.minX &&
        pos.x - radius * 0.72 < box.maxX &&
        pos.z + radius * 0.72 > box.minZ &&
        pos.z - radius * 0.72 < box.maxZ
      ) {
        if (prevY >= box.maxY - 0.55 && pos.y <= box.maxY + 0.08) {
          if (box.maxY > supportY) {
            supportY = box.maxY;
          }
        }
      }
    }
    return supportY;
  }

  function handleCatPowers(dt, input, lookDir3D) {
    const profile = getProfile();

    // --- SKUNK : Slam en l'air / Vision Aviateur au sol ---
    if (snapshot.activeCatId === CAT_IDS.SKUNK) {
      if (input.powerJustPressed) {
        if (snapshot.state === PLAYER_STATES.AIR && !snapshot.isSlamming) {
          snapshot.isSlamming = true;
          vel.y = SKUNK_SLAM_VELOCITY;
          vel.x *= 0.25;
          vel.z *= 0.25;
          eventBus.emit(EVENTS.SKUNK_SLAM_START, { position: { ...pos } });
        } else if (snapshot.state === PLAYER_STATES.GROUND && visionCooldown <= 0) {
          visionCooldown = 3.0;
          eventBus.emit(EVENTS.SKUNK_VISION_PULSE, {
            position: { ...pos },
            duration: 5.5,
          });
        }
      }
    }

    // --- COCO : Bond éclair 3D dans la direction du regard (y compris vers le haut) ---
    if (snapshot.activeCatId === CAT_IDS.COCO) {
      if (input.powerJustPressed && dashCooldown <= 0 && !snapshot.isDashing) {
        if (snapshot.state === PLAYER_STATES.WALL_CLING) {
          activeWall = null;
          wallDetachTimer = WALL_DETACH_COOLDOWN;
        }
        snapshot.state = PLAYER_STATES.AIR;
        snapshot.isDashing = true;
        dashTimer = profile.dashDuration;
        dashCooldown = profile.dashCooldown;
        dashDir.x = lookDir3D.x;
        dashDir.y = lookDir3D.y;
        dashDir.z = lookDir3D.z;
        vel.x = dashDir.x * profile.dashSpeed;
        vel.y = dashDir.y * profile.dashSpeed;
        vel.z = dashDir.z * profile.dashSpeed;
        snapshot.heading = Math.atan2(dashDir.x, dashDir.z);
        eventBus.emit(EVENTS.COCO_DASH, {
          position: { ...pos },
          direction: { ...dashDir },
        });
      }
    }

    // --- POPPY : Maintenir (observation/charge) -> Relâcher (charge avant + onde statique) ---
    if (snapshot.activeCatId === CAT_IDS.POPPY) {
      if (input.powerJustPressed && snapshot.state !== PLAYER_STATES.WALL_CLING) {
        snapshot.isPoppyCharging = true;
        poppyChargeTime = 0;
        snapshot.poppyChargeRatio = 0;
        eventBus.emit(EVENTS.POPPY_CHARGE_START, { position: { ...pos } });
      }
      if (snapshot.isPoppyCharging) {
        if (input.powerHeld) {
          poppyChargeTime = Math.min(poppyChargeTime + dt, profile.chargeMaxTime);
          snapshot.poppyChargeRatio = clamp(poppyChargeTime / profile.chargeMaxTime, 0, 1);
        } else {
          const ratio = snapshot.poppyChargeRatio;
          const surge = profile.surgeSpeed * (0.65 + ratio * 0.55);
          // Fonce vers la direction horizontale du regard
          const horizLen = Math.hypot(lookDir3D.x, lookDir3D.z) || 1;
          const dirX = lookDir3D.x / horizLen;
          const dirZ = lookDir3D.z / horizLen;
          vel.x = dirX * surge;
          vel.z = dirZ * surge;
          if (snapshot.state === PLAYER_STATES.GROUND) {
            vel.y = 5.5;
            snapshot.state = PLAYER_STATES.AIR;
          }
          snapshot.heading = Math.atan2(dirX, dirZ);

          const waveRadius =
            profile.waveMinRadius + (profile.waveMaxRadius - profile.waveMinRadius) * ratio;
          eventBus.emit(EVENTS.POPPY_FUR_WAVE, {
            position: { x: pos.x + dirX * 1.4, y: pos.y + 0.6, z: pos.z + dirZ * 1.4 },
            radius: waveRadius,
            chargeRatio: ratio,
          });

          snapshot.isPoppyCharging = false;
          snapshot.poppyChargeRatio = 0;
          poppyChargeTime = 0;
        }
      }
    }
  }

  function update(rawDt, input, cameraAngles) {
    const dt = Math.min(Math.max(rawDt, 0.0001), MAX_DELTA_TIME);

    if (wallDetachTimer > 0) wallDetachTimer = Math.max(0, wallDetachTimer - dt);
    if (jumpBufferTimer > 0) jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);
    if (switchCooldown > 0) switchCooldown = Math.max(0, switchCooldown - dt);
    if (dashCooldown > 0) dashCooldown = Math.max(0, dashCooldown - dt);
    if (visionCooldown > 0) visionCooldown = Math.max(0, visionCooldown - dt);
    if (snapshot.switchBounceTimer > 0) {
      snapshot.switchBounceTimer = Math.max(0, snapshot.switchBounceTimer - dt);
    }

    // --- Switch libre entre les 3 chats (sol, air ou mur) ---
    if (input.switchCatId) {
      switchCat(input.switchCatId);
    } else if (input.switchNextJustPressed) {
      const idx = CAT_ORDER.indexOf(snapshot.activeCatId);
      switchCat(CAT_ORDER[(idx + 1) % CAT_ORDER.length]);
    }

    const profile = getProfile();
    const { yaw, pitch, forward } = cameraAngles;

    // Direction 3D exacte du regard de la caméra (convention unifiée avec heading : forwardXZ = sin(yaw), cos(yaw))
    const cosPitch = Math.cos(pitch);
    const lookDir3D = forward || {
      x: Math.sin(yaw) * cosPitch,
      y: Math.sin(pitch),
      z: Math.cos(yaw) * cosPitch,
    };

    // Pouvoirs actifs des chats
    handleCatPowers(dt, input, lookDir3D);

    // Direction désirée :
    // - PC (style Tank) : Q/D pivotent chat + caméra (géré dans cameraController), Z/S avancent/reculent selon le regard
    // - Mobile (joystick) : déplacement omnidirectionnel relatif au yaw caméra
    const sinYaw = Math.sin(yaw);
    const cosYaw = Math.cos(yaw);
    let wishX = 0;
    let wishZ = 0;
    if (input.isTouchMode) {
      const forwardInput = -input.moveZ;
      const rightInput = input.moveX;
      wishX = forwardInput * sinYaw - rightInput * cosYaw;
      wishZ = forwardInput * cosYaw + rightInput * sinYaw;
    } else {
      const forwardInput = -input.moveZ;
      const backScale = forwardInput < 0 ? 0.78 : 1.0;
      wishX = forwardInput * backScale * sinYaw;
      wishZ = forwardInput * backScale * cosYaw;
    }
    const wishMag = Math.hypot(wishX, wishZ);
    const wishDirX = wishMag > 0.001 ? wishX / wishMag : 0;
    const wishDirZ = wishMag > 0.001 ? wishZ / wishMag : 0;

    // --- ÉTAT WALL_CLING (Adhérence statique aux façades) ---
    if (snapshot.state === PLAYER_STATES.WALL_CLING && activeWall) {
      isChargingJump = false;
      jumpChargeTime = 0;
      snapshot.jumpChargeRatio = 0;
      snapshot.isChargingJump = false;

      if (input.jumpJustPressed) {
        vel.y = profile.wallJumpY;
        vel.x = wallNormal.x * profile.wallJumpPush;
        vel.z = wallNormal.z * profile.wallJumpPush;
        snapshot.heading = Math.atan2(wallNormal.x, wallNormal.z);
        snapshot.state = PLAYER_STATES.AIR;
        activeWall = null;
        wallDetachTimer = WALL_DETACH_COOLDOWN;
        eventBus.emit(EVENTS.PLAYER_JUMP, {
          catId: snapshot.activeCatId,
          chargeRatio: 0.4,
          position: { ...pos },
        });
        return snapshot;
      }

      if (input.detachJustPressed) {
        detachFromWall(4.0);
        return snapshot;
      }

      const climbInput = -input.moveZ;
      const strafeInput = input.moveX;
      const tangentX = -wallNormal.z;
      const tangentZ = wallNormal.x;

      vel.y = climbInput * profile.wallClimbSpeed;
      vel.x = tangentX * strafeInput * profile.wallStrafeSpeed;
      vel.z = tangentZ * strafeInput * profile.wallStrafeSpeed;

      pos.y += vel.y * dt;
      pos.x += vel.x * dt;
      pos.z += vel.z * dt;

      snapshot.heading = Math.atan2(-wallNormal.x, -wallNormal.z);

      const climbSpeed = Math.hypot(vel.x, vel.y, vel.z);
      snapshot.speedHorizontal = climbSpeed;
      if (climbSpeed > 1.0) {
        stepTimer -= dt;
        if (stepTimer <= 0) {
          stepTimer = 0.24;
          eventBus.emit(EVENTS.PLAYER_STEP, { state: PLAYER_STATES.WALL_CLING });
        }
      }

      // Auto-mantle fluide sur le toit
      if (pos.y + height * 0.65 >= activeWall.maxY && climbInput >= 0) {
        pos.y = activeWall.maxY + 0.04;
        pos.x -= wallNormal.x * (radius + 0.35);
        pos.z -= wallNormal.z * (radius + 0.35);
        vel.x = -wallNormal.x * 5.0;
        vel.z = -wallNormal.z * 5.0;
        vel.y = 2.0;
        snapshot.state = PLAYER_STATES.GROUND;
        activeWall = null;
        wallDetachTimer = 0.22;
        eventBus.emit(EVENTS.PLAYER_MANTLE, { position: { ...pos } });
        return snapshot;
      }

      if (pos.y <= activeWall.minY + 0.05 && climbInput < -0.1) {
        pos.y = Math.max(0, activeWall.minY);
        snapshot.state = PLAYER_STATES.GROUND;
        activeWall = null;
        wallDetachTimer = 0.2;
        return snapshot;
      }

      const margin = 0.3;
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

    // Saut / Saut chargé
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
        jumpChargeTime = Math.min(jumpChargeTime + dt, profile.jumpChargeMax);
        const ratio =
          jumpChargeTime <= JUMP_CHARGE_DELAY
            ? 0
            : (jumpChargeTime - JUMP_CHARGE_DELAY) / (profile.jumpChargeMax - JUMP_CHARGE_DELAY);
        snapshot.jumpChargeRatio = clamp(ratio, 0, 1);
        snapshot.isChargingJump = true;
      } else {
        performJump(snapshot.jumpChargeRatio);
      }
    } else if (jumpBufferTimer > 0 && isGround) {
      performJump(0);
    }

    // Fin du Bond éclair de Coco
    if (snapshot.isDashing) {
      dashTimer -= dt;
      vel.x = dashDir.x * profile.dashSpeed;
      vel.y = dashDir.y * profile.dashSpeed;
      vel.z = dashDir.z * profile.dashSpeed;
      if (dashTimer <= 0) {
        snapshot.isDashing = false;
        vel.x *= 0.55;
        vel.y *= 0.55;
        vel.z *= 0.55;
      }
    } else {
      // Vitesse horizontale pilotée par le profil du chat actif
      const chargeSlow = isChargingJump || snapshot.isPoppyCharging ? 0.45 : 1.0;
      const maxSpeed = (input.sprint ? profile.sprintSpeed : profile.moveSpeed) * chargeSlow;
      const targetVx = wishX * maxSpeed;
      const targetVz = wishZ * maxSpeed;
      const accel = isGround ? profile.accelGround : profile.accelGround * profile.airControl;
      const blend = 1 - Math.exp(-accel * dt);

      if (!snapshot.isSlamming) {
        vel.x += (targetVx - vel.x) * blend;
        vel.z += (targetVz - vel.z) * blend;
      }

      if (!isGround) {
        if (snapshot.isSlamming) {
          vel.y = SKUNK_SLAM_VELOCITY;
        } else {
          const g = vel.y > 0 ? profile.gravityUp : profile.gravityDown;
          vel.y -= g * dt;
        }
      }
    }

    const horizSpeed = Math.hypot(vel.x, vel.z);
    snapshot.speedHorizontal = horizSpeed;
    snapshot.isSprinting = input.sprint && horizSpeed > profile.moveSpeed * 0.9;

    if (!snapshot.isSlamming && !snapshot.isDashing) {
      if (input.isTouchMode) {
        if (wishMag > 0.08) {
          const targetHeading = Math.atan2(wishDirX, wishDirZ);
          snapshot.heading = lerpAngle(snapshot.heading, targetHeading, 13 * dt);
        }
      } else {
        // Style Tank : Q/D ou déplacement alignent immédiatement le corps du chat sur le regard caméra.
        // À l'arrêt, si la souris pivote au-delà de ~30°, le corps suit en douceur pour éviter un cou tordu.
        const angleDiff = Math.abs(
          ((yaw - snapshot.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI
        );
        if (input.moveX !== 0) {
          snapshot.heading = lerpAngle(snapshot.heading, yaw, 24 * dt);
        } else if (wishMag > 0.08) {
          snapshot.heading = lerpAngle(snapshot.heading, yaw, 14 * dt);
        } else if (angleDiff > 0.52) {
          snapshot.heading = lerpAngle(snapshot.heading, yaw, 8 * dt);
        }
      }
    }

    // Intégration position
    const prevY = pos.y;
    pos.x += vel.x * dt;
    pos.z += vel.z * dt;
    pos.y += vel.y * dt;

    const limit = WORLD_HALF_SIZE - 9;
    pos.x = clamp(pos.x, -limit, limit);
    pos.z = clamp(pos.z, -limit, limit);

    // Collisions horizontales + WALL_CLING automatique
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
      snapshot.isDashing = false;
      dashTimer = 0;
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
        eventBus.emit(EVENTS.SKUNK_SLAM_IMPACT, {
          position: { ...pos },
          radius: 7.5,
        });
      }
    } else if (pos.y > supportY + 0.1) {
      snapshot.state = PLAYER_STATES.AIR;
    }

    if (snapshot.state === PLAYER_STATES.GROUND && horizSpeed > 1.8) {
      stepTimer -= dt;
      if (stepTimer <= 0) {
        stepTimer = snapshot.isSprinting ? 0.22 : 0.31;
        eventBus.emit(EVENTS.PLAYER_STEP, { state: PLAYER_STATES.GROUND });
      }
    } else {
      stepTimer = 0.08;
    }

    return snapshot;
  }

  return {
    snapshot,
    switchCat,
    update,
  };
}
