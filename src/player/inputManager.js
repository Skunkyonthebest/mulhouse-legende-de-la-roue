import { CAT_IDS, createEmptyInputState } from '../contracts.js';

/**
 * Unifie les entrées PC (ZQSD/WASD en style Tank, souris libre sans clic ni Pointer Lock,
 * Flèches en complément caméra, Digit1/2/3 & KeyE pour le switch, KeyF / clic gauche pour pouvoir)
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
  let hasLastMouse = false;
  let lastMouseX = 0;
  let lastMouseY = 0;
  let lastTouchTime = -1000;

  let leftMousePowerHeld = false;
  let prevJumpHeld = false;
  let prevPowerHeld = false;
  let keyDetachQueued = false;
  let keySwitchCatId = null;
  let keySwitchNextQueued = false;

  // Ne pas utiliser `'ontouchstart' in window` qui bloque la souris sur les PC portables tactiles
  const isCoarsePointer =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(pointer: coarse)').matches &&
    !window.matchMedia('(pointer: fine)').matches;
  state.isTouchMode = Boolean(isCoarsePointer);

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
    // Ignore les mousemove synthétiques émis juste après un contact tactile
    if (performance.now() - lastTouchTime < 500) return;
    state.isTouchMode = false;

    if (!hasLastMouse) {
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      hasLastMouse = true;
      return;
    }

    const dx = e.clientX - lastMouseX;
    const dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;

    // Filtre anti-saut si le curseur sort et revient par un autre bord de la fenêtre
    if (Math.abs(dx) <= 120 && Math.abs(dy) <= 120) {
      lookAccumX += dx;
      lookAccumY += dy;
    }
  };

  const onMouseLeave = () => {
    hasLastMouse = false;
  };

  const onMouseDown = (e) => {
    if (performance.now() - lastTouchTime < 500) return;
    state.isTouchMode = false;
    if (e.button === 0 && e.target === canvas) {
      leftMousePowerHeld = true;
    }
  };

  const onMouseUp = (e) => {
    if (e.button === 0) leftMousePowerHeld = false;
  };

  const onContextMenu = (e) => {
    if (e.target === canvas) e.preventDefault();
  };

  const onFirstTouch = () => {
    lastTouchTime = performance.now();
    state.isTouchMode = true;
    hasLastMouse = false;
  };

  const onBlur = () => {
    keys.clear();
    touchMoveX = 0;
    touchMoveZ = 0;
    touchJumpHeld = false;
    touchPowerHeld = false;
    leftMousePowerHeld = false;
    hasLastMouse = false;
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  document.addEventListener('mouseleave', onMouseLeave);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('contextmenu', onContextMenu);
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
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('touchstart', onFirstTouch);
      window.removeEventListener('blur', onBlur);
    },
  };
}
