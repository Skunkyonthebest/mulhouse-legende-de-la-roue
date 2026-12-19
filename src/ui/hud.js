import { EVENTS, PLAYER_STATES } from '../contracts.js';
import { createTouchControls } from './touchControls.js';

const STATE_LABELS_FR = {
  [PLAYER_STATES.GROUND]: 'AU SOL',
  [PLAYER_STATES.AIR]: "EN L'AIR",
  [PLAYER_STATES.WALL_CLING]: 'ESCALADE MAGNÉTIQUE',
};

/**
 * HUD français complet : monument courant, jauge de saut chargé,
 * bandeau Flash Info alimenté par patrimoine.json, bouton Muet,
 * contrôles tactiles mobiles et overlay debug F3.
 */
export function createHud({ rootElement, patrimoineData, eventBus, inputManager }) {
  const flashItems = patrimoineData?.flashInfo ?? [];
  const flashText = flashItems.join('   •   ');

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

    <div class="hud-debug" id="hud-debug"></div>

    <div class="hud-saved-toast" id="hud-saved-toast" aria-live="polite"></div>

    <div class="hud-charge-wrap" id="hud-charge-wrap">
      <div class="hud-charge-label">Saut chargé</div>
      <div class="hud-charge-track">
        <div class="hud-charge-fill" id="hud-charge-fill"></div>
      </div>
    </div>

    <div class="hud-controls-hint" id="hud-controls-hint">
      <div><kbd>ZQSD</kbd> / <kbd>WASD</kbd> Déplacer · <kbd>Shift</kbd> Sprint</div>
      <div><kbd>Espace</kbd> Saut (maintenir = ~50 m) · <kbd>C</kbd> / <kbd>Clic droit</kbd> Slam / Lâcher</div>
      <div><kbd>E</kbd> / <kbd>Clic gauche</kbd> Edgar · <kbd>Tab</kbd> / <kbd>B</kbd> Carnet · <kbd>F3</kbd> Debug</div>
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
  const chargeFillEl = rootElement.querySelector('#hud-charge-fill');
  const controlsHintEl = rootElement.querySelector('#hud-controls-hint');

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

  const unsubMonument = eventBus.on(EVENTS.MONUMENT_ENTER, ({ name, subtitle }) => {
    monumentNameEl.textContent = name;
    monumentSubEl.textContent = subtitle || 'Centre-ville de Mulhouse';
  });

  const unsubProgress = eventBus.on(EVENTS.MISSION_PROGRESS, ({ savedCount, totalCount }) => {
    missionPillEl.textContent = `Patrimoine : ${savedCount} / ${totalCount}`;
  });

  const unsubCarnetUnlock = eventBus.on(EVENTS.CARNET_UNLOCK, ({ unlockedCount, totalCount }) => {
    carnetBtnEl.textContent = `Carnet (${unlockedCount}/${totalCount})`;
  });

  const unsubSaved = eventBus.on(EVENTS.OBJECTIVE_SAVED, (data) => {
    showToast(
      `
      <div class="hud-saved-title">Patrimoine sauvé : ${data.nom} (${data.savedCount}/${data.totalCount})</div>
      <div class="hud-saved-schnocki"><strong>Avis des Schnockis :</strong> « ${data.interpretationSchnocki} »</div>
      <div class="hud-saved-history"><strong>Carnet de Mulhouse :</strong> ${data.ficheHistorique}</div>
    `,
      9000
    );
  });

  const unsubCoco = eventBus.on(EVENTS.ALLY_COCO_DECOY, () => {
    showToast(
      `
      <div class="hud-saved-title">Coco — Leurre & Esquive !</div>
      <div class="hud-saved-history">Coco distrait les Schnockis et illumine le prochain objectif avec un faisceau doré !</div>
    `,
      4500
    );
  });

  const unsubPoppy = eventBus.on(EVENTS.ALLY_POPPY_CHARGE, ({ destroyedPylon }) => {
    showToast(
      `
      <div class="hud-saved-title">Poppy — Impact dévastateur !</div>
      <div class="hud-saved-history">${
        destroyedPylon
          ? 'Poppy a pris son élan et pulvérisé un pylône-bouclier des Schnockis !'
          : 'Poppy a chargé l’escouade schnocki à pleine vitesse !'
      }</div>
    `,
      4500
    );
  });

  return {
    toggleDebug,

    update(dt, snapshot, input, nextObjectiveInfo = null) {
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

      // Pastille d'état physique
      statePillEl.textContent = STATE_LABELS_FR[snapshot.state] || snapshot.state;
      statePillEl.className = 'hud-pill';
      if (snapshot.state === PLAYER_STATES.WALL_CLING) {
        statePillEl.classList.add('hud-pill--wall');
      } else if (snapshot.state === PLAYER_STATES.AIR) {
        statePillEl.classList.add('hud-pill--air');
      }

      // Jauge de saut chargé
      const showCharge = snapshot.isChargingJump && snapshot.jumpChargeRatio > 0.02;
      chargeWrapEl.classList.toggle('visible', showCharge);
      if (showCharge) {
        chargeFillEl.style.width = `${Math.round(snapshot.jumpChargeRatio * 100)}%`;
      }

      // Adaptation PC vs Mobile tactile
      controlsHintEl.style.display = input.isTouchMode ? 'none' : '';
      touchControls.update(snapshot, input.isTouchMode);

      // Debug F3
      if (debugVisible) {
        const p = snapshot.position;
        debugEl.innerHTML = [
          `FPS   : ${Math.round(fpsSmooth)}`,
          `ÉTAT  : ${snapshot.state}`,
          `POS   : X=${p.x.toFixed(1)}  Y=${p.y.toFixed(1)}  Z=${p.z.toFixed(1)}`,
          `VIT   : ${snapshot.speedHorizontal.toFixed(1)} m/s (Vy=${snapshot.velocity.y.toFixed(1)})`,
          `MODE  : ${input.isTouchMode ? 'TACTILE' : 'CLAVIER/SOURIS'}`,
        ].join('<br/>');
      }
    },

    dispose() {
      clearTimeout(toastTimeout);
      unsubMonument();
      unsubProgress();
      unsubCarnetUnlock();
      unsubSaved();
      unsubCoco();
      unsubPoppy();
      carnetBtnEl.removeEventListener('click', onCarnetClick);
      debugBtnEl.removeEventListener('click', onDebugClick);
      muteBtnEl.removeEventListener('click', onMuteClick);
      savedToastEl.removeEventListener('click', onToastClick);
      touchControls.dispose();
    },
  };
}
