// Spoken English for the listening lessons. While speech plays, the background music is
// turned down (ducked) so the word is easy to hear, then fades back up.
import { duckMusic } from './music';

/** Time to wait after speech stops before the music comes back, so a few words in a row don't make it pump. */
const RELEASE_MS = 400;
/** Safety net: never keep the music down longer than this, even if the browser never reports the end. */
const MAX_DUCK_MS = 15000;

let pollTimer: ReturnType<typeof setInterval> | null = null;

function watchUntilQuiet() {
  if (pollTimer) clearInterval(pollTimer);
  const startedAt = Date.now();
  let quietSince: number | null = null;
  pollTimer = setInterval(() => {
    const synth = window.speechSynthesis;
    const busy = synth.speaking || synth.pending;
    const now = Date.now();
    // Some browsers take a moment to start speaking, so ignore the first half second.
    if (busy || now - startedAt < 500) quietSince = null;
    else quietSince ??= now;
    if ((quietSince !== null && now - quietSince >= RELEASE_MS) || now - startedAt > MAX_DUCK_MS) {
      if (pollTimer) clearInterval(pollTimer);
      pollTimer = null;
      duckMusic(false);
    }
  }, 100);
}

/** Say one or more phrases in American English, stopping anything already being said. */
export function speak(texts: string | string[]): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  duckMusic(true);
  for (const text of Array.isArray(texts) ? texts : [texts]) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  }
  watchUntilQuiet();
}

/** Stop speaking (when leaving a lesson) and bring the music back. */
export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
  duckMusic(false);
}
