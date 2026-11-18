let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playFootstep(enabled: boolean, isRunning: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(isRunning ? 132 : 104, now);
  osc.frequency.exponentialRampToValueAtTime(46, now + 0.055);

  gain.gain.setValueAtTime(isRunning ? 0.045 : 0.028, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.065);
}

export function playInspectChime(enabled: boolean, isNewDiscovery: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const notes = isNewDiscovery ? [523.25, 659.25, 783.99] : [440, 554.37];
  const now = ctx.currentTime;

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + idx * 0.065;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.055, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.38);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.4);
  });
}

export function playCorrectAnswerTing(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const freqs = [987.77, 1318.51];
  freqs.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + idx * 0.07;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.07, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.36);
  });
}

export function playWrongAnswerBuzz(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.18);
  gain.gain.setValueAtTime(0.05, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.22);
}

export function playQuestCompleteDing(enabled: boolean, isGrandFinale = false): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = isGrandFinale
    ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
    : [659.25, 880, 1174.66];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + idx * 0.075;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.075, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.48);
  });
}

export function playCameraShutter(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Double mechanical shutter click
  [0, 0.055].forEach((offset, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + offset;
    osc.type = 'square';
    osc.frequency.setValueAtTime(idx === 0 ? 1400 : 950, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.03);
    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  });
}

export function playUiClick(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(640, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.035);
  gain.gain.setValueAtTime(0.03, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.045);
}

export function playBallKick(
  enabled: boolean,
  kind: 'dribble' | 'shot' | 'post' = 'shot'
): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  if (kind === 'post') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(290, now + 0.16);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
    return;
  }

  osc.type = 'sine';
  const startFreq = kind === 'shot' ? 175 : 135;
  const endFreq = kind === 'shot' ? 42 : 54;
  const peakGain = kind === 'shot' ? 0.12 : 0.045;
  const dur = kind === 'shot' ? 0.14 : 0.07;

  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
  gain.gain.setValueAtTime(peakGain, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.01);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export function playGoalWhistleAndCheer(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Double referee whistle + celebratory stadium triad
  [0, 0.14].forEach((offset, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + offset;
    const len = idx === 0 ? 0.1 : 0.24;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2650, t);
    osc.frequency.linearRampToValueAtTime(2820, t + len * 0.5);
    osc.frequency.linearRampToValueAtTime(2550, t + len);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.045, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + len);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + len + 0.02);
  });

  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + 0.28 + i * 0.065;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.06, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.58);
  });
}

export function playSurprisePop(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  [587.33, 880].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + idx * 0.075;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.85, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.07);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.06, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  });
}

export function playTreasureCollectSound(
  enabled: boolean,
  isAllComplete = false
): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = isAllComplete
    ? [659.25, 783.99, 987.77, 1318.51, 1567.98]
    : [783.99, 1046.5, 1318.51];

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + idx * 0.055;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.06, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (isAllComplete ? 0.42 : 0.26));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + (isAllComplete ? 0.45 : 0.28));
  });
}

export function playJetpackEquipSound(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Soft turbine power-up hum
  const hum = ctx.createOscillator();
  const humGain = ctx.createGain();
  hum.type = 'triangle';
  hum.frequency.setValueAtTime(140, now);
  hum.frequency.exponentialRampToValueAtTime(420, now + 0.22);
  humGain.gain.setValueAtTime(0.001, now);
  humGain.gain.linearRampToValueAtTime(0.045, now + 0.04);
  humGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
  hum.connect(humGain);
  humGain.connect(ctx.destination);
  hum.start(now);
  hum.stop(now + 0.28);

  // Subtle cyan plasma harmonic chime
  [659.25, 987.77].forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + 0.04 + idx * 0.055;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.036, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  });
}

export function playJetpackBoostSound(enabled: boolean, takingOff: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  filter.type = 'lowpass';
  osc.type = 'sawtooth';

  if (takingOff) {
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.24);
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.24);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);

    const chime = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(523.25, now + 0.03);
    chime.frequency.exponentialRampToValueAtTime(783.99, now + 0.18);
    chimeGain.gain.setValueAtTime(0.001, now + 0.03);
    chimeGain.gain.linearRampToValueAtTime(0.035, now + 0.06);
    chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    chime.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    chime.start(now + 0.03);
    chime.stop(now + 0.27);
  } else {
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.22);
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }
}

