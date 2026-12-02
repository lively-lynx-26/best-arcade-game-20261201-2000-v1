// STAR HARVEST — every sound is synthesized with WebAudio: no audio files,
// nothing to download. The synth starts on the first player gesture, so the
// page never tries to play before the browser allows it.
const NOTE = { C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0, C5: 523.25, E5: 659.25, G5: 783.99 };

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
    return true;
  }

  function tone(frequency, seconds, type, volume, slideTo) {
    if (!context || muted) return;
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(now);
    oscillator.stop(now + seconds + 0.02);
  }

  function noise(seconds, volume, lowpass) {
    if (!context || muted) return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  // A quiet two-bar bass pulse that starts with play and stops on game over.
  const BASS = [NOTE.C4, 0, NOTE.C4, 0, NOTE.G4 / 2, 0, NOTE.A4 / 2, 0, NOTE.C4, 0, NOTE.C4, 0, NOTE.E4 / 2, 0, NOTE.G4 / 2, 0];
  function startMusic() {
    if (!context || musicTimer) return;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const note = BASS[musicStep % BASS.length];
      musicStep += 1;
      if (note) tone(note, 0.22, 'triangle', 0.10);
    }, 170);
  }
  function stopMusic() {
    if (musicTimer) window.clearInterval(musicTimer);
    musicTimer = null;
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    shoot() { tone(880, 0.07, 'square', 0.05, 320); },
    explode() { noise(0.28, 0.30, 900); tone(160, 0.25, 'sine', 0.22, 40); },
    hit() { noise(0.35, 0.35, 500); tone(110, 0.4, 'sawtooth', 0.22, 45); },
    pickup(combo) {
      const steps = [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C5 * 2, NOTE.E5 * 2];
      const note = steps[Math.min(steps.length - 1, Math.floor(combo / 4))];
      tone(note, 0.12, 'sine', 0.14);
      tone(note * 1.5, 0.10, 'sine', 0.06);
    },
    powerup() { [NOTE.C5, NOTE.E5, NOTE.G5].forEach((n, i) => window.setTimeout(() => tone(n, 0.14, 'triangle', 0.14), i * 60)); },
    waveClear() { [NOTE.C5, NOTE.G5, NOTE.C5 * 2].forEach((n, i) => window.setTimeout(() => tone(n, 0.2, 'triangle', 0.16), i * 90)); },
    gameOver() { [NOTE.E4, NOTE.C4, NOTE.A4 / 2, NOTE.C4 / 2].forEach((n, i) => window.setTimeout(() => tone(n, 0.35, 'sawtooth', 0.12), i * 160)); },
    click() { tone(660, 0.06, 'sine', 0.10); },
    startMusic,
    stopMusic,
  };
}
