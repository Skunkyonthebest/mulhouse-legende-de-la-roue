import { EVENTS, PLAYER_STATES } from '../contracts.js';

/**
 * Moteur audio procédural léger (Web Audio API).
 * Débloqué proprement au 1er geste utilisateur (compatibilité PC / iOS / Android).
 */
export function createSoundEngine(eventBus) {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  const unlockHandler = () => {
    ensureContext();
  };
  window.addEventListener('pointerdown', unlockHandler, { passive: true });
  window.addEventListener('keydown', unlockHandler, { passive: true });

  function playTone({
    type = 'sine',
    freqStart = 220,
    freqEnd = 110,
    duration = 0.12,
    gainPeak = 0.12,
  }) {
    const audio = ensureContext();
    if (!audio || muted) return;

    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const unsubs = [
    eventBus.on(EVENTS.PLAYER_STEP, ({ state }) => {
      if (state === PLAYER_STATES.WALL_CLING) {
        playTone({ type: 'triangle', freqStart: 520, freqEnd: 280, duration: 0.055, gainPeak: 0.05 });
      } else {
        playTone({ type: 'sine', freqStart: 125, freqEnd: 58, duration: 0.07, gainPeak: 0.08 });
      }
    }),
    eventBus.on(EVENTS.PLAYER_JUMP, ({ chargeRatio = 0 }) => {
      playTone({
        type: 'triangle',
        freqStart: 180 + chargeRatio * 120,
        freqEnd: 460 + chargeRatio * 260,
        duration: 0.18 + chargeRatio * 0.1,
        gainPeak: 0.12,
      });
    }),
    eventBus.on(EVENTS.PLAYER_WALL_ATTACH, () => {
      playTone({ type: 'sine', freqStart: 320, freqEnd: 680, duration: 0.08, gainPeak: 0.08 });
    }),
    eventBus.on(EVENTS.PLAYER_MANTLE, () => {
      playTone({ type: 'triangle', freqStart: 280, freqEnd: 520, duration: 0.1, gainPeak: 0.08 });
    }),
    eventBus.on(EVENTS.PLAYER_SLAM_START, () => {
      playTone({ type: 'sawtooth', freqStart: 420, freqEnd: 110, duration: 0.22, gainPeak: 0.07 });
    }),
    eventBus.on(EVENTS.PLAYER_SLAM_IMPACT, () => {
      playTone({ type: 'sine', freqStart: 130, freqEnd: 32, duration: 0.34, gainPeak: 0.24 });
      playTone({ type: 'square', freqStart: 85, freqEnd: 36, duration: 0.18, gainPeak: 0.09 });
    }),
    eventBus.on(EVENTS.EDGAR_STRIKE, () => {
      playTone({ type: 'sawtooth', freqStart: 620, freqEnd: 360, duration: 0.11, gainPeak: 0.06 });
    }),
    eventBus.on(EVENTS.BUBBLE_POPPED, () => {
      playTone({ type: 'sine', freqStart: 420, freqEnd: 920, duration: 0.09, gainPeak: 0.12 });
    }),
    eventBus.on(EVENTS.PYLON_DESTROYED, () => {
      playTone({ type: 'sawtooth', freqStart: 220, freqEnd: 55, duration: 0.28, gainPeak: 0.14 });
      playTone({ type: 'triangle', freqStart: 540, freqEnd: 180, duration: 0.2, gainPeak: 0.09 });
    }),
    eventBus.on(EVENTS.SAUCER_SHAKEN, () => {
      playTone({ type: 'sine', freqStart: 320, freqEnd: 780, duration: 0.22, gainPeak: 0.1 });
    }),
    eventBus.on(EVENTS.OBJECTIVE_SAVED, () => {
      playTone({ type: 'triangle', freqStart: 392, freqEnd: 523, duration: 0.16, gainPeak: 0.13 });
      setTimeout(() => {
        playTone({ type: 'triangle', freqStart: 523, freqEnd: 659, duration: 0.18, gainPeak: 0.13 });
      }, 110);
      setTimeout(() => {
        playTone({ type: 'triangle', freqStart: 659, freqEnd: 784, duration: 0.28, gainPeak: 0.14 });
      }, 220);
    }),
    eventBus.on(EVENTS.ALLY_COCO_DECOY, () => {
      playTone({ type: 'sine', freqStart: 540, freqEnd: 920, duration: 0.14, gainPeak: 0.1 });
      setTimeout(() => {
        playTone({ type: 'sine', freqStart: 740, freqEnd: 1080, duration: 0.14, gainPeak: 0.09 });
      }, 90);
    }),
    eventBus.on(EVENTS.ALLY_POPPY_CHARGE, () => {
      playTone({ type: 'sawtooth', freqStart: 190, freqEnd: 48, duration: 0.3, gainPeak: 0.2 });
      playTone({ type: 'triangle', freqStart: 420, freqEnd: 120, duration: 0.22, gainPeak: 0.12 });
    }),
    eventBus.on(EVENTS.CARNET_UNLOCK, () => {
      playTone({ type: 'sine', freqStart: 523, freqEnd: 784, duration: 0.16, gainPeak: 0.09 });
    }),
    eventBus.on(EVENTS.SATIRE_COMMUNIQUE, () => {
      playTone({ type: 'sine', freqStart: 880, freqEnd: 660, duration: 0.08, gainPeak: 0.05 });
    }),
    eventBus.on(EVENTS.GAME_VICTORY, () => {
      const notes = [523, 659, 784, 1046];
      notes.forEach((freq, idx) => {
        setTimeout(() => {
          playTone({ type: 'triangle', freqStart: freq, freqEnd: freq * 1.02, duration: 0.28, gainPeak: 0.15 });
        }, idx * 140);
      });
    }),
    eventBus.on(EVENTS.AUDIO_TOGGLE_MUTE, () => {
      muted = !muted;
    }),
  ];

  return {
    isMuted() {
      return muted;
    },
    setMuted(val) {
      muted = Boolean(val);
    },
    dispose() {
      for (const u of unsubs) u();
      window.removeEventListener('pointerdown', unlockHandler);
      window.removeEventListener('keydown', unlockHandler);
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
