// Math Tooter — Fart Sound Player
// Loads real audio files from src/farts/
// Sounds are stored as small mono MP3s.

// ── List your actual filenames here ─────────────────────────────────────────
// Vite imports assets from src/ at build time, so we import each file directly.
// Rename your files to match, or update these imports to match your filenames.

import fart1 from './farts/fart1.mp3';
import fart2 from './farts/fart2.mp3';
import fart3 from './farts/fart3.mp3';
import fart4 from './farts/fart4.mp3';
import fart5 from './farts/fart5.mp3';
import fart6 from './farts/fart6.mp3';
import fart7 from './farts/fart7.mp3';
import fart8 from './farts/fart8.mp3';
import fart9 from './farts/fart9.mp3';
import fart10 from './farts/fart10.mp3';
import fart11 from './farts/fart11.mp3';
import fart12 from './farts/emeryfartsound.mp3';

const FART_SOURCES = [
  fart1, fart2, fart3, fart4, fart5, fart6,
  fart7, fart8, fart9, fart10, fart11, fart12
];

// ── Playback ────────────────────────────────────────────────────────────────
// Uses the Web Audio API: sounds are fetched and decoded once, then play
// instantly. It also works with the offline copy the service worker keeps
// (Safari won't play <audio> elements served from that cache).

const AudioCtx = window.AudioContext || window.webkitAudioContext;
const ctx = AudioCtx ? new AudioCtx() : null;

// Let sounds play even when an iPhone/iPad's silent switch is on (Safari 16.4+),
// matching how the old <audio> playback behaved.
try {
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
} catch { /* not supported */ }

// Decoded sounds, filled in as they finish loading (null = not ready yet)
const buffers = FART_SOURCES.map(() => null);

if (ctx) {
  FART_SOURCES.forEach((src, i) => {
    fetch(src)
      .then(res => res.arrayBuffer())
      // Callback form: older Safari doesn't return a promise here
      .then(data => new Promise((resolve, reject) => ctx.decodeAudioData(data, resolve, reject)))
      .then(buf => { buffers[i] = buf; })
      .catch(e => console.warn('Could not load fart sound', src, e));
  });
}

let lastIndex = -1;

export function playFart() {
  try {
    // Fallback for browsers without Web Audio
    if (!ctx) {
      new Audio(FART_SOURCES[Math.floor(Math.random() * FART_SOURCES.length)]).play().catch(() => {});
      return;
    }

    // Browsers start audio "suspended" until a tap; this call runs inside one
    if (ctx.state !== 'running') ctx.resume();

    const ready = buffers.map((b, i) => (b ? i : -1)).filter(i => i >= 0);
    if (ready.length === 0) return;

    // Pick a random sound that isn't the same as last time
    let idx;
    do {
      idx = ready[Math.floor(Math.random() * ready.length)];
    } while (idx === lastIndex && ready.length > 1);
    lastIndex = idx;

    const source = ctx.createBufferSource();
    source.buffer = buffers[idx];
    source.connect(ctx.destination);
    source.start();
  } catch (e) {
    console.warn('Fart error:', e);
  }
}
