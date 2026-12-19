import { PLAYER_STATES } from '../contracts.js';

/**
 * Contrôles tactiles multi-touch pour téléphone portable :
 * - Moitié gauche : joystick virtuel flottant (sprint auto au bord)
 * - Moitié droite : glisser le doigt pour orienter la caméra
 * - Boutons pouce droit : SAUT (maintien = saut chargé) & SLAM / LÂCHER
 */
export function createTouchControls(container, inputManager) {
  const layer = document.createElement('div');
  layer.className = 'touch-layer';
  layer.innerHTML = `
    <div class="touch-zone-left">
      <div class="joystick-base">
        <div class="joystick-knob"></div>
      </div>
    </div>
    <div class="touch-zone-right"></div>
    <div class="touch-actions">
      <button type="button" class="touch-btn touch-btn--edgar" aria-label="Piqué d'Edgar">Edgar</button>
      <button type="button" class="touch-btn touch-btn--slam" aria-label="Slam ou lâcher">Slam</button>
      <button type="button" class="touch-btn touch-btn--jump" aria-label="Saut chargé">Saut</button>
    </div>
  `;
  container.appendChild(layer);

  const leftZone = layer.querySelector('.touch-zone-left');
  const rightZone = layer.querySelector('.touch-zone-right');
  const joyBase = layer.querySelector('.joystick-base');
  const joyKnob = layer.querySelector('.joystick-knob');
  const btnEdgar = layer.querySelector('.touch-btn--edgar');
  const btnSlam = layer.querySelector('.touch-btn--slam');
  const btnJump = layer.querySelector('.touch-btn--jump');

  const MAX_RADIUS = 46;
  let joyTouchId = null;
  let joyOriginX = 0;
  let joyOriginY = 0;

  let lookTouchId = null;
  let lastLookX = 0;
  let lastLookY = 0;

  function updateJoystick(clientX, clientY) {
    const dx = clientX - joyOriginX;
    const dy = clientY - joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);
    const nx = dist > 0.001 ? (Math.cos(angle) * clamped) / MAX_RADIUS : 0;
    const ny = dist > 0.001 ? (Math.sin(angle) * clamped) / MAX_RADIUS : 0;

    joyKnob.style.transform = `translate(${nx * MAX_RADIUS}px, ${ny * MAX_RADIUS}px)`;
    inputManager.setTouchMove(nx, ny);
  }

  const onLeftStart = (e) => {
    e.preventDefault();
    if (joyTouchId !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    joyTouchId = t.identifier;
    const rect = leftZone.getBoundingClientRect();
    joyOriginX = t.clientX;
    joyOriginY = t.clientY;
    joyBase.style.left = `${t.clientX - rect.left}px`;
    joyBase.style.top = `${t.clientY - rect.top}px`;
    joyBase.classList.add('visible');
    updateJoystick(t.clientX, t.clientY);
  };

  const onLeftMove = (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) {
        updateJoystick(t.clientX, t.clientY);
      }
    }
  };

  const onLeftEnd = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) {
        joyTouchId = null;
        joyBase.classList.remove('visible');
        joyKnob.style.transform = 'translate(0px, 0px)';
        inputManager.setTouchMove(0, 0);
      }
    }
  };

  const onRightStart = (e) => {
    e.preventDefault();
    if (lookTouchId !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    lookTouchId = t.identifier;
    lastLookX = t.clientX;
    lastLookY = t.clientY;
  };

  const onRightMove = (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        const dx = t.clientX - lastLookX;
        const dy = t.clientY - lastLookY;
        lastLookX = t.clientX;
        lastLookY = t.clientY;
        inputManager.addTouchLook(dx, dy);
      }
    }
  };

  const onRightEnd = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        lookTouchId = null;
      }
    }
  };

  const onJumpStart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnJump.classList.add('pressed');
    inputManager.setTouchJump(true);
  };

  const onJumpEnd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnJump.classList.remove('pressed');
    inputManager.setTouchJump(false);
  };

  const onSlamStart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnSlam.classList.add('pressed');
    inputManager.triggerTouchSlam();
  };

  const onSlamEnd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnSlam.classList.remove('pressed');
  };

  const onEdgarStart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnEdgar.classList.add('pressed');
    inputManager.triggerTouchEdgar();
  };

  const onEdgarEnd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnEdgar.classList.remove('pressed');
  };

  leftZone.addEventListener('touchstart', onLeftStart, { passive: false });
  leftZone.addEventListener('touchmove', onLeftMove, { passive: false });
  leftZone.addEventListener('touchend', onLeftEnd, { passive: false });
  leftZone.addEventListener('touchcancel', onLeftEnd, { passive: false });

  rightZone.addEventListener('touchstart', onRightStart, { passive: false });
  rightZone.addEventListener('touchmove', onRightMove, { passive: false });
  rightZone.addEventListener('touchend', onRightEnd, { passive: false });
  rightZone.addEventListener('touchcancel', onRightEnd, { passive: false });

  btnEdgar.addEventListener('touchstart', onEdgarStart, { passive: false });
  btnEdgar.addEventListener('touchend', onEdgarEnd, { passive: false });
  btnEdgar.addEventListener('touchcancel', onEdgarEnd, { passive: false });

  btnJump.addEventListener('touchstart', onJumpStart, { passive: false });
  btnJump.addEventListener('touchend', onJumpEnd, { passive: false });
  btnJump.addEventListener('touchcancel', onJumpEnd, { passive: false });

  btnSlam.addEventListener('touchstart', onSlamStart, { passive: false });
  btnSlam.addEventListener('touchend', onSlamEnd, { passive: false });
  btnSlam.addEventListener('touchcancel', onSlamEnd, { passive: false });

  return {
    update(snapshot, isTouchMode) {
      layer.classList.toggle('active', Boolean(isTouchMode));
      btnSlam.textContent =
        snapshot.state === PLAYER_STATES.WALL_CLING ? 'Lâcher' : 'Slam';
    },
    dispose() {
      layer.remove();
    },
  };
}
