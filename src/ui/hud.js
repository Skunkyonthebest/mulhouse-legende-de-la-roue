import { CAT_ORDER, EVENTS, PLAYER_STATES } from '../contracts.js';
import { CAT_PROFILES } from '../player/catProfiles.js';
import { createTouchControls } from './touchControls.js';

const STATE_LABELS_FR = {
  [PLAYER_STATES.GROUND]: 'AU SOL',
  [PLAYER_STATES.AIR]: "EN L'AIR",
  [PLAYER_STATES.WALL_CLING]: 'ESCALADE STATIQUE',
};

/**
 * HUD français complet :
 * - Bannière monument + boussole d'objectif
 * - Sélecteur des 3 chats jouables ([1] Skunk, [2] Coco, [3] Poppy) + pouvoir actif
 * - Jauge unifiée (saut chargé ou charge statique de Poppy)
 * - Bandeau Flash Info, Carnet de Mulhouse, bouton Muet, contrôles tactiles et debug F3
 */
export function createHud({ rootElement, patrimoineData, eventBus, inputManager }) {
  const flashItems = patrimoineData?.flashInfo ?? [];
  const flashText = flashItems.join('   •   ');

  const squadButtonsHtml = CAT_ORDER.map((id, idx) => {
    const p = CAT_PROFILES[id];
    return `<button type="button" class="cat-slot ${idx === 0 ? 'active' : ''}" data-cat-id="${id}">
      <span class="cat-slot-key">${idx + 1}</span>
      <span class="cat-slot-name">${p.nom}</span>
    </button>`;
  }).join('');

  rootElement.innerHTML = `
    <div class="hud-monument">
      <div class="hud-game-title">Mulhouse : La Légende de la Roue</div>
      <div class="hud-monument-name" id="hud-monument-name">Place de la Réunion</div>
      <div class="hud-monument-sub" id="hud-monument-sub">Cœur historique & Fontaine du Hallebardier</div>
      <div class="hud-compass" id="hud-compass">Objectif : Pylônes — Hôtel de Ville</div>
    </div>

    <div class="hud-top-right">
      <div class="hud-pill hud-pill--mission" id="hud-mission-pill">Patrimoine : 0 / 4</div>
      <div class="hud-pill" id="hud-state-pill">AU SOL</div>
      <button type="button" class="hud-btn hud-btn--carnet" id="hud-carnet-btn">Carnet (1/7)</button>
      <button type="button" class="hud-btn" id="hud-debug-btn">F3</button>
      <button type="button" class="hud-btn" id="hud-mute-btn">Son : ON</button>
    </div>

    <div class="hud-squad-bar" id="hud-squad-bar">
      <div class="hud-squad-slots">${squadButtonsHtml}</div>
      <div class="hud-power-desc" id="hud-power-desc">Pouvoir [F] : ${CAT_PROFILES.skunk.powerName}</div>
    </div>

    <div class="hud-debug" id="hud-debug"></div>

    <div class="hud-saved-toast" id="hud-saved-toast" aria-live="polite"></div>

    <div class="hud-charge-wrap" id="hud-charge-wrap">
      <div class="hud-charge-label" id="hud-charge-label">Saut chargé</div>
      <div class="hud-charge-track">
        <div class="hud-charge-fill" id="hud-charge-fill"></div>
      </div>
    </div>

    <div class="hud-controls-hint" id="hud-controls-hint">
      <div><kbd>Z/S</kbd> Avancer/Reculer · <kbd>Q/D</kbd> Tourner · <kbd>Souris libre / Flèches</kbd> Regard</div>
      <div><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> / <kbd>E</kbd> Changer de chat · <kbd>F</kbd> / <kbd>Clic gauche</kbd> Pouvoir</div>
      <div><kbd>Espace</kbd> Saut chargé · <kbd>C</kbd> Lâcher mur · <kbd>Tab</kbd> Carnet · <kbd>F3</kbd> Debug</div>
    </div>

    <div class="hud-flash-bar">
      <div class="hud-flash-badge">Flash Info</div>
      <div class="hud-flash-ticker">
        <div class="hud-flash-track">${flashText}</div>
      </div>
    </div>
  `;

  const monumentNameEl = rootElement.querySelector('#hud-monument-name');
  const monumentSubEl = rootElement.querySelector('#hud-monument-sub');
  const compassEl = rootElement.querySelector('#hud-compass');
  const missionPillEl = rootElement.querySelector('#hud-mission-pill');
  const statePillEl = rootElement.querySelector('#hud-state-pill');
  const carnetBtnEl = rootElement.querySelector('#hud-carnet-btn');
  const debugBtnEl = rootElement.querySelector('#hud-debug-btn');
  const muteBtnEl = rootElement.querySelector('#hud-mute-btn');
  const debugEl = rootElement.querySelector('#hud-debug');
  const savedToastEl = rootElement.querySelector('#hud-saved-toast');
  const chargeWrapEl = rootElement.querySelector('#hud-charge-wrap');
  const chargeLabelEl = rootElement.querySelector('#hud-charge-label');
  const chargeFillEl = rootElement.querySelector('#hud-charge-fill');
  const controlsHintEl = rootElement.querySelector('#hud-controls-hint');
  const powerDescEl = rootElement.querySelector('#hud-power-desc');
  const squadButtons = Array.from(rootElement.querySelectorAll('.cat-slot'));

  const touchControls = createTouchControls(rootElement, inputManager);

  let isMuted = false;
  let debugVisible = false;
  let fpsSmooth = 60;
  let toastTimeout = 0;

  function showToast(html, durationMs = 7000) {
    savedToastEl.innerHTML = html;
    savedToastEl.classList.add('visible');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      savedToastEl.classList.remove('visible');
    }, durationMs);
  }

  function updateSquadVisual(activeCatId) {
    const profile = CAT_PROFILES[activeCatId];
    for (const btn of squadButtons) {
      btn.classList.toggle('active', btn.dataset.catId === activeCatId);
    }
    if (profile) {
      powerDescEl.textContent = `Pouvoir [F] : ${profile.powerName}`;
    }
  }

  const onSquadClick = (e) => {
    e.stopPropagation();
    const catId = e.currentTarget.dataset.catId;
    if (catId) inputManager.requestCatSwitch(catId);
  };
  for (const btn of squadButtons) {
    btn.addEventListener('click', onSquadClick);
  }

  const toggleDebug = () => {
    debugVisible = !debugVisible;
    debugEl.classList.toggle('visible', debugVisible);
  };

  const onCarnetClick = (e) => {
    e.stopPropagation();
    eventBus.emit(EVENTS.CARNET_TOGGLE);
  };
  carnetBtnEl.addEventListener('click', onCarnetClick);

  const onDebugClick = (e) => {
    e.stopPropagation();
    toggleDebug();
  };
  debugBtnEl.addEventListener('click', onDebugClick);

  const onMuteClick = (e) => {
    e.stopPropagation();
    isMuted = !isMuted;
    muteBtnEl.textContent = isMuted ? 'Son : MUET' : 'Son : ON';
    eventBus.emit(EVENTS.AUDIO_TOGGLE_MUTE, { muted: isMuted });
  };
  muteBtnEl.addEventListener('click', onMuteClick);

  const onToastClick = () => {
    savedToastEl.classList.remove('visible');
  };
  savedToastEl.addEventListener('click', onToastClick);

  const unsubs = [
    eventBus.on(EVENTS.MONUMENT_ENTER, ({ name, subtitle }) => {
      monumentNameEl.textContent = name;
      monumentSubEl.textContent = subtitle || 'Centre-ville de Mulhouse';
    }),
    eventBus.on(EVENTS.MISSION_PROGRESS, ({ savedCount, totalCount }) => {
      missionPillEl.textContent = `Patrimoine : ${savedCount} / ${totalCount}`;
    }),
    eventBus.on(EVENTS.CARNET_UNLOCK, ({ unlockedCount, totalCount }) => {
      carnetBtnEl.textContent = `Carnet (${unlockedCount}/${totalCount})`;
    }),
    eventBus.on(EVENTS.CAT_SWITCH, ({ toId }) => {
      updateSquadVisual(toId);
    }),
    eventBus.on(EVENTS.SKUNK_VISION_PULSE, () => {
      showToast(
        `<div class="hud-saved-title">Skunk — Vision Aviateur !</div>
         <div class="hud-saved-history">Tous les pylônes, bulles et mini-soucoupes des Schnockis sont mis en surbrillance !</div>`,
        3200
      );
    }),
    eventBus.on(EVENTS.OBJECTIVE_SAVED, (data) => {
      showToast(
        `<div class="hud-saved-title">Patrimoine sauvé : ${data.nom} (${data.savedCount}/${data.totalCount})</div>
         <div class="hud-saved-schnocki"><strong>Avis des Schnockis :</strong> « ${data.interpretationSchnocki} »</div>
         <div class="hud-saved-history"><strong>Carnet de Mulhouse :</strong> ${data.ficheHistorique}</div>`,
        9000
      );
    }),
  ];

  return {
    toggleDebug,

    update(dt, snapshot, input, nextObjectiveInfo = null, cameraAngles = { yaw: 0, pitch: 0 }) {
      if (dt > 0) {
        const instantFps = 1 / dt;
        fpsSmooth += (instantFps - fpsSmooth) * 0.1;
      }

      if (nextObjectiveInfo && nextObjectiveInfo.position) {
        const d = Math.round(
          Math.hypot(
            nextObjectiveInfo.position.x - snapshot.position.x,
            nextObjectiveInfo.position.z - snapshot.position.z
          )
        );
        compassEl.textContent = `Cap : ${nextObjectiveInfo.label} (${d} m)`;
        compassEl.classList.remove('done');
      } else {
        compassEl.textContent = 'Mulhouse est sauvée ! Exploration libre';
        compassEl.classList.add('done');
      }

      statePillEl.textContent = STATE_LABELS_FR[snapshot.state] || snapshot.state;
      statePillEl.className = 'hud-pill';
      if (snapshot.state === PLAYER_STATES.WALL_CLING) {
        statePillEl.classList.add('hud-pill--wall');
      } else if (snapshot.state === PLAYER_STATES.AIR) {
        statePillEl.classList.add('hud-pill--air');
      }

      // Jauge unifiée : charge Poppy ou saut chargé
      if (snapshot.isPoppyCharging) {
        chargeWrapEl.classList.add('visible');
        chargeLabelEl.textContent = 'Onde statique (Poppy)';
        chargeFillEl.style.width = `${Math.round(snapshot.poppyChargeRatio * 100)}%`;
      } else if (snapshot.isChargingJump && snapshot.jumpChargeRatio > 0.02) {
        chargeWrapEl.classList.add('visible');
        chargeLabelEl.textContent = 'Saut chargé';
        chargeFillEl.style.width = `${Math.round(snapshot.jumpChargeRatio * 100)}%`;
      } else {
        chargeWrapEl.classList.remove('visible');
      }

      controlsHintEl.style.display = input.isTouchMode ? 'none' : '';
      touchControls.update(snapshot, input.isTouchMode);

      if (debugVisible) {
        const p = snapshot.position;
        debugEl.innerHTML = [
          `FPS   : ${Math.round(fpsSmooth)}`,
          `CHAT  : ${snapshot.activeCatId.toUpperCase()}`,
          `ÉTAT  : ${snapshot.state}`,
          `POS   : X=${p.x.toFixed(1)}  Y=${p.y.toFixed(1)}  Z=${p.z.toFixed(1)}`,
          `CAM   : yaw=${cameraAngles.yaw.toFixed(2)}  pitch=${cameraAngles.pitch.toFixed(2)}`,
          `VIT   : ${snapshot.speedHorizontal.toFixed(1)} m/s (Vy=${snapshot.velocity.y.toFixed(1)})`,
        ].join('<br/>');
      }
    },

    dispose() {
      clearTimeout(toastTimeout);
      for (const u of unsubs) u();
      for (const btn of squadButtons) btn.removeEventListener('click', onSquadClick);
      carnetBtnEl.removeEventListener('click', onCarnetClick);
      debugBtnEl.removeEventListener('click', onDebugClick);
      muteBtnEl.removeEventListener('click', onMuteClick);
      savedToastEl.removeEventListener('click', onToastClick);
      touchControls.dispose();
    },
  };
}
