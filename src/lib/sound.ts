let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

function tone(frequency: number, duration: number, type: OscillatorType, gainValue: number) {
  const context = audio();
  if (!context) return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.value = gainValue;
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);
  oscillator.stop(context.currentTime + duration);
}

export function playVerifySuccess() {
  tone(523.25, 0.12, "triangle", 0.05);
  setTimeout(() => tone(783.99, 0.18, "triangle", 0.045), 90);
}

export function playVerifyFail() {
  tone(164.81, 0.2, "sawtooth", 0.03);
}

export function playTap() {
  tone(880, 0.05, "square", 0.015);
}