export type AmbientZone = 'outdoor' | 'indoor' | 'stadium';

interface AmbientNodes {
  masterGain: GainNode;
  breezeGain: GainNode;
  breezeFilter: BiquadFilterNode;
  breezeSource: AudioBufferSourceNode;
  rainGain: GainNode;
  rainFilter: BiquadFilterNode;
  rainSource: AudioBufferSourceNode;
  musicBusFilter: BiquadFilterNode;
  musicBusGain: GainNode;
}

let ambientNodes: AmbientNodes | null = null;
let ambientTimerId: number | null = null;
let ambientStep = 0;
let ambientState: {
  enabled: boolean;
  active: boolean;
  zone: AmbientZone;
  rainIntensity: number;
  isNight: boolean;
} = {
  enabled: true,
  active: false,
  zone: 'outdoor',
  rainIntensity: 0,
  isNight: false,
};
let visibilityBound = false;

// Warm Lo-fi campus progression: Cmaj9 -> Am9 -> Fmaj9 -> G13
const LOFI_CHORDS: number[][] = [
  [261.63, 329.63, 392.0, 493.88, 587.33],
  [220.0, 261.63, 329.63, 392.0, 493.88],
  [174.61, 220.0, 261.63, 329.63, 392.0],
  [196.0, 246.94, 293.66, 349.23, 440.0],
];

const LOFI_MELODY_POOL: number[] = [
  523.25, 587.33, 659.25, 783.99, 880.0, 659.25, 587.33, 523.25,
];

function createSeamlessBreezeBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const durationSec = 3.0;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  // Smooth brown/pink filtered noise with cosine crossfade at seam
  let lastOut = 0;
  const raw = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.035 * white) / 1.035;
    raw[i] = lastOut * 2.6;
  }

  const fadeSamples = Math.floor(sampleRate * 0.25);
  for (let i = 0; i < length; i++) {
    let sample = raw[i];
    if (i < fadeSamples) {
      const t = i / fadeSamples;
      const w = 0.5 - 0.5 * Math.cos(Math.PI * t);
      sample = raw[i] * w + raw[length - fadeSamples + i] * (1 - w);
    }
    data[i] = Math.max(-0.95, Math.min(0.95, sample));
  }
  return buffer;
}

function createSeamlessRainBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const durationSec = 2.6;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  // Soft pink-textured patter with sparse micro-droplet impulses
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  const raw = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.055;
    b1 = 0.965 * b1 + white * 0.14;
    b2 = 0.78 * b2 + white * 0.22;
    const drop = Math.random() < 0.0045 ? (Math.random() * 2 - 1) * 0.42 : 0;
    raw[i] = (b0 + b1 * 0.65 + b2 * 0.45 + drop) * 0.65;
  }

  const fadeSamples = Math.floor(sampleRate * 0.24);
  for (let i = 0; i < length; i++) {
    let sample = raw[i];
    if (i < fadeSamples) {
      const t = i / fadeSamples;
      const w = 0.5 - 0.5 * Math.cos(Math.PI * t);
      sample = raw[i] * w + raw[length - fadeSamples + i] * (1 - w);
    }
    data[i] = Math.max(-0.95, Math.min(0.95, sample));
  }
  return buffer;
}

