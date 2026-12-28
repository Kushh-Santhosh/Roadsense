/**
 * Web device abstractions for RoadSense.
 * Kept behind small interfaces so a future Capacitor native wrapper can add
 * background GPS and iOS BLE without rewriting any UI screen.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  return audioCtx;
}

export function playWarningChime(severity: 'moderate' | 'high' | 'critical' = 'high', gainLevel = 0.25) {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    const freq = severity === 'critical' ? 880 : severity === 'high' ? 660 : 520;
    const beeps = severity === 'critical' ? 2 : 1;

    for (let i = 0; i < beeps; i += 1) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.16);
      gain.gain.setValueAtTime(0.0001, now + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(Math.min(0.8, gainLevel), now + i * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.16 + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.16);
      osc.stop(now + i * 0.16 + 0.14);
    }
  } catch {
    // Audio unavailable
  }
}

export function speakWarning(
  text: string,
  opts: { language?: 'en' | 'kn'; chime?: boolean; severity?: 'moderate' | 'high' | 'critical'; boost?: number } = {},
) {
  if (opts.chime !== false) {
    playWarningChime(opts.severity ?? 'high', opts.boost ?? 0.25);
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const targetLang = opts.language === 'kn' ? 'kn-IN' : 'en-IN';
    const match =
      voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.toLowerCase())) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('en'));
    if (match) {
      utterance.voice = match;
      utterance.lang = match.lang;
    } else {
      utterance.lang = 'en-IN';
    }
    utterance.rate = 1.02;
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Speech synthesis unavailable
  }
}

export function triggerVibration(pattern: number[]) {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
  try {
    navigator.vibrate(pattern);
  } catch {
    // Unsupported (e.g. iOS Safari)
  }
}

export async function requestWakeLock(): Promise<WakeLockSentinel | null> {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return null;
  try {
    return await (navigator as Navigator & { wakeLock: { request: (t: 'screen') => Promise<WakeLockSentinel> } }).wakeLock.request('screen');
  } catch {
    return null;
  }
}
