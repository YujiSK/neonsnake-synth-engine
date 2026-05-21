import { SynthSettings } from "../types";

export class AudioSynthEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private delay: DelayNode | null = null;
  private delayGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  private isRunning: boolean = false;
  private timerId: number | null = null;

  // Sequencer parameters
  private currentTrackId: string = "synthwave";
  private bpm: number = 110;
  private stepDuration: number = 0.15; // default sixteenth notes duration
  private currentStep: number = 0;
  private nextNoteTime: number = 0.0;
  private scheduleAheadTime: boolean = true;

  // Custom synth controls
  private filterCutoff: number = 1000;
  private filterResonance: number = 3;
  private mainWaveform: OscillatorType = "sawtooth";
  private volumeValue: number = 0.5;
  private delayFeedbackValue: number = 0.35;

  // Frequency mapping (A Minor Pentatonic & standard scale helpers)
  private notes: { [key: string]: number } = {
    // Octave 1
    A1: 55.00, C2: 65.41, D2: 73.42, E2: 82.41, G2: 98.00,
    // Octave 2
    A2: 110.00, B2: 123.47, C3: 130.81, D3: 146.83, E3: 164.81, G3: 196.00,
    // Octave 3
    A3: 220.00, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.00,
    // Octave 4
    A4: 440.00, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880.00
  };

  constructor() {
    // Lazy loaded when player starts (to comply with browser auto-play policies)
  }

  public init() {
    if (this.ctx) return;

    // Use standard window audio context
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContextClass();

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.volumeValue, this.ctx.currentTime);

    this.filter = this.ctx.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.setValueAtTime(this.filterCutoff, this.ctx.currentTime);
    this.filter.Q.setValueAtTime(this.filterResonance, this.ctx.currentTime);

    // Reverb-like echo using feedback delay
    this.delay = this.ctx.createDelay(1.0);
    this.delay.delayTime.setValueAtTime(0.32, this.ctx.currentTime);
    this.delayGain = this.ctx.createGain();
    this.delayGain.gain.setValueAtTime(this.delayFeedbackValue, this.ctx.currentTime);

    // Routing: Signal -> Filter -> MasterGain -> Analyser -> Output
    // Also routed: Filter -> Delay -> DelayGain -> Delay (Feedback loop) -> MasterGain
    this.filter.connect(this.masterGain);
    this.filter.connect(this.delay);
    this.delay.connect(this.delayGain);
    this.delayGain.connect(this.delay); // feedback loop
    this.delayGain.connect(this.masterGain); // delay output

    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  public start(trackId: string, bpm: number) {
    this.init();
    if (this.isRunning) {
      // Just modify current state
      this.currentTrackId = trackId;
      this.bpm = bpm;
      return;
    }

    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }

    this.isRunning = true;
    this.currentTrackId = trackId;
    this.bpm = bpm;
    this.currentStep = 0;
    this.nextNoteTime = this.ctx!.currentTime;
    this.scheduler();
  }

  public stop() {
    this.isRunning = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  public togglePlay(trackId: string, bpm: number): boolean {
    if (this.isRunning && this.currentTrackId === trackId) {
      this.stop();
      return false;
    } else {
      this.start(trackId, bpm);
      return true;
    }
  }

  public setVolume(volume: number) {
    this.volumeValue = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.linearRampToValueAtTime(this.volumeValue, this.ctx.currentTime + 0.05);
    }
  }

  public setFilterCutoff(cutoff: number) {
    this.filterCutoff = cutoff;
    if (this.filter && this.ctx) {
      this.filter.frequency.exponentialRampToValueAtTime(cutoff, this.ctx.currentTime + 0.05);
    }
  }

  public setFilterResonance(res: number) {
    this.filterResonance = res;
    if (this.filter && this.ctx) {
      this.filter.Q.setValueAtTime(res, this.ctx.currentTime + 0.05);
    }
  }

  public setMainWaveform(type: OscillatorType) {
    this.mainWaveform = type;
  }

  public setDelayFeedback(feedback: number) {
    this.delayFeedbackValue = feedback;
    if (this.delayGain && this.ctx) {
      this.delayGain.gain.linearRampToValueAtTime(feedback, this.ctx.currentTime + 0.05);
    }
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public updateSettings(settings: SynthSettings) {
    this.bpm = settings.tempo;
    this.setFilterCutoff(settings.filterCutoff);
    this.setFilterResonance(settings.resonance);
    this.setMainWaveform(settings.waveform);
    this.setDelayFeedback(settings.reverb * 0.7); // scale down reverb visual value
  }

  private scheduler() {
    if (!this.isRunning || !this.ctx) return;

    const lookahead = 0.1; // schedule ahead window in seconds
    const interval = 25; // check queue interval in ms

    while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
      this.scheduleStep(this.currentStep, this.nextNoteTime);
      this.stepDuration = 60.0 / this.bpm / 4; // sixteenth notes duration
      this.nextNoteTime += this.stepDuration;
      // loop steps every 16 steps
      this.currentStep = (this.currentStep + 1) % 16;
    }

    this.timerId = window.setTimeout(() => this.scheduler(), interval);
  }

  // Sequences based on Track ID
  private scheduleStep(step: number, time: number) {
    if (!this.ctx || !this.filter) return;

    if (this.currentTrackId === "synthwave") {
      this.playSynthwaveStep(step, time);
    } else if (this.currentTrackId === "chiptune") {
      this.playChiptuneStep(step, time);
    } else if (this.currentTrackId === "ambient") {
      this.playAmbientStep(step, time);
    }
  }

  // --- TRACK 1: NEON SYNTHWAVE ---
  // Key: A Minor (Pentatonic A, C, D, E, G)
  // Bassline is continuous driving eighths (pulsing)
  // Lead plays a slow, nostalgic wave melody on steps 0, 4, 8, 12, etc.
  private playSynthwaveStep(step: number, time: number) {
    // 16 steps bassline pattern
    const bassSequence = [
      "A1", "A1", "A2", "A1",
      "C2", "C2", "C3", "C2",
      "D2", "D2", "D3", "D2",
      "G1", "G1", "G2", "E1"
    ];

    const leadSequence = [
      "E4", null, "G4", "A4",
      null, "E4", "D4", null,
      "A4", null, "C5", "B4",
      "G4", "E4", null, null
    ];

    // Play bass notes (every note is synthesized)
    const bassNote = bassSequence[step] || "A1";
    const bassFreq = this.notes[bassNote] || 110;
    this.triggerOscillator(bassFreq, "sawtooth", 0.15, 0.15, time, 0.04);

    // Play lead sequence with 30% random additions for organic feel
    let leadNote = leadSequence[step];
    if (!leadNote && step % 4 === 1 && Math.random() < 0.25) {
      leadNote = "C4";
    }

    if (leadNote) {
      const leadFreq = this.notes[leadNote] || 440;
      // Trigger a lush lead oscillator
      this.triggerOscillator(leadFreq, this.mainWaveform, 0.25, 0.35, time, 0.08);
      // Double octave effect
      this.triggerOscillator(leadFreq * 0.5, "sawtooth", 0.25, 0.2, time, 0.03);
    }

    // Hihat simulation on steps 2, 6, 10, 14 (using short filtered noise)
    if (step % 4 === 2) {
      this.triggerNoise(0.015, time, 0.015);
    }
    // Snare simulation on steps 4, 12
    if (step % 8 === 4) {
      this.triggerNoise(0.06, time, 0.03);
    }
  }

  // --- TRACK 2: CYBER CHIPTUNE ---
  // Key: C Major (Retro Arcade vibes)
  // Rapid 16th-note arpeggiator or happy chiptune theme square wave waves
  private playChiptuneStep(step: number, time: number) {
    const bassSequence = [
      "C2", "G1", "C2", "G1",
      "E2", "C2", "E2", "C2",
      "F2", "C2", "F2", "C2",
      "G2", "D2", "G2", "B2"
    ];

    // High fast arpeggios typical of 8-bit games
    const arpNotes = ["C4", "E4", "G4", "C5", "E5", "G5", "C5", "G4"];
    const arpNote = arpNotes[step % arpNotes.length];

    // Melody sequence: Happy 8-bit arcade jump notes
    const leadSequence = [
      "C4", "C4", "G4", "G4",
      "A4", "A4", "G4", null,
      "F4", "F4", "E4", "E4",
      "D4", "D4", "C4", null
    ];

    // Bassline synth (Pulse-width modulation type sound - simulated triangle/square)
    const bassNote = bassSequence[step] || "C2";
    const bassFreq = this.notes[bassNote] || 130.81;
    this.triggerOscillator(bassFreq, "triangle", 0.08, 0.12, time, 0.06);

    // Arpeggiator synth (highly distinctive square wave)
    const arpFreq = this.notes[arpNote];
    if (step % 2 === 0) {
      this.triggerOscillator(arpFreq, "square", 0.04, 0.06, time, 0.025);
    }

    // Play main happy chiptune lead
    const leadNote = leadSequence[step];
    if (leadNote) {
      const leadFreq = this.notes[leadNote];
      this.triggerOscillator(leadFreq, "square", 0.15, 0.22, time, 0.05);
    }

    // Retro snare snare: white-noise burst style
    if (step === 4 || step === 12) {
      this.triggerChiptuneNoise(0.06, time, 0.04);
    }
    // High-hat micro bleeps
    if (step % 4 === 0) {
      this.triggerOscillator(2000, "square", 0.01, 0.01, time, 0.01);
    }
  }

  // --- TRACK 3: CYBERPUNK AMBIENT ---
  // Key: E Minor (E, G, A, B, D, F#)
  // Deep droning long-release soundscape and sparse echoing high bell drops
  private playAmbientStep(step: number, time: number) {
    // Chords change every 8 steps
    const chordNotes = step < 8 ? ["E2", "G3", "B3"] : ["C2", "G3", "D4"];

    // Drone layer (play on step 0 and step 8 with long release times)
    if (step % 8 === 0) {
      chordNotes.forEach((note) => {
        const freq = this.notes[note] || 200;
        this.triggerOscillator(freq, "triangle", 1.8, 1.2, time, 0.07);
        // Add subtle harmonic detune
        this.triggerOscillator(freq + 1.2, "sine", 1.6, 1.4, time, 0.04);
      });
    }

    // High sparkling glass bells/bubbles decaying over feedback echo
    const bellSequence = [
      null, "E5", null, null,
      "F#5", null, "B5", null,
      null, "D5", null, "A5",
      null, null, "G5", null
    ];

    const bellNote = bellSequence[step];
    if (bellNote && Math.random() < 0.8) {
      const bellFreq = this.notes[bellNote];
      // Triangle/Sine dynamic blend
      this.triggerOscillator(bellFreq, "sine", 0.4, 0.8, time, 0.05);
      this.triggerOscillator(bellFreq * 1.5, "sine", 0.2, 0.4, time, 0.02); // crystal harmonic
    }
  }

  // --- CORE UTILITY OSCILLATORS ---
  private triggerOscillator(
    freq: number,
    waveform: OscillatorType,
    attack: number,
    decay: number,
    time: number,
    gainVolume: number
  ) {
    if (!this.ctx || !this.filter) return;

    const osc = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc.type = waveform;
    osc.frequency.setValueAtTime(freq, time);

    // Dynamic AD envelope
    gainNode.gain.setValueAtTime(0, time);
    gainNode.gain.linearRampToValueAtTime(gainVolume, time + attack);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, time + attack + decay);

    osc.connect(gainNode);
    gainNode.connect(this.filter);

    osc.start(time);
    // stop slightly after decay finishes to prevent memory leaks and residual noises
    osc.stop(time + attack + decay + 0.1);
  }

  // Generates sound simulated short white noise
  private triggerNoise(attack: number, time: number, gainVolume: number) {
    if (!this.ctx || !this.filter) return;

    // Create custom noise buffer contents
    const bufferSize = this.ctx.sampleRate * 0.15; // 150ms buffer
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;

    const gainNode = this.ctx.createGain();
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.setValueAtTime(4500, time);
    noiseFilter.Q.setValueAtTime(2, time);

    gainNode.gain.setValueAtTime(gainVolume, time);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, time + attack);

    noiseNode.connect(noiseFilter);
    noiseFilter.connect(gainNode);
    gainNode.connect(this.masterGain!);

    noiseNode.start(time);
    noiseNode.stop(time + attack + 0.05);
  }

  // Generates 8-bit crunchy retro noise sound effect
  private triggerChiptuneNoise(decay: number, time: number, gainVolume: number) {
    if (!this.ctx || !this.filter) return;

    // Craft a crunchy 8-bit downsampled noise
    const bufferSize = this.ctx.sampleRate * 0.2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let sample = 0;
    for (let i = 0; i < bufferSize; i++) {
      // Downsample/quantize random values for 8-bit retro crunchiness
      if (i % 12 === 0) {
        sample = Math.random() * 2 - 1;
      }
      data[i] = sample;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;

    const gainNode = this.ctx.createGain();
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = "bandpass";
    noiseFilter.frequency.setValueAtTime(1500, time);
    noiseFilter.Q.setValueAtTime(1, time);

    gainNode.gain.setValueAtTime(gainVolume, time);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, time + decay);

    noiseNode.connect(noiseFilter);
    noiseFilter.connect(gainNode);
    gainNode.connect(this.filter); // Route through filter delay to add echo effects!

    noiseNode.start(time);
    noiseNode.stop(time + decay + 0.05);
  }
}

// Singleton instantiation
export const audioSynth = new AudioSynthEngine();
