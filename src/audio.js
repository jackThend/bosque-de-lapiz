/**
 * AudioEngine - Procedural Web Audio synthesizer for The Colored Pencil Forest.
 * Generates ambient wind, dreamy generative pentatonic chords, crystalline motes chimes,
 * and lush harmonic blooms for tree restoration without requiring external MP3 files.
 */

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.windGain = null;
    this.musicGain = null;

    this.isMuted = false;
    this.windEnabled = true;
    this.initialized = false;

    // Generative chord sequence in pentatonic minor / lydian mode
    this.pentatonicNotes = [
      130.81, // C3
      146.83, // D3
      164.81, // E3
      196.00, // G3
      220.00, // A3
      261.63, // C4
      293.66, // D4
      329.63, // E4
      392.00, // G4
      440.00, // A4
      523.25, // C5
      659.25, // E5
    ];

    this.droneInterval = null;
  }

  init() {
    if (this.initialized) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    this.ctx = new AudioContextClass();

    // Master volume
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    // Wind channel
    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0.18, this.ctx.currentTime);
    this.windGain.connect(this.masterGain);
    this.startWindSynth();

    // Music channel
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
    this.musicGain.connect(this.masterGain);
    this.startAmbientPads();

    this.initialized = true;
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Generates continuous wind sound using white noise and a modulated bandpass filter
   */
  startWindSynth() {
    if (!this.ctx) return;

    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Brown/Pink noise filter
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 3.5;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    // Resonant bandpass filter to emulate whistling breeze through pencil branches
    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(320, this.ctx.currentTime);
    bandpass.Q.setValueAtTime(3.0, this.ctx.currentTime);

    // LFO for gentle wind swell
    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.15, this.ctx.currentTime);
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(180, this.ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(bandpass.frequency);

    whiteNoise.connect(bandpass);
    bandpass.connect(this.windGain);

    whiteNoise.start();
    lfo.start();
  }

  /**
   * Generates slow, breathing ambient chords that evolve in the background
   */
  startAmbientPads() {
    if (!this.ctx) return;

    const playChord = () => {
      if (this.isMuted || !this.ctx) return;

      const now = this.ctx.currentTime;
      // Pick 3 harmonic notes from pentatonic scale
      const baseIdx = Math.floor(Math.random() * 4);
      const chord = [
        this.pentatonicNotes[baseIdx],
        this.pentatonicNotes[baseIdx + 3],
        this.pentatonicNotes[baseIdx + 5],
      ];

      chord.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        // Warm sine/triangle mix
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 1.5, now);

        // Lowpass filter for dreamy warmth
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(600 + Math.random() * 300, now);

        // Envelope: slow attack, long sustain, gentle release
        const duration = 8 + Math.random() * 4;
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.09 / chord.length, now + 3.0);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGain);

        osc.start(now);
        osc.stop(now + duration + 0.5);
      });
    };

    playChord();
    this.droneInterval = setInterval(playChord, 7000);
  }

  /**
   * Sound effect: Picking up a sparkling light Mote (crystalline bell chime)
   */
  playMoteChime() {
    if (!this.ctx || this.isMuted) return;

    const now = this.ctx.currentTime;
    // Fast high crystalline arpeggio
    const arpeggio = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    
    arpeggio.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);

      gain.gain.setValueAtTime(0.12, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.8);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.9);
    });

    // Sub shimmer tone
    const shimmer = this.ctx.createOscillator();
    const shimmerGain = this.ctx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(261.63, now);
    shimmerGain.gain.setValueAtTime(0.08, now);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    shimmer.connect(shimmerGain);
    shimmerGain.connect(this.masterGain);
    shimmer.start(now);
    shimmer.stop(now + 1.3);
  }

  /**
   * Sound effect: Restoring a dormant tree into living colored pencil strokes
   */
  playRestorationBloom() {
    if (!this.ctx || this.isMuted) return;

    const now = this.ctx.currentTime;
    
    // Grand harmonic swell (C major 9th / Lydian)
    const bloomChord = [130.81, 196.00, 261.63, 329.63, 392.00, 523.25, 659.25];

    bloomChord.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = idx < 2 ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, now);
      filter.frequency.exponentialRampToValueAtTime(2800, now + 1.2);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.12 / bloomChord.length, now + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now + idx * 0.04);
      osc.stop(now + 3.5);
    });

    // Pencil drawing sparkle noise
    this.playPencilScratch(0.8);
  }

  /**
   * Sound effect: Pencil drawing / graphite friction
   */
  playPencilScratch(duration = 0.3) {
    if (!this.ctx || this.isMuted) return;

    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * duration;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * Math.sin(i * 0.05);
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.Q.setValueAtTime(4.0, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noise.start(now);
    noise.stop(now + duration);
  }

  /**
   * Sound effect: Ethereal celestial swell when the giant comet passes overhead
   */
  playCometPass() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const freqs = [110.0, 220.0, 440.0, 880.0, 1320.0];
    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.95, now + 5.5);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300 + idx * 400, now);
      filter.frequency.exponentialRampToValueAtTime(900 + idx * 200, now + 3.0);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045 / freqs.length, now + 2.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 6.2);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 6.5);
    });
  }

  /**
   * Sound effect: Dreamy pentatonic chime when the star shower begins
   */
  playCosmicWhisper() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 783.99, 1046.50, 1318.51, 1567.98];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.035, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 1.4);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 1.5);
    });
  }

  /**
   * Sound effect: Subtle crystalline ping when a star makes its first bounce on the ground
   */
  playStarPing() {
    if (!this.ctx || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    const pings = [880.0, 1046.50, 1174.66, 1318.51, 1567.98];
    const freq = pings[Math.floor(Math.random() * pings.length)];

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    
    gain.gain.setValueAtTime(0.022, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.38);
  }

  toggleAudio() {
    this.isMuted = !this.isMuted;
    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.7, this.ctx.currentTime);
    }
    return !this.isMuted;
  }

  toggleWind() {
    this.windEnabled = !this.windEnabled;
    if (this.windGain) {
      this.windGain.gain.setValueAtTime(this.windEnabled ? 0.18 : 0, this.ctx.currentTime);
    }
    return this.windEnabled;
  }
}
