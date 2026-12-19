import { EVENTS } from '../contracts.js';

/**
 * Modale de victoire patrimoniale lorsque les 4 lieux majeurs sont sauvés.
 * Zéro fin bloquante : le joueur peut ouvrir le Carnet ou continuer à explorer librement.
 */
export function createVictoryModal({ rootElement, patrimoineData, eventBus }) {
  const victoryData = patrimoineData?.victoire ?? {};
  const maireVictory = (patrimoineData?.communiquesSatire ?? []).find(
    (c) => c.declencheur === 'victory'
  );

  let isOpen = false;
  const overlay = document.createElement('div');
  overlay.className = 'victory-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', victoryData.titre || 'Mulhouse est sauvée !');
  overlay.innerHTML = `
    <div class="victory-dialog">
      <div class="victory-kicker">Mulhouse : La Légende de la Roue</div>
      <h2 class="victory-title">${victoryData.titre || 'Mulhouse est sauvée !'}</h2>
      <p class="victory-sub">${victoryData.sousTitre || ''}</p>
      <p class="victory-summary">${victoryData.resume || ''}</p>
      ${
        maireVictory
          ? `<div class="victory-quote"><strong>${maireVictory.role} :</strong> « ${maireVictory.texte} »</div>`
          : ''
      }
      <p class="victory-footer-note">${victoryData.citationFinale || ''}</p>
      <div class="victory-actions">
        <button type="button" class="hud-btn hud-btn--carnet" id="victory-carnet-btn">Ouvrir le Carnet de Mulhouse</button>
        <button type="button" class="hud-btn" id="victory-continue-btn">Continuer à explorer librement</button>
      </div>
    </div>
  `;
  rootElement.appendChild(overlay);

  const carnetBtn = overlay.querySelector('#victory-carnet-btn');
  const continueBtn = overlay.querySelector('#victory-continue-btn');

  function setOpen(next) {
    isOpen = Boolean(next);
    overlay.classList.toggle('visible', isOpen);
    if (isOpen && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  const onCarnetClick = (e) => {
    e.stopPropagation();
    setOpen(false);
    eventBus.emit(EVENTS.CARNET_TOGGLE);
  };
  const onContinueClick = (e) => {
    e.stopPropagation();
    setOpen(false);
  };

  carnetBtn.addEventListener('click', onCarnetClick);
  continueBtn.addEventListener('click', onContinueClick);

  const unsubVictory = eventBus.on(EVENTS.GAME_VICTORY, () => {
    setTimeout(() => setOpen(true), 1200);
  });

  return {
    isOpen() {
      return isOpen;
    },
    dispose() {
      unsubVictory();
      carnetBtn.removeEventListener('click', onCarnetClick);
      continueBtn.removeEventListener('click', onContinueClick);
      overlay.remove();
    },
  };
}