function ensureAmbientNodes(ctx: AudioContext): AmbientNodes {
  if (ambientNodes) return ambientNodes;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
  masterGain.connect(ctx.destination);

  const breezeFilter = ctx.createBiquadFilter();
  breezeFilter.type = 'lowpass';
  breezeFilter.frequency.setValueAtTime(380, ctx.currentTime);
  breezeFilter.Q.setValueAtTime(0.7, ctx.currentTime);

  const breezeGain = ctx.createGain();
  breezeGain.gain.setValueAtTime(0.022, ctx.currentTime);

  const breezeSource = ctx.createBufferSource();
  breezeSource.buffer = createSeamlessBreezeBuffer(ctx);
  breezeSource.loop = true;
  breezeSource.connect(breezeFilter);
  breezeFilter.connect(breezeGain);
  breezeGain.connect(masterGain);
  breezeSource.start();

  const rainFilter = ctx.createBiquadFilter();
  rainFilter.type = 'lowpass';
  rainFilter.frequency.setValueAtTime(2200, ctx.currentTime);
  rainFilter.Q.setValueAtTime(0.55, ctx.currentTime);

  const rainGain = ctx.createGain();
  rainGain.gain.setValueAtTime(0.0001, ctx.currentTime);

  const rainSource = ctx.createBufferSource();
  rainSource.buffer = createSeamlessRainBuffer(ctx);
  rainSource.loop = true;
  rainSource.connect(rainFilter);
  rainFilter.connect(rainGain);
  rainGain.connect(masterGain);
  rainSource.start();

  const musicBusFilter = ctx.createBiquadFilter();
  musicBusFilter.type = 'lowpass';
  musicBusFilter.frequency.setValueAtTime(1150, ctx.currentTime);
  musicBusFilter.Q.setValueAtTime(0.6, ctx.currentTime);

  const musicBusGain = ctx.createGain();
  musicBusGain.gain.setValueAtTime(0.85, ctx.currentTime);
  musicBusFilter.connect(musicBusGain);
  musicBusGain.connect(masterGain);

  ambientNodes = {
    masterGain,
    breezeGain,
    breezeFilter,
    breezeSource,
    rainGain,
    rainFilter,
    rainSource,
    musicBusFilter,
    musicBusGain,
  };
  return ambientNodes;
}

function scheduleBirdChirp(ctx: AudioContext, dest: AudioNode, startAt: number) {
  const chirpCount = Math.random() > 0.45 ? 2 : 3;
  const baseFreq = 2350 + Math.random() * 680;

  for (let i = 0; i < chirpCount; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = startAt + i * (0.11 + Math.random() * 0.04);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, t + 0.045);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, t + 0.09);

    gain.gain.setValueAtTime(0.0005, t);
    gain.gain.linearRampToValueAtTime(0.011, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0005, t + 0.095);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.105);
  }
}

function runAmbientMusicalTick() {
  if (
    !ambientState.enabled ||
    !ambientState.active ||
    (typeof document !== 'undefined' && document.visibilityState === 'hidden')
  ) {
    return;
  }

  const ctx = audioCtx;
  if (!ctx || ctx.state !== 'running' || !ambientNodes) return;

  const now = ctx.currentTime;
  const step = ambientStep++;
  const zone = ambientState.zone;

  // Play warm Rhodes-style Lo-fi chord every 2 ticks (~4.4s)
  if (step % 2 === 0) {
    const chord = LOFI_CHORDS[Math.floor(step / 2) % LOFI_CHORDS.length];
    const noteGainPeak = zone === 'indoor' ? 0.013 : 0.017;

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const strumOffset = idx * 0.045;
      const t = now + strumOffset;
      osc.type = idx === 0 ? 'triangle' : 'sine';
      // Tiny tape-warmth detune
      osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 3.5, t);
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0004, t);
      gain.gain.linearRampToValueAtTime(
        idx === 0 ? noteGainPeak * 1.15 : noteGainPeak,
        t + 0.16
      );
      gain.gain.exponentialRampToValueAtTime(0.0006, t + 3.6);

      osc.connect(gain);
      gain.connect(ambientNodes!.musicBusFilter);
      osc.start(t);
      osc.stop(t + 3.7);
    });
  } else if (Math.random() < 0.72) {
    // Gentle electric-piano bell note on off-ticks
    const note =
      LOFI_MELODY_POOL[(step + Math.floor(Math.random() * 3)) % LOFI_MELODY_POOL.length];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = now + 0.18;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(note, t);

    gain.gain.setValueAtTime(0.0004, t);
    gain.gain.linearRampToValueAtTime(zone === 'indoor' ? 0.01 : 0.014, t + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0004, t + 1.55);

    osc.connect(gain);
    gain.connect(ambientNodes.musicBusFilter);
    osc.start(t);
    osc.stop(t + 1.6);
  }

  // Natural campus bird chirps outdoors in clear daytime weather
  if (
    zone !== 'indoor' &&
    ambientState.rainIntensity <= 0.2 &&
    !ambientState.isNight &&
    Math.random() < (zone === 'outdoor' ? 0.44 : 0.28)
  ) {
    scheduleBirdChirp(ctx, ambientNodes.masterGain, now + 0.35 + Math.random() * 0.8);
  }
}

let ambientDuckFactor = 1;
let voiceChatDuckFactor = 1;

