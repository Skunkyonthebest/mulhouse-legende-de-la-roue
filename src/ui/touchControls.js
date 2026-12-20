import { PLAYER_STATES } from '../contracts.js';
import { CAT_PROFILES } from '../player/catProfiles.js';

/**
 * Contrôles tactiles multi-touch pour téléphone portable :
 * - Moitié gauche : joystick virtuel flottant (sprint auto au bord)
 * - Moitié droite : glisser le doigt pour orienter le regard de la caméra
 * - Boutons pouce droit : CHAT ↻ (switch), POUVOIR (maintien pour Poppy), SAUT (maintien = chargé)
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
      <button type="button" class="touch-btn touch-btn--switch" aria-label="Changer de chat">Chat ↻</button>
      <button type="button" class="touch-btn touch-btn--power" aria-label="Pouvoir du chat">Pouvoir</button>
      <button type="button" class="touch-btn touch-btn--jump" aria-label="Saut chargé">Saut</button>
    </div>
  `;
  container.appendChild(layer);

  const leftZone = layer.querySelector('.touch-zone-left');
  const rightZone = layer.querySelector('.touch-zone-right');
  const joyBase = layer.querySelector('.joystick-base');
  const joyKnob = layer.querySelector('.joystick-knob');
  const btnSwitch = layer.querySelector('.touch-btn--switch');
  const btnPower = layer.querySelector('.touch-btn--power');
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

  const onPowerStart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnPower.classList.add('pressed');
    if (btnPower.dataset.wall === '1') {
      inputManager.triggerTouchDetach();
    } else {
      inputManager.setTouchPower(true);
    }
  };

  const onPowerEnd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnPower.classList.remove('pressed');
    inputManager.setTouchPower(false);
  };

  const onSwitchStart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnSwitch.classList.add('pressed');
    inputManager.requestNextCat();
  };

  const onSwitchEnd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnSwitch.classList.remove('pressed');
  };

  leftZone.addEventListener('touchstart', onLeftStart, { passive: false });
  leftZone.addEventListener('touchmove', onLeftMove, { passive: false });
  leftZone.addEventListener('touchend', onLeftEnd, { passive: false });
  leftZone.addEventListener('touchcancel', onLeftEnd, { passive: false });

  rightZone.addEventListener('touchstart', onRightStart, { passive: false });
  rightZone.addEventListener('touchmove', onRightMove, { passive: false });
  rightZone.addEventListener('touchend', onRightEnd, { passive: false });
  rightZone.addEventListener('touchcancel', onRightEnd, { passive: false });

  btnSwitch.addEventListener('touchstart', onSwitchStart, { passive: false });
  btnSwitch.addEventListener('touchend', onSwitchEnd, { passive: false });
  btnSwitch.addEventListener('touchcancel', onSwitchEnd, { passive: false });

  btnPower.addEventListener('touchstart', onPowerStart, { passive: false });
  btnPower.addEventListener('touchend', onPowerEnd, { passive: false });
  btnPower.addEventListener('touchcancel', onPowerEnd, { passive: false });

  btnJump.addEventListener('touchstart', onJumpStart, { passive: false });
  btnJump.addEventListener('touchend', onJumpEnd, { passive: false });
  btnJump.addEventListener('touchcancel', onJumpEnd, { passive: false });

  return {
    update(snapshot, isTouchMode) {
      layer.classList.toggle('active', Boolean(isTouchMode));
      const isWall = snapshot.state === PLAYER_STATES.WALL_CLING;
      btnPower.dataset.wall = isWall ? '1' : '0';
      if (isWall) {
        btnPower.textContent = 'Lâcher';
      } else {
        const profile = CAT_PROFILES[snapshot.activeCatId];
        btnPower.textContent = profile ? profile.powerShort : 'Pouvoir';
      }
    },
    dispose() {
      layer.remove();
    },
  };
}
