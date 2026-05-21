export interface Track {
  id: string;
  title: string;
  artist: string;
  description: string;
  genre: string;
  bpm: number;
  color: string; // Tailwind class, e.g., "from-pink-500 to-indigo-500"
  accentHex: string; // e.g. "#ec4899"
  prompt?: string; // Prompt used to "generate" this AI model song
}

export interface GameState {
  score: number;
  highScore: number;
  isPlaying: boolean;
  isPaused: boolean;
  isGameOver: boolean;
  speed: number;
  snakeLength: number;
}

export interface NeonTheme {
  id: string;
  name: string;
  primaryColor: string; // hex
  secondaryColor: string; // hex
  primaryTailwind: string; // tailwind text/border class
  glowClass: string; // CSS style filter glow
  borderGlow: string; // tailwind shadow glow class
}

export interface SynthSettings {
  tempo: number;
  filterCutoff: number;
  resonance: number;
  waveform: OscillatorType;
  reverb: number; // wet amount
}
