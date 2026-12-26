export function createSoundEngine(muted = false) {
  let context, master, surf, hum, motor, rumble;
  const tone = (frequency, duration, level, start = 0, type = 'sine', end = frequency) => {
    if (context?.state !== 'running') return;
    const time = context.currentTime + start;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, time);
    oscillator.frequency.exponentialRampToValueAtTime(end, time + duration);
    gain.gain.setValueAtTime(.0001, time);
    gain.gain.exponentialRampToValueAtTime(level, time + Math.min(.045, duration * .2));
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
    oscillator.connect(gain).connect(master);
    oscillator.start(time);
    oscillator.stop(time + duration + .02);
  };
  async function unlock() {
    if (muted) return;
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        context = new Audio();
        master = context.createGain();
        master.gain.value = .3;
        master.connect(context.destination);
        const buffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
        const samples = buffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < samples.length; i++) {
          last = last * .91 + (Math.random() * 2 - 1) * .09;
          samples[i] = last;
        }
        const breeze = context.createBufferSource();
        breeze.loop = true;
        breeze.buffer = buffer;
        const shore = context.createBiquadFilter();
        shore.type = 'lowpass';
        shore.frequency.value = 510;
        surf = context.createGain();
        surf.gain.value = .21;
        breeze.connect(shore).connect(surf).connect(master);
        const tide = context.createOscillator();
        tide.frequency.value = .19;
        const modulation = context.createGain();
        modulation.gain.value = .08;
        tide.connect(modulation).connect(surf.gain);
        motor = context.createOscillator();
        motor.type = 'triangle';
        motor.frequency.value = 41;
        rumble = context.createBiquadFilter();
        rumble.type = 'lowpass';
        rumble.frequency.value = 110;
        hum = context.createGain();
        hum.gain.value = 0;
        motor.connect(rumble).connect(hum).connect(master);
        breeze.start();
        tide.start();
        motor.start();
      }
      if (context.state === 'suspended') await context.resume();
    } catch {
      muted = true;
    }
  }
  return {
    unlock,
    update(speed, water) {
      if (context?.state !== 'running') return;
      const now = context.currentTime;
      motor.frequency.setTargetAtTime(34 + speed * (water ? .29 : .41), now, .13);
      hum.gain.setTargetAtTime(speed ? .035 + speed * .00036 : 0, now, .12);
      rumble.frequency.setTargetAtTime(water ? 135 : 94 + speed, now, .15);
    },
    step() { tone(110, .085, .082, 0, 'triangle', 48); },
    click() { tone(560, .085, .075, 0, 'triangle', 290); },
    pickup() { tone(587, .26, .14); tone(880, .31, .1, .075); },
    chime(complete) {
      const notes = complete ? [392, 494, 587, 784, 988] : [440, 554, 659];
      notes.forEach((note, i) => {
        tone(note, .8 + i * .08, .13, i * .125);
        tone(note * 2, .43, .035, i * .125);
      });
    },
    silence() {
      if (context?.state === 'running') void context.suspend().catch(() => {});
    }
  };
}
