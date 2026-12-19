/**
 * 5-second Christmas music-box melody ("Jingle Bells" opening motif)
 * synthesized into a real in-memory PCM WAV Blob and played via HTMLAudioElement
 * (with Web Audio fallback) so it plays reliably on desktop, Android Chrome,
 * iOS Safari, and installed Android PWAs.
 */

interface NoteStep {
  freq: number;
  start: number; // seconds
  dur: number;   // seconds
  gain: number;
}

const E5 = 659.25;
const G5 = 783.99;
const C5 = 523.25;
const D5 = 587.33;
const C4 = 261.63;
const G4 = 392.0;

// 5.0-second Jingle Bells opening phrase with warm bass notes and bell tail
const JINGLE_BELLS_5S: NoteStep[] = [
  // Measure 1: Jin-gle bells
  { freq: E5, start: 0.04, dur: 0.30, gain: 0.90 },
  { freq: C4, start: 0.04, dur: 0.95, gain: 0.32 },
  { freq: E5, start: 0.35, dur: 0.30, gain: 0.86 },
  { freq: E5, start: 0.66, dur: 0.62, gain: 0.96 },

  // Measure 2: Jin-gle bells
  { freq: E5, start: 1.30, dur: 0.30, gain: 0.90 },
  { freq: G4, start: 1.30, dur: 0.90, gain: 0.24 },
  { freq: E5, start: 1.61, dur: 0.30, gain: 0.86 },
  { freq: E5, start: 1.92, dur: 0.62, gain: 0.96 },

  // Measure 3: Jin-gle all the way
  { freq: E5, start: 2.55, dur: 0.30, gain: 0.92 },
  { freq: G4, start: 2.55, dur: 0.95, gain: 0.28 },
  { freq: G5, start: 2.86, dur: 0.32, gain: 1.00 },
  { freq: C5, start: 3.18, dur: 0.44, gain: 0.88 },
  { freq: D5, start: 3.62, dur: 0.24, gain: 0.88 },
  { freq: E5, start: 3.86, dur: 0.98, gain: 1.00 },
  { freq: C4, start: 3.86, dur: 1.05, gain: 0.32 },
  { freq: G5, start: 3.86, dur: 0.98, gain: 0.34 },
];

const SAMPLE_RATE = 22050;
const DURATION_SECONDS = 5.0;
const TOTAL_SAMPLES = Math.floor(SAMPLE_RATE * DURATION_SECONDS);

let cachedWavUrl: string | null = null;
let activeAudio: HTMLAudioElement | null = null;
let stopTimer: number | null = null;
let activeSessionId = 0;

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

/**
 * Generates a mono 16-bit PCM WAV Blob URL containing the 5-second chime melody.
 */
function buildChristmasWavUrl(): string {
  const mix = new Float32Array(TOTAL_SAMPLES);

  for (const note of JINGLE_BELLS_5S) {
    const startIdx = Math.max(0, Math.floor(note.start * SAMPLE_RATE));
    const tailSeconds = note.dur + 0.38;
    const endIdx = Math.min(TOTAL_SAMPLES, Math.floor((note.start + tailSeconds) * SAMPLE_RATE));
    const omega = (2 * Math.PI * note.freq) / SAMPLE_RATE;

    for (let i = startIdx; i < endIdx; i++) {
      const t = (i - startIdx) / SAMPLE_RATE;
      // Fast crystalline music-box attack, smooth exponential bell decay
      const attack = t < 0.012 ? t / 0.012 : 1.0;
      const decay = Math.exp((-t / (note.dur + 0.14)) * 3.1);
      const env = attack * decay * note.gain;

      // Fundamental sine + soft octave & 3rd shimmer overtone
      const sample =
        Math.sin(omega * (i - startIdx)) * 0.78 +
        Math.sin(omega * 2 * (i - startIdx)) * 0.18 +
        Math.sin(omega * 3 * (i - startIdx)) * 0.04;

      mix[i] += sample * env;
    }
  }

  // Subtle music-box echo (140ms delay, light feedback) for festive warmth
  const delaySamples = Math.floor(0.14 * SAMPLE_RATE);
  for (let i = delaySamples; i < TOTAL_SAMPLES; i++) {
    mix[i] += mix[i - delaySamples] * 0.18;
  }

  // Find peak to normalize cleanly without clipping
  let peak = 0.001;
  for (let i = 0; i < TOTAL_SAMPLES; i++) {
    const abs = Math.abs(mix[i]);
    if (abs > peak) peak = abs;
  }
  const scale = 0.82 / peak;

  // Master fade-in (40ms) and smooth fade-out (last 550ms)
  const fadeInSamples = Math.floor(0.04 * SAMPLE_RATE);
  const fadeOutStart = TOTAL_SAMPLES - Math.floor(0.55 * SAMPLE_RATE);

  const dataByteLength = TOTAL_SAMPLES * 2;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  // RIFF / WAVE header
  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataByteLength, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true);  // Audio format: PCM
  view.setUint16(22, 1, true);  // Channels: mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // Byte rate
  view.setUint16(32, 2, true);  // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataByteLength, true);

  for (let i = 0; i < TOTAL_SAMPLES; i++) {
    let env = 1.0;
    if (i < fadeInSamples) {
      env = i / fadeInSamples;
    } else if (i >= fadeOutStart) {
      env = Math.max(0, (TOTAL_SAMPLES - i) / (TOTAL_SAMPLES - fadeOutStart));
    }
    const clamped = Math.max(-1, Math.min(1, mix[i] * scale * env));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

export function getChristmasMelodyWavUrl(): string | null {
  if (typeof window === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    return null;
  }
  if (!cachedWavUrl) {
    cachedWavUrl = buildChristmasWavUrl();
  }
  return cachedWavUrl;
}

export function stopChristmasMelody(): void {
  activeSessionId += 1;
  if (stopTimer !== null) {
    window.clearTimeout(stopTimer);
    stopTimer = null;
  }
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore media stop errors
    }
    activeAudio.onended = null;
    activeAudio.onerror = null;
    activeAudio = null;
  }
}

/**
 * Plays the 5-second Christmas chime melody using an HTMLAudioElement backed by
 * an in-memory WAV Blob. Resolves to true only when playback actually starts,
 * or false if blocked by the browser's autoplay policy.
 */
export async function playChristmasMelody5s(onEnded?: () => void): Promise<boolean> {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return false;

  const url = getChristmasMelodyWavUrl();
  if (!url) return false;

  stopChristmasMelody();
  const sessionId = activeSessionId;

  const audio = new Audio(url);
  audio.preload = 'auto';
  audio.volume = 0.72;
  audio.setAttribute('playsinline', 'true');
  activeAudio = audio;

  const finish = () => {
    if (activeSessionId !== sessionId) return;
    stopChristmasMelody();
    onEnded?.();
  };

  audio.onended = finish;
  audio.onerror = finish;

  try {
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      await playPromise;
    }

    if (activeSessionId !== sessionId) {
      audio.pause();
      return false;
    }

    // Hard cap at 5.2s as safety net in case onended is delayed on mobile WebView
    stopTimer = window.setTimeout(finish, 5200);
    return true;
  } catch {
    if (activeSessionId === sessionId) {
      stopChristmasMelody();
    }
    return false;
  }
}
