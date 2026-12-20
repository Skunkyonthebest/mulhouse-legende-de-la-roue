import { EVENTS, PLAYER_STATES } from '../contracts.js';

/**
 * Moteur audio procédural léger (Web Audio API).
 * Débloqué proprement au 1er geste utilisateur (PC / iOS / Android).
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
        playTone({ type: 'triangle', freqStart: 560, freqEnd: 320, duration: 0.05, gainPeak: 0.045 });
      } else {
        playTone({ type: 'sine', freqStart: 170, freqEnd: 85, duration: 0.055, gainPeak: 0.055 });
      }
    }),
    eventBus.on(EVENTS.PLAYER_JUMP, ({ chargeRatio = 0 }) => {
      playTone({
        type: 'triangle',
        freqStart: 220 + chargeRatio * 140,
        freqEnd: 520 + chargeRatio * 280,
        duration: 0.16 + chargeRatio * 0.1,
        gainPeak: 0.11,
      });
    }),
    eventBus.on(EVENTS.PLAYER_WALL_ATTACH, () => {
      playTone({ type: 'sine', freqStart: 360, freqEnd: 740, duration: 0.075, gainPeak: 0.075 });
    }),
    eventBus.on(EVENTS.PLAYER_MANTLE, () => {
      playTone({ type: 'triangle', freqStart: 300, freqEnd: 540, duration: 0.09, gainPeak: 0.075 });
    }),
    eventBus.on(EVENTS.CAT_SWITCH, () => {
      playTone({ type: 'sine', freqStart: 440, freqEnd: 880, duration: 0.09, gainPeak: 0.09 });
      setTimeout(() => {
        playTone({ type: 'triangle', freqStart: 660, freqEnd: 980, duration: 0.08, gainPeak: 0.07 });
      }, 45);
    }),
    eventBus.on(EVENTS.SKUNK_SLAM_START, () => {
      playTone({ type: 'sawtooth', freqStart: 420, freqEnd: 110, duration: 0.22, gainPeak: 0.07 });
    }),
    eventBus.on(EVENTS.SKUNK_SLAM_IMPACT, () => {
      playTone({ type: 'sine', freqStart: 135, freqEnd: 34, duration: 0.34, gainPeak: 0.22 });
      playTone({ type: 'square', freqStart: 90, freqEnd: 38, duration: 0.18, gainPeak: 0.08 });
    }),
    eventBus.on(EVENTS.SKUNK_VISION_PULSE, () => {
      playTone({ type: 'sine', freqStart: 480, freqEnd: 960, duration: 0.24, gainPeak: 0.1 });
      setTimeout(() => {
        playTone({ type: 'sine', freqStart: 720, freqEnd: 1180, duration: 0.2, gainPeak: 0.07 });
      }, 90);
    }),
    eventBus.on(EVENTS.COCO_DASH, () => {
      playTone({ type: 'triangle', freqStart: 620, freqEnd: 1240, duration: 0.15, gainPeak: 0.11 });
    }),
    eventBus.on(EVENTS.POPPY_CHARGE_START, () => {
      playTone({ type: 'sine', freqStart: 160, freqEnd: 260, duration: 0.14, gainPeak: 0.06 });
    }),
    eventBus.on(EVENTS.POPPY_FUR_WAVE, () => {
      playTone({ type: 'sawtooth', freqStart: 240, freqEnd: 65, duration: 0.32, gainPeak: 0.17 });
      playTone({ type: 'triangle', freqStart: 560, freqEnd: 180, duration: 0.22, gainPeak: 0.11 });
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
          playTone({
            type: 'triangle',
            freqStart: freq,
            freqEnd: freq * 1.02,
            duration: 0.28,
            gainPeak: 0.15,
          });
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
