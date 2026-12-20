import { CAT_IDS, createEmptyInputState } from '../contracts.js';

/**
 * Unifie les entrées PC (ZQSD/WASD, Flèches pour la caméra, Pointer Lock,
 * clic droit maintenu en secours, Digit1/2/3 & KeyE pour le switch, KeyF / clic gauche pour pouvoir)
 * et Mobile (joystick virtuel + glisser caméra + boutons tactiles).
 */
export function createInputManager(canvas, { onDebugToggle, onCarnetToggle } = {}) {
  const keys = new Set();
  const state = createEmptyInputState();

  let touchMoveX = 0;
  let touchMoveZ = 0;
  let touchJumpHeld = false;
  let touchPowerHeld = false;
  let touchDetachQueued = false;
  let touchSwitchCatId = null;
  let touchSwitchNextQueued = false;

  let lookAccumX = 0;
  let lookAccumY = 0;
  let rightMouseDrag = false;
  let lastDragX = 0;
  let lastDragY = 0;

  let leftMousePowerHeld = false;
  let prevJumpHeld = false;
  let prevPowerHeld = false;
  let keyDetachQueued = false;
  let keySwitchCatId = null;
  let keySwitchNextQueued = false;

  const isCoarsePointer =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(pointer: coarse)').matches;
  state.isTouchMode = Boolean(isCoarsePointer || 'ontouchstart' in window);

  const onKeyDown = (e) => {
    if (e.code === 'F3' || e.key === 'F3') {
      e.preventDefault();
      onDebugToggle?.();
      return;
    }
    if (e.code === 'Tab' || e.code === 'KeyB') {
      e.preventDefault();
      onCarnetToggle?.();
      return;
    }
    if (
      e.code === 'Space' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight'
    ) {
      e.preventDefault();
    }

    if (!keys.has(e.code)) {
      if (e.code === 'Digit1') keySwitchCatId = CAT_IDS.SKUNK;
      else if (e.code === 'Digit2') keySwitchCatId = CAT_IDS.COCO;
      else if (e.code === 'Digit3') keySwitchCatId = CAT_IDS.POPPY;
      else if (e.code === 'KeyE') keySwitchNextQueued = true;
      else if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
        keyDetachQueued = true;
      }
    }
    keys.add(e.code);
  };

  const onKeyUp = (e) => {
    keys.delete(e.code);
  };

  const onMouseMove = (e) => {
    if (document.pointerLockElement === canvas) {
      lookAccumX += e.movementX || 0;
      lookAccumY += e.movementY || 0;
    } else if (rightMouseDrag) {
      lookAccumX += e.clientX - lastDragX;
      lookAccumY += e.clientY - lastDragY;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
    }
  };

  const onMouseDown = (e) => {
    if (state.isTouchMode) return;
    if (e.button === 0 && e.target === canvas) {
      if (document.pointerLockElement !== canvas) {
        canvas.requestPointerLock?.();
      } else {
        leftMousePowerHeld = true;
      }
    } else if (e.button === 2 && e.target === canvas) {
      rightMouseDrag = true;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
    }
  };

  const onMouseUp = (e) => {
    if (e.button === 0) leftMousePowerHeld = false;
    if (e.button === 2) rightMouseDrag = false;
  };

  const onContextMenu = (e) => {
    if (e.target === canvas) e.preventDefault();
  };

  const onPointerLockChange = () => {
    state.isPointerLocked = document.pointerLockElement === canvas;
    if (!state.isPointerLocked) {
      leftMousePowerHeld = false;
    }
  };

  const onFirstTouch = () => {
    state.isTouchMode = true;
  };

  const onBlur = () => {
    keys.clear();
    touchMoveX = 0;
    touchMoveZ = 0;
    touchJumpHeld = false;
    touchPowerHeld = false;
    leftMousePowerHeld = false;
    rightMouseDrag = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('contextmenu', onContextMenu);
  document.addEventListener('pointerlockchange', onPointerLockChange);
  window.addEventListener('touchstart', onFirstTouch, { passive: true });
  window.addEventListener('blur', onBlur);

  return {
    poll() {
      // event.code KeyW/KeyA/KeyS/KeyD = Z/Q/S/D sur AZERTY et W/A/S/D sur QWERTY
      let kbX = 0;
      let kbZ = 0;
      if (keys.has('KeyA')) kbX -= 1;
      if (keys.has('KeyD')) kbX += 1;
      if (keys.has('KeyW')) kbZ -= 1;
      if (keys.has('KeyS')) kbZ += 1;

      const kbMag = Math.hypot(kbX, kbZ);
      if (kbMag > 1) {
        kbX /= kbMag;
        kbZ /= kbMag;
      }

      const touchMag = Math.hypot(touchMoveX, touchMoveZ);
      if (touchMag > 0.05) {
        state.moveX = touchMoveX;
        state.moveZ = touchMoveZ;
        state.sprint = touchMag > 0.85;
      } else {
        state.moveX = kbX;
        state.moveZ = kbZ;
        state.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
      }

      // Flèches directionnelles dédiées au contrôle fluide du regard caméra
      let arrowX = 0;
      let arrowY = 0;
      if (keys.has('ArrowLeft')) arrowX -= 1;
      if (keys.has('ArrowRight')) arrowX += 1;
      if (keys.has('ArrowUp')) arrowY += 1;
      if (keys.has('ArrowDown')) arrowY -= 1;
      state.arrowLookX = arrowX;
      state.arrowLookY = arrowY;

      const jumpHeld = keys.has('Space') || touchJumpHeld;
      state.jumpJustPressed = jumpHeld && !prevJumpHeld;
      state.jumpJustReleased = !jumpHeld && prevJumpHeld;
      state.jumpHeld = jumpHeld;
      prevJumpHeld = jumpHeld;

      const powerHeld = keys.has('KeyF') || leftMousePowerHeld || touchPowerHeld;
      state.powerJustPressed = powerHeld && !prevPowerHeld;
      state.powerJustReleased = !powerHeld && prevPowerHeld;
      state.powerHeld = powerHeld;
      prevPowerHeld = powerHeld;

      state.detachJustPressed = keyDetachQueued || touchDetachQueued;
      keyDetachQueued = false;
      touchDetachQueued = false;

      state.switchCatId = keySwitchCatId || touchSwitchCatId;
      keySwitchCatId = null;
      touchSwitchCatId = null;

      state.switchNextJustPressed = keySwitchNextQueued || touchSwitchNextQueued;
      keySwitchNextQueued = false;
      touchSwitchNextQueued = false;

      state.lookDeltaX = lookAccumX;
      state.lookDeltaY = lookAccumY;
      lookAccumX = 0;
      lookAccumY = 0;

      return state;
    },

    // Pont pour les contrôles tactiles et boutons HUD
    setTouchMove(x, z) {
      touchMoveX = x;
      touchMoveZ = z;
      state.isTouchMode = true;
    },
    addTouchLook(dx, dy) {
      lookAccumX += dx;
      lookAccumY += dy;
      state.isTouchMode = true;
    },
    setTouchJump(held) {
      touchJumpHeld = held;
      state.isTouchMode = true;
    },
    setTouchPower(held) {
      touchPowerHeld = held;
      state.isTouchMode = true;
    },
    triggerTouchDetach() {
      touchDetachQueued = true;
      state.isTouchMode = true;
    },
    requestCatSwitch(catId) {
      touchSwitchCatId = catId;
    },
    requestNextCat() {
      touchSwitchNextQueued = true;
    },

    isTouchMode() {
      return state.isTouchMode;
    },

    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('touchstart', onFirstTouch);
      window.removeEventListener('blur', onBlur);
    },
  };
}
