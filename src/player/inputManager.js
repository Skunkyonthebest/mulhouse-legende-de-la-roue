import { createEmptyInputState } from '../contracts.js';

/**
 * Unifie les entrées PC (ZQSD/WASD/Flèches + Souris Pointer Lock)
 * et Mobile (joystick virtuel + glisser caméra + boutons tactiles).
 */
export function createInputManager(canvas, { onDebugToggle, onCarnetToggle } = {}) {
  const keys = new Set();
  const state = createEmptyInputState();

  let touchMoveX = 0;
  let touchMoveZ = 0;
  let touchJumpHeld = false;
  let touchSlamQueued = false;
  let touchEdgarQueued = false;
  let lookAccumX = 0;
  let lookAccumY = 0;
  let prevJumpHeld = false;
  let keySlamQueued = false;
  let keyEdgarQueued = false;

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
      if (e.code === 'KeyC' || e.code === 'ControlLeft' || e.code === 'ControlRight') {
        keySlamQueued = true;
      }
      if (e.code === 'KeyE') {
        keyEdgarQueued = true;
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
    }
  };

  const onMouseDown = (e) => {
    if (state.isTouchMode) return;
    if (e.button === 0 && e.target === canvas) {
      if (document.pointerLockElement !== canvas) {
        canvas.requestPointerLock?.();
      } else {
        keyEdgarQueued = true;
      }
    } else if (e.button === 2 && document.pointerLockElement === canvas) {
      keySlamQueued = true;
    }
  };

  const onContextMenu = (e) => {
    if (e.target === canvas) e.preventDefault();
  };

  const onPointerLockChange = () => {
    state.isPointerLocked = document.pointerLockElement === canvas;
  };

  const onFirstTouch = () => {
    state.isTouchMode = true;
  };

  const onBlur = () => {
    keys.clear();
    touchMoveX = 0;
    touchMoveZ = 0;
    touchJumpHeld = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('contextmenu', onContextMenu);
  document.addEventListener('pointerlockchange', onPointerLockChange);
  window.addEventListener('touchstart', onFirstTouch, { passive: true });
  window.addEventListener('blur', onBlur);

  return {
    /**
     * Met à jour et retourne l'état d'entrées pour la frame courante.
     */
    poll() {
      // event.code KeyW/KeyA/KeyS/KeyD correspond nativement à Z/Q/S/D sur AZERTY et W/A/S/D sur QWERTY
      let kbX = 0;
      let kbZ = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) kbX -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) kbX += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) kbZ -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) kbZ += 1;

      const kbMag = Math.hypot(kbX, kbZ);
      if (kbMag > 1) {
        kbX /= kbMag;
        kbZ /= kbMag;
      }

      const touchMag = Math.hypot(touchMoveX, touchMoveZ);
      if (touchMag > 0.05) {
        state.moveX = touchMoveX;
        state.moveZ = touchMoveZ;
        state.sprint = touchMag > 0.85; // Sprint automatique sur mobile au bord du joystick
      } else {
        state.moveX = kbX;
        state.moveZ = kbZ;
        state.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
      }

      const jumpHeld = keys.has('Space') || touchJumpHeld;
      state.jumpJustPressed = jumpHeld && !prevJumpHeld;
      state.jumpJustReleased = !jumpHeld && prevJumpHeld;
      state.jumpHeld = jumpHeld;
      prevJumpHeld = jumpHeld;

      state.slamJustPressed = keySlamQueued || touchSlamQueued;
      keySlamQueued = false;
      touchSlamQueued = false;

      state.edgarJustPressed = keyEdgarQueued || touchEdgarQueued;
      keyEdgarQueued = false;
      touchEdgarQueued = false;

      state.lookDeltaX = lookAccumX;
      state.lookDeltaY = lookAccumY;
      lookAccumX = 0;
      lookAccumY = 0;

      return state;
    },

    // Pont pour les contrôles tactiles (src/ui/touchControls.js)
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
    triggerTouchSlam() {
      touchSlamQueued = true;
      state.isTouchMode = true;
    },
    triggerTouchEdgar() {
      touchEdgarQueued = true;
      state.isTouchMode = true;
    },

    isTouchMode() {
      return state.isTouchMode;
    },

    dispose() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('contextmenu', onContextMenu);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      window.removeEventListener('touchstart', onFirstTouch);
      window.removeEventListener('blur', onBlur);
    },
  };
}
