class CosmicSynth {
  constructor() {
    this.ctx = null;
    this.droneOsc1 = null;
    this.droneOsc2 = null;
    this.droneGain = null;
    this.filter = null;
    this.isMuted = true;
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;

    // Create audio context
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContextClass();

    // Main volume gain
    this.mainGain = this.ctx.createGain();
    this.mainGain.gain.setValueAtTime(0, this.ctx.currentTime);
    this.mainGain.connect(this.ctx.destination);

    // Low pass filter to create a warm, dark space atmosphere
    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.setValueAtTime(250, this.ctx.currentTime);
    this.filter.Q.setValueAtTime(3, this.ctx.currentTime);
    this.filter.connect(this.mainGain);

    // LFO to modulate filter frequency (breathing nebula effect)
    this.lfo = this.ctx.createOscillator();
    this.lfo.type = 'sine';
    this.lfo.frequency.setValueAtTime(0.08, this.ctx.currentTime); // very slow modulation (12 seconds)
    
    this.lfoGain = this.ctx.createGain();
    this.lfoGain.gain.setValueAtTime(100, this.ctx.currentTime); // modulate filter by +/- 100Hz

    this.lfo.connect(this.lfoGain);
    this.lfoGain.connect(this.filter.frequency);
    this.lfo.start();

    // Ambient Pad Oscillator 1 (Deep Base - A1 / 55Hz)
    this.droneOsc1 = this.ctx.createOscillator();
    this.droneOsc1.type = 'sawtooth';
    this.droneOsc1.frequency.setValueAtTime(55, this.ctx.currentTime);
    
    // Ambient Pad Oscillator 2 (Fifth - E2 / 82.4Hz)
    this.droneOsc2 = this.ctx.createOscillator();
    this.droneOsc2.type = 'triangle';
    this.droneOsc2.frequency.setValueAtTime(82.4, this.ctx.currentTime);

    // Drone Gain
    this.droneGain1 = this.ctx.createGain();
    this.droneGain1.gain.setValueAtTime(0.12, this.ctx.currentTime);
    this.droneOsc1.connect(this.droneGain1);
    this.droneGain1.connect(this.filter);

    this.droneGain2 = this.ctx.createGain();
    this.droneGain2.gain.setValueAtTime(0.15, this.ctx.currentTime);
    this.droneOsc2.connect(this.droneGain2);
    this.droneGain2.connect(this.filter);

    this.droneOsc1.start();
    this.droneOsc2.start();

    // Sub-oscillator for warm sub (110Hz - A2)
    this.droneOsc3 = this.ctx.createOscillator();
    this.droneOsc3.type = 'sine';
    this.droneOsc3.frequency.setValueAtTime(110, this.ctx.currentTime);
    this.droneGain3 = this.ctx.createGain();
    this.droneGain3.gain.setValueAtTime(0.1, this.ctx.currentTime);
    this.droneOsc3.connect(this.droneGain3);
    this.droneGain3.connect(this.filter);
    this.droneOsc3.start();

    this.isInitialized = true;
  }

  toggleMute() {
    if (!this.isInitialized) {
      this.init();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (this.isMuted) {
      // Unmute: Fade main gain to comfortable level
      this.mainGain.gain.linearRampToValueAtTime(0.4, this.ctx.currentTime + 2.0);
      this.isMuted = false;
    } else {
      // Mute: Fade main gain to 0
      this.mainGain.gain.linearRampToValueAtTime(0, this.ctx.currentTime + 1.0);
      this.isMuted = true;
    }
    return this.isMuted;
  }

  playHoverChime() {
    if (this.isMuted || !this.isInitialized) return;

    // Chime synth - combine high frequency sine waves
    const frequencies = [880, 1100, 1320, 1760, 2200];
    // Pick 2 random frequencies from the pentatonic scale
    const freq1 = frequencies[Math.floor(Math.random() * frequencies.length)];
    const freq2 = frequencies[Math.floor(Math.random() * frequencies.length)];

    this.triggerChime(freq1, 0.4);
    setTimeout(() => {
      this.triggerChime(freq2, 0.3);
    }, 80);
  }

  triggerChime(freq, volume) {
    if (this.isMuted || !this.isInitialized) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    const panNode = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

    // Add a bit of frequency modulation for vibrato
    const vib = this.ctx.createOscillator();
    const vibGain = this.ctx.createGain();
    vib.frequency.setValueAtTime(8, this.ctx.currentTime);
    vibGain.gain.setValueAtTime(15, this.ctx.currentTime);
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);
    vib.start();

    gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(volume * 0.15, this.ctx.currentTime + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 1.5);

    let destination = this.mainGain;
    if (panNode) {
      panNode.pan.setValueAtTime(Math.random() * 1.6 - 0.8, this.ctx.currentTime);
      osc.connect(gainNode);
      gainNode.connect(panNode);
      panNode.connect(destination);
    } else {
      osc.connect(gainNode);
      gainNode.connect(destination);
    }

    osc.start();
    vib.stop(this.ctx.currentTime + 1.6);
    osc.stop(this.ctx.currentTime + 1.6);
  }

  playFlipSound() {
    if (this.isMuted || !this.isInitialized) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(100, this.ctx.currentTime);
    // Exponential frequency sweep up for magical lifting feel
    osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.6);

    gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.2, this.ctx.currentTime + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.8);

    // Lowpass filter for the flip sound to keep it warm
    const tempFilter = this.ctx.createBiquadFilter();
    tempFilter.type = 'lowpass';
    tempFilter.frequency.setValueAtTime(1200, this.ctx.currentTime);

    osc.connect(tempFilter);
    tempFilter.connect(gainNode);
    gainNode.connect(this.mainGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.9);
  }

  playShuffleSound() {
    if (this.isMuted || !this.isInitialized) return;

    // Simulate cards rustling: a sequence of soft quick filtered noise pulses
    let time = this.ctx.currentTime;
    for (let i = 0; i < 8; i++) {
      this.triggerRustle(time + i * 0.15);
    }
  }

  triggerRustle(time) {
    if (this.isMuted || !this.isInitialized) return;

    // Create soft white noise buffer
    const bufferSize = this.ctx.sampleRate * 0.1; // 0.1 seconds
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(600 + Math.random() * 400, time);
    noiseFilter.Q.setValueAtTime(2, time);

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(0, time);
    gainNode.gain.linearRampToValueAtTime(0.06, time + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, time + 0.08);

    noise.connect(noiseFilter);
    noiseFilter.connect(gainNode);
    gainNode.connect(this.mainGain);

    noise.start(time);
    noise.stop(time + 0.1);
  }
}

export const synth = new CosmicSynth();
