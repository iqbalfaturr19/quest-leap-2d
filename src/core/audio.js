import { AUDIO, MUSIC } from './config.js';

/* ---------------------------------------------------------------------------
 * SFX prosedural via Web Audio API. Nol file audio.
 * AudioContext baru dibuat / di-resume pada gesture pertama (unlock), jadi
 * suara sebelum tap pertama memang sengaja tidak berbunyi.
 * ------------------------------------------------------------------------- */

let ctx = null;
let master = null;
let muted = false;

function ensureContext() {
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return;

  if (!ctx) {
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : AUDIO.masterGain;
    master.connect(ctx.destination);
  }

  if (ctx.state === 'suspended') ctx.resume().then(resumeMusic).catch(() => {});
}

function tone({ type = 'square', from, to = from, duration = 0.12, volume = 0.3, delay = 0 }) {
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(from, start);
  if (to !== from) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
  }

  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(env);
  env.connect(master);
  osc.start(start);
  osc.stop(start + duration + 0.03);
}

function noise({ duration = 0.16, volume = 0.28, from = 1800, to = 220, delay = 0 }) {
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const frames = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = Math.random() * 2 - 1;

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), start + duration);

  const env = ctx.createGain();
  env.gain.setValueAtTime(volume, start);
  env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  source.connect(filter);
  filter.connect(env);
  env.connect(master);
  source.start(start);
  source.stop(start + duration + 0.02);
}

const SOUNDS = {
  jump: () => tone({ type: 'triangle', from: 320, to: 700, duration: 0.16, volume: 0.22 }),

  star: () => {
    tone({ type: 'sine', from: 1046, duration: 0.1, volume: 0.24 });
    tone({ type: 'sine', from: 1568, duration: 0.12, volume: 0.2, delay: 0.075 });
  },

  stomp: () => {
    noise({ duration: 0.16, volume: 0.3, from: 1600, to: 180 });
    tone({ type: 'square', from: 220, to: 70, duration: 0.14, volume: 0.18 });
  },

  bump: () => tone({ type: 'triangle', from: 260, to: 150, duration: 0.1, volume: 0.2 }),

  hurt: () => tone({ type: 'sawtooth', from: 520, to: 120, duration: 0.3, volume: 0.16 }),

  death: () => {
    tone({ type: 'square', from: 440, to: 150, duration: 0.28, volume: 0.2 });
    tone({ type: 'square', from: 300, to: 80, duration: 0.34, volume: 0.18, delay: 0.12 });
  },

  tick: () => tone({ type: 'square', from: 900, to: 640, duration: 0.06, volume: 0.1 }),

  checkpoint: () => {
    tone({ type: 'triangle', from: 587, duration: 0.14, volume: 0.2 });
    tone({ type: 'triangle', from: 880, duration: 0.18, volume: 0.2, delay: 0.1 });
  },

  power: () => {
    [659, 880, 1174].forEach((frequency, index) => {
      tone({ type: 'sine', from: frequency, duration: 0.16, volume: 0.22, delay: index * 0.07 });
    });
  },

  clear: () => {
    [523, 659, 784, 1046].forEach((frequency, index) => {
      tone({ type: 'triangle', from: frequency, duration: 0.2, volume: 0.2, delay: index * 0.11 });
    });
  },
};

/* --- BGM lobby ----------------------------------------------------------- */

/** Melodi pentatonik mayor, tempo lambat. Frekuensi dalam Hz. */
const MELODY = [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33];
const BASS = [130.81, 110, 146.83, 98];

let track = null;
let musicTimer = 0;
let musicStep = 0;

function musicBeat() {
  if (!track || !ctx) return;

  const note = MELODY[musicStep % MELODY.length];
  tone({ type: 'sine', from: note, duration: MUSIC.noteLength, volume: MUSIC.melodyGain });

  // Nada pendamping satu oktaf di bawah pada ketukan ganjil.
  if (musicStep % 2 === 1) {
    tone({
      type: 'triangle',
      from: note / 2,
      duration: MUSIC.noteLength * 1.4,
      volume: MUSIC.harmonyGain,
    });
  }

  if (musicStep % 4 === 0) {
    tone({
      type: 'sine',
      from: BASS[(musicStep / 4) % BASS.length],
      duration: MUSIC.bassLength,
      volume: MUSIC.bassGain,
    });
  }

  musicStep += 1;
}

function startMusicLoop() {
  if (musicTimer) return;
  musicStep = 0;
  musicBeat();
  musicTimer = window.setInterval(musicBeat, MUSIC.step * 1000);
}

function stopMusicLoop() {
  window.clearInterval(musicTimer);
  musicTimer = 0;
}

/** BGM hanya boleh berbunyi setelah AudioContext benar-benar running. */
function resumeMusic() {
  if (track && ctx && ctx.state === 'running') startMusicLoop();
}

export const audio = {
  /** Dipanggil tiap frame: kalau belum ter-unlock, tidak ada yang berbunyi. */
  play(name) {
    if (!ctx || muted) return;
    const sound = SOUNDS[name];
    if (sound) sound();
  },

  /**
   * BGM latar. `null` = hentikan. Lobby memakai 'lobby' (santai).
   * Sebelum gesture pertama AudioContext masih suspended, jadi musik menunggu
   * unlock otomatis lewat pointerdown/keydown (kebijakan autoplay browser).
   */
  music(name) {
    if (track === name) return;
    track = name;

    if (!name) {
      stopMusicLoop();
      return;
    }

    if (ctx && ctx.state === 'suspended') ctx.resume().then(resumeMusic).catch(() => {});
    resumeMusic();
  },

  /** true = senyap. */
  toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : AUDIO.masterGain;
    return muted;
  },

  get muted() {
    return muted;
  },

  attach() {
    const unlock = () => {
      ensureContext();
      resumeMusic();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock);
  },
};
