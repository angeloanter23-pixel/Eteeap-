let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainValue = 0.06, delay = 0) {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTilePickSound(muted: boolean) {
  if (muted) return;
  playTone(520, 0.08, 'triangle', 0.045);
}

export function playTileReturnSound(muted: boolean) {
  if (muted) return;
  playTone(390, 0.07, 'triangle', 0.035);
}

export function playSuccessSound(muted: boolean) {
  if (muted) return;
  playTone(523.25, 0.14, 'sine', 0.06, 0);
  playTone(659.25, 0.16, 'sine', 0.06, 0.07);
  playTone(783.99, 0.24, 'sine', 0.065, 0.14);
}

export function playErrorSound(muted: boolean) {
  if (muted) return;
  playTone(260, 0.14, 'triangle', 0.05, 0);
  playTone(215, 0.18, 'triangle', 0.05, 0.09);
}

export function playWoodPickupSound(muted: boolean) {
  if (muted) return;
  playTone(340, 0.055, 'triangle', 0.04, 0);
  playTone(620, 0.035, 'sine', 0.02, 0.006);
}

export function playWoodPlaceSound(muted: boolean) {
  if (muted) return;
  playTone(195, 0.06, 'triangle', 0.065, 0);
  playTone(140, 0.05, 'sine', 0.045, 0.012);
}

export function playBingoSound(muted: boolean) {
  if (muted) return;
  playTone(523.25, 0.14, 'sine', 0.06, 0);
  playTone(659.25, 0.14, 'sine', 0.06, 0.08);
  playTone(783.99, 0.16, 'sine', 0.065, 0.16);
  playTone(1046.5, 0.3, 'sine', 0.075, 0.24);
}
