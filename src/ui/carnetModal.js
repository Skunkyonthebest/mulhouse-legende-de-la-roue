import { EVENTS } from '../contracts.js';

/**
 * Modale « Carnet de Mulhouse » consultable à tout moment (bouton Carnet ou Tab / B).
 * Lit 100 % des fiches historiques et interprétations absurdes des Schnockis
 * depuis src/data/patrimoine.json.
 */
export function createCarnetModal({ rootElement, patrimoineData, eventBus }) {
  const monuments = patrimoineData?.monuments ?? [];
  const unlockedIds = new Set(['place-reunion']); // Déjà sur la Place de la Réunion au départ
  const savedIds = new Set();
  let cocoMet = false;
  let poppyMet = false;
  let isOpen = false;

  const overlay = document.createElement('div');
  overlay.className = 'carnet-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Carnet de Mulhouse');
  overlay.innerHTML = `
    <div class="carnet-dialog">
      <div class="carnet-header">
        <div>
          <div class="carnet-kicker">Mulhouse : La Légende de la Roue</div>
          <h2 class="carnet-title">Carnet de Mulhouse</h2>
        </div>
        <button type="button" class="hud-btn carnet-close-btn" id="carnet-close-btn">Fermer</button>
      </div>
      <div class="carnet-allies" id="carnet-allies"></div>
      <div class="carnet-grid" id="carnet-grid"></div>
    </div>
  `;
  rootElement.appendChild(overlay);

  const closeBtn = overlay.querySelector('#carnet-close-btn');
  const alliesEl = overlay.querySelector('#carnet-allies');
  const gridEl = overlay.querySelector('#carnet-grid');

  function render() {
    alliesEl.innerHTML = `
      <div class="carnet-ally ${cocoMet ? 'met' : ''}">
        <strong>Coco</strong> — ${cocoMet ? 'Rencontrée ! Guide agile & leurre sur les toits.' : 'À repérer sur les toits à l’Est (halo doré).'}
      </div>
      <div class="carnet-ally ${poppyMet ? 'met' : ''}">
        <strong>Poppy</strong> — ${poppyMet ? 'Rencontrée ! Charge dévastatrice contre les pylônes.' : 'En observation près de l’Hôtel de Ville (halo doré).'}
      </div>
    `;

    gridEl.innerHTML = monuments
      .map((m) => {
        const unlocked = unlockedIds.has(m.id);
        const saved = savedIds.has(m.id);
        if (!unlocked) {
          return `
            <article class="carnet-card carnet-card--locked">
              <div class="carnet-card-head">
                <h3>${m.nom}</h3>
                <span class="carnet-badge">À découvrir</span>
              </div>
              <p class="carnet-locked-hint">Explore ce lieu ou chasse les Schnockis pour débloquer sa fiche historique et l’analyse farfelue du Musée Galactique.</p>
            </article>
          `;
        }
        return `
          <article class="carnet-card ${saved ? 'carnet-card--saved' : ''}">
            <div class="carnet-card-head">
              <div>
                <h3>${m.nom}</h3>
                <div class="carnet-card-sub">${m.sousTitre || ''}</div>
              </div>
              <span class="carnet-badge ${saved ? 'carnet-badge--saved' : 'carnet-badge--seen'}">
                ${saved ? 'Sauvé !' : 'Visité'}
              </span>
            </div>
            <div class="carnet-schnocki">
              <strong>Interprétation des Schnockis :</strong> « ${m.interpretationSchnocki} »
            </div>
            <p class="carnet-history">${m.ficheHistorique}</p>
          </article>
        `;
      })
      .join('');
  }

  function unlock(id) {
    if (!id || unlockedIds.has(id)) return;
    if (!monuments.some((m) => m.id === id)) return;
    unlockedIds.add(id);
    eventBus.emit(EVENTS.CARNET_UNLOCK, {
      id,
      unlockedCount: unlockedIds.size,
      totalCount: monuments.length,
    });
    if (isOpen) render();
  }

  function setOpen(nextOpen) {
    isOpen = Boolean(nextOpen);
    overlay.classList.toggle('visible', isOpen);
    if (isOpen) {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      render();
    }
  }

  const onCloseClick = (e) => {
    e.stopPropagation();
    setOpen(false);
  };
  const onBackdropClick = (e) => {
    if (e.target === overlay) setOpen(false);
  };
  const onKeyDown = (e) => {
    if (isOpen && e.code === 'Escape') {
      setOpen(false);
    }
  };

  closeBtn.addEventListener('click', onCloseClick);
  overlay.addEventListener('click', onBackdropClick);
  window.addEventListener('keydown', onKeyDown);

  const unsubs = [
    eventBus.on(EVENTS.MONUMENT_ENTER, ({ id }) => unlock(id)),
    eventBus.on(EVENTS.OBJECTIVE_SAVED, ({ id }) => {
      savedIds.add(id);
      unlock(id);
      if (isOpen) render();
    }),
    eventBus.on(EVENTS.ALLY_COCO_DECOY, () => {
      cocoMet = true;
      if (isOpen) render();
    }),
    eventBus.on(EVENTS.ALLY_POPPY_CHARGE, () => {
      poppyMet = true;
      if (isOpen) render();
    }),
    eventBus.on(EVENTS.CARNET_TOGGLE, () => setOpen(!isOpen)),
  ];

  render();

  return {
    toggle() {
      setOpen(!isOpen);
    },
    getCounts() {
      return { unlockedCount: unlockedIds.size, totalCount: monuments.length };
    },
    isOpen() {
      return isOpen;
    },
    dispose() {
      for (const u of unsubs) u();
      closeBtn.removeEventListener('click', onCloseClick);
      overlay.removeEventListener('click', onBackdropClick);
      window.removeEventListener('keydown', onKeyDown);
      overlay.remove();
    },
  };
}
