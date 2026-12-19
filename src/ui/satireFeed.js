import { EVENTS } from '../contracts.js';

/**
 * Affiche les communiqués humoristiques des 4 politiciens 100 % fictifs
 * (Maire, Adjoint à la Réglementation, Conseillère Com, Ministre)
 * lus exclusivement depuis src/data/patrimoine.json.
 */
export function createSatireFeed({ rootElement, patrimoineData, eventBus }) {
  const communiques = patrimoineData?.communiquesSatire ?? [];
  const byTrigger = new Map(communiques.map((c) => [c.declencheur, c]));
  const shownIds = new Set();

  const card = document.createElement('div');
  card.className = 'satire-card';
  card.setAttribute('aria-live', 'polite');
  rootElement.appendChild(card);

  let hideTimer = 0;

  function showByTrigger(triggerKey, durationMs = 8500) {
    const item = byTrigger.get(triggerKey);
    if (!item || shownIds.has(item.id)) return;
    shownIds.add(item.id);

    card.innerHTML = `
      <div class="satire-head">
        <span class="satire-badge">${item.badge}</span>
        <strong class="satire-role">${item.role}</strong>
      </div>
      <p class="satire-text">« ${item.texte} »</p>
    `;
    card.classList.add('visible');
    eventBus.emit(EVENTS.SATIRE_COMMUNIQUE, item);

    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      card.classList.remove('visible');
    }, durationMs);
  }

  const onCardClick = (e) => {
    e.stopPropagation();
    card.classList.remove('visible');
  };
  card.addEventListener('click', onCardClick);

  // Premier communiqué du Maire 2,5 secondes après le lancement
  const introTimer = setTimeout(() => showByTrigger('intro', 8500), 2500);

  const unsubs = [
    eventBus.on(EVENTS.PYLON_DESTROYED, () => {
      showByTrigger('pylon', 8000);
    }),
    eventBus.on(EVENTS.OBJECTIVE_SAVED, ({ savedCount }) => {
      if (savedCount === 1) showByTrigger('saved-1', 8500);
      else if (savedCount === 2) showByTrigger('saved-2', 8500);
      else if (savedCount === 3) showByTrigger('saved-3', 8500);
    }),
    eventBus.on(EVENTS.GAME_VICTORY, () => {
      showByTrigger('victory', 10000);
    }),
  ];

  return {
    dispose() {
      clearTimeout(introTimer);
      clearTimeout(hideTimer);
      for (const u of unsubs) u();
      card.removeEventListener('click', onCardClick);
      card.remove();
    },
  };
}