function syncAmbientEngine() {
  const shouldPlay =
    ambientState.enabled &&
    ambientState.active &&
    (typeof document === 'undefined' || document.visibilityState !== 'hidden');

  if (!shouldPlay) {
    if (ambientTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(ambientTimerId);
      ambientTimerId = null;
    }
    if (audioCtx && ambientNodes) {
      const now = audioCtx.currentTime;
      ambientNodes.masterGain.gain.cancelScheduledValues(now);
      ambientNodes.masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
    }
    return;
  }

  const ctx = getCtx();
  if (!ctx) return;

  const nodes = ensureAmbientNodes(ctx);
  const now = ctx.currentTime;
  const zone = ambientState.zone;
  const rainIntensity = Math.max(0, Math.min(1, ambientState.rainIntensity));

  const targetBreezeFreq =
    zone === 'indoor'
      ? 175
      : zone === 'stadium'
      ? 470 + rainIntensity * 120
      : 395 + rainIntensity * 110;
  const targetBreezeGain =
    zone === 'indoor'
      ? 0.009
      : (zone === 'stadium' ? 0.026 : 0.021) + rainIntensity * 0.009;
  const targetMusicCutoff = zone === 'indoor' ? 780 : 1220;

  // Soft real-time rain patter (muffled beneath indoor roofs)
  const targetRainFreq =
    zone === 'indoor' ? 540 : 1950 + rainIntensity * 950;
  const targetRainGain =
    rainIntensity <= 0.02
      ? 0.0001
      : zone === 'indoor'
      ? 0.007 + rainIntensity * 0.01
      : 0.02 + rainIntensity * 0.032;

  nodes.breezeFilter.frequency.setTargetAtTime(targetBreezeFreq, now, 0.45);
  nodes.breezeGain.gain.setTargetAtTime(targetBreezeGain, now, 0.45);
  nodes.rainFilter.frequency.setTargetAtTime(targetRainFreq, now, 0.35);
  nodes.rainGain.gain.setTargetAtTime(targetRainGain, now, 0.35);
  nodes.musicBusFilter.frequency.setTargetAtTime(targetMusicCutoff, now, 0.45);

  nodes.masterGain.gain.cancelScheduledValues(now);
  nodes.masterGain.gain.setTargetAtTime(
    0.95 * ambientDuckFactor * voiceChatDuckFactor,
    now,
    0.35
  );

  if (ambientTimerId === null && typeof window !== 'undefined') {
    runAmbientMusicalTick();
    ambientTimerId = window.setInterval(runAmbientMusicalTick, 2200);
  }
}

export function setAmbientDucking(duckFactor: number): void {
  const clamped = Math.max(0.05, Math.min(1, duckFactor));
  if (Math.abs(clamped - ambientDuckFactor) < 0.02) return;
  ambientDuckFactor = clamped;
  if (audioCtx && ambientNodes && ambientState.enabled && ambientState.active) {
    const now = audioCtx.currentTime;
    ambientNodes.masterGain.gain.setTargetAtTime(
      0.95 * ambientDuckFactor * voiceChatDuckFactor,
      now,
      0.25
    );
  }
}

export function setAmbientVoiceDuck(ducked: boolean): void {
  const target = ducked ? 0.25 : 1;
  if (Math.abs(target - voiceChatDuckFactor) < 0.02) return;
  voiceChatDuckFactor = target;
  if (audioCtx && ambientNodes && ambientState.enabled && ambientState.active) {
    const now = audioCtx.currentTime;
    ambientNodes.masterGain.gain.setTargetAtTime(
      0.95 * ambientDuckFactor * voiceChatDuckFactor,
      now,
      0.25
    );
  }
}

export function resumeAudioOnGesture(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (ctx && ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        syncAmbientEngine();
      })
      .catch(() => {});
  } else {
    syncAmbientEngine();
  }
}

export function updateAmbientAudio(
  enabled: boolean,
  active: boolean,
  zone: AmbientZone,
  weatherAudio?: { rainIntensity?: number; isNight?: boolean }
): void {
  ambientState = {
    enabled,
    active,
    zone,
    rainIntensity: weatherAudio?.rainIntensity ?? 0,
    isNight: Boolean(weatherAudio?.isNight),
  };

  if (!visibilityBound && typeof document !== 'undefined') {
    visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      syncAmbientEngine();
    });
  }

  syncAmbientEngine();
}


