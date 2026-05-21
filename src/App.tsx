import { useState, useEffect } from "react";
import { Sparkles, HelpCircle, Gamepad2, VolumeX, Volume2, ShieldCheck, Github } from "lucide-react";
import { Track, NeonTheme, SynthSettings } from "./types";
import { audioSynth } from "./utils/audioSynth";
import { TrackLibrary } from "./components/TrackLibrary";
import { MusicPlayer } from "./components/MusicPlayer";
import { SynthEqualizer } from "./components/SynthEqualizer";
import { SnakeGame } from "./components/SnakeGame";

// Custom premium neon themes
const NEON_THEMES: NeonTheme[] = [
  {
    id: "coral-purple",
    name: "Calm Twilight (Coral)",
    primaryColor: "#ec4899", // pink-500
    secondaryColor: "#8b5cf6", // violet-500
    primaryTailwind: "text-pink-550 border-pink-500",
    glowClass: "#f472b6",
    borderGlow: "shadow-[0_0_20px_-3px_rgba(236,72,153,0.3)]",
  },
  {
    id: "acid-lime",
    name: "Acid Grid (Grape)",
    primaryColor: "#84cc16", // lime-500
    secondaryColor: "#06b6d4", // cyan-500
    primaryTailwind: "text-lime-500 border-lime-500",
    glowClass: "#a3e635",
    borderGlow: "shadow-[0_0_20px_-3px_rgba(132,204,22,0.3)]",
  },
  {
    id: "synth-blue",
    name: "Chroma Ocean (Sky)",
    primaryColor: "#06b6d4", // cyan-500
    secondaryColor: "#3b82f6", // blue-500
    primaryTailwind: "text-cyan-500 border-cyan-500",
    glowClass: "#22d3ee",
    borderGlow: "shadow-[0_0_20px_-3px_rgba(6,182,212,0.3)]",
  },
  {
    id: "cyber-pink",
    name: "Fuchsia Fire (Hot Pink)",
    primaryColor: "#d946ef", // fuchsia-500
    secondaryColor: "#ef4444", // red-500
    primaryTailwind: "text-fuchsia-500 border-fuchsia-500",
    glowClass: "#f0abfc",
    borderGlow: "shadow-[0_0_20px_-3px_rgba(217,70,239,0.3)]",
  },
];

// Initial preloaded tracks simulating chiptune AI songs
const INITIAL_TRACKS: Track[] = [
  {
    id: "synthwave",
    title: "NEON SYNTHWAVE",
    artist: "Gemini Synthesis Engine",
    description: "A driving retro low-pass baseline paired with airy sawtooth scales.",
    genre: "Synthwave",
    bpm: 110,
    color: "from-pink-500 to-violet-500",
    accentHex: "#ec4899",
  },
  {
    id: "chiptune",
    title: "CYBER CHIPTUNE",
    artist: "Gemini Synthesis Engine",
    description: "Upbeat square wave arpeggiators layered with vintage NES snare bursts.",
    genre: "Chiptune 8-Bit",
    bpm: 135,
    color: "from-lime-500 to-cyan-500",
    accentHex: "#84cc16",
  },
  {
    id: "ambient",
    title: "ELECTRO AMBIENT",
    artist: "Gemini Synthesis Engine",
    description: "Slow droning analog pads accented by sparse echo-delay crystalline bells.",
    genre: "Cyber Ambient",
    bpm: 75,
    color: "from-cyan-500 to-blue-500",
    accentHex: "#06b6d4",
  },
];

export default function App() {
  // Navigation Themes State
  const [activeTheme, setActiveTheme] = useState<NeonTheme>(NEON_THEMES[0]);

  // Playlist State Engines
  const [tracks, setTracks] = useState<Track[]>(INITIAL_TRACKS);
  const [currentTrack, setCurrentTrack] = useState<Track>(INITIAL_TRACKS[0]);
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);

  // Synth DSP controller states
  const [synthSettings, setSynthSettings] = useState<SynthSettings>({
    tempo: INITIAL_TRACKS[0].bpm,
    filterCutoff: 1200,
    resonance: 3.5,
    waveform: "sawtooth",
    reverb: 0.35,
  });
  const [volume, setVolume] = useState<number>(0.4);

  // Game tracking state bridges
  const [gameScore, setGameScore] = useState<number>(0);
  const [isGameRunning, setIsGameRunning] = useState<boolean>(false);

  // Propagate settings to synth engine recursively
  useEffect(() => {
    audioSynth.updateSettings(synthSettings);
  }, [synthSettings]);

  // Propagate volume to synth engine recursively
  useEffect(() => {
    audioSynth.setVolume(volume);
  }, [volume]);

  // Handle song selection shifts
  const handleSelectTrack = (track: Track) => {
    setCurrentTrack(track);
    setSynthSettings((prev) => ({
      ...prev,
      tempo: track.bpm,
    }));

    if (isAudioPlaying) {
      // Switch active track on the fly inside synth
      audioSynth.start(track.id, track.bpm);
    }
  };

  // Toggle master audio player
  const handleToggleAudio = () => {
    const nextPlaying = audioSynth.togglePlay(currentTrack.id, synthSettings.tempo);
    setIsAudioPlaying(nextPlaying);
  };

  // Skip Playlist forwards
  const handleSkipForward = () => {
    const index = tracks.findIndex((t) => t.id === currentTrack.id);
    const nextIndex = (index + 1) % tracks.length;
    handleSelectTrack(tracks[nextIndex]);
  };

  // Skip Playlist backwards
  const handleSkipBack = () => {
    const index = tracks.findIndex((t) => t.id === currentTrack.id);
    const nextIndex = (index - 1 + tracks.length) % tracks.length;
    handleSelectTrack(tracks[nextIndex]);
  };

  // Add customized generated custom track
  const handleAddTrack = (newTrack: Track) => {
    setTracks((prev) => [...prev, newTrack]);
  };

  // Game Score callback to sync synthesizer tempo (auto acceleration trigger)
  const handleScoreChange = (score: number) => {
    setGameScore(score);
    
    // Auto-Accelerate beat as score climbs!
    // Increases tempo by +2 BPM for every 20 score points gained, up to 175 BPM
    if (score > 0 && score % 20 === 0) {
      const accelerationFactor = Math.floor(score / 20) * 2;
      const nextTempo = Math.min(175, currentTrack.bpm + accelerationFactor);
      setSynthSettings((prev) => ({
        ...prev,
        tempo: nextTempo,
      }));
    }
  };

  return (
    <div className="min-h-screen bg-black text-[#e5e7eb] flex flex-col font-sans select-none selection:bg-[#ff00ff] selection:text-black relative overflow-x-hidden">
      
      {/* CRT scanline simulation overlay */}
      <div className="absolute inset-0 pointer-events-none scanline-overlay opacity-30 z-50 h-full w-full" />
      
      {/* Raw Grid Grounding Overlay */}
      <div 
        className="absolute inset-0 opacity-[0.06] pointer-events-none" 
        style={{ 
          backgroundImage: `linear-gradient(#00f0ff 1px, transparent 1px), linear-gradient(90deg, #ff00ff 1px, transparent 1px)`, 
          backgroundSize: "28px 28px" 
        }} 
      />

      {/* GLOWING RETRO HEADER */}
      <header className="h-16 flex items-center justify-between px-6 border-b-2 border-[#ff00ff] bg-black sticky top-0 z-40 shadow-[0_0_12px_rgba(255,0,255,0.2)]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gradient-to-br from-[#00f0ff] to-[#ff00ff] flex items-center justify-center font-bold text-black text-xs font-pixel animate-screen-tear shadow-[0_0_8px_#00f0ff]">
            S
          </div>
          <div className="text-left">
            <h1 className="text-base font-bold tracking-tight text-white font-mono uppercase flex items-center gap-1">
              NEONSNAKE<span className="neon-text-magenta font-mono">.AI</span>
            </h1>
            <p className="text-[10px] text-[#00f0ff] font-mono tracking-widest uppercase animate-glitch">SYNTH_LOGIC_V382</p>
          </div>
        </div>

        {/* Dashboard Themes Choice and Scores */}
        <div className="flex items-center gap-5 sm:gap-8">
          
          {/* Aesthetic Swapper */}
          <div className="hidden md:flex items-center gap-2.5 bg-zinc-950 px-3 py-1 border border-zinc-800">
            <span className="text-[10px] text-zinc-400 font-mono uppercase tracking-widest">COGNITIVE_GRID:</span>
            <div className="flex items-center gap-1">
              {NEON_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => setActiveTheme(theme)}
                  className={`w-3.5 h-3.5 transition-all duration-300 transform hover:scale-110`}
                  style={{
                    backgroundColor: theme.primaryColor,
                    boxShadow: activeTheme.id === theme.id ? `0 0 8px ${theme.primaryColor}` : "none",
                  }}
                  title={theme.name}
                />
              ))}
            </div>
          </div>

          {/* Quick HUD Metrics */}
          <div className="flex items-center gap-6 font-mono">
            <div className="flex flex-col items-end">
              <span className="text-[10px] uppercase tracking-widest text-[#00f0ff]">SESSION_SCORE</span>
              <span className="text-lg font-bold text-[#ff00ff]" style={{ textShadow: `0 0 8px #ff00ff` }}>
                {gameScore}
              </span>
            </div>
            <div className="flex flex-col items-end border-l-2 border-[#00f0ff] pl-6">
              <span className="text-[10px] uppercase tracking-widest text-[#00f0ff]">STABLE_HIGH</span>
              <span className="text-lg font-bold text-white" style={{ textShadow: "0 0 8px #00f0ff" }}>
                {parseInt(localStorage.getItem("snake_highScore") || "0", 10)}
              </span>
            </div>
          </div>

        </div>
      </header>

      {/* DASHBOARD GRID CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 md:py-8 flex flex-col gap-6 z-10">
        
        {/* Quick Instructions Banner */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 bg-black border-2 border-[#00f0ff] gap-2 shadow-[0_0_8px_rgba(0,240,255,0.15)] relative scanline-overlay">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="w-4 h-4 text-[#ff00ff] shrink-0" />
            <p className="text-xs text-zinc-300 leading-normal font-mono">
              <strong>COGNITIVE_LINK::</strong> Feed sequence instructions in the background. As the cyber-reptilian node captures packets, the core speed matrix accelerates, intensifying the analog synthesizer filter curves! WASD to steer.
            </p>
          </div>
          {/* Quick mobile theme picker fallback for small devices */}
          <div className="md:hidden flex items-center gap-1.5 self-end">
            <span className="text-[10px] text-zinc-500 font-mono">SWAP_GRID:</span>
            {NEON_THEMES.map((theme) => (
              <button
                key={theme.id}
                onClick={() => setActiveTheme(theme)}
                className="w-3 h-3"
                style={{ backgroundColor: theme.primaryColor }}
              />
            ))}
          </div>
        </div>

        {/* Master Bento Layout split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* COLUMN 1: TRACK LIBRARY (Left Sidebar) - width 4 cols */}
          <section className="lg:col-span-4 flex flex-col gap-6 order-2 lg:order-1">
            <TrackLibrary
              tracks={tracks}
              currentTrack={currentTrack}
              isPlaying={isAudioPlaying}
              onSelectTrack={handleSelectTrack}
              onTogglePlay={handleToggleAudio}
              onAddTrack={handleAddTrack}
            />
          </section>

          {/* COLUMN 2: RETRO GAME MACHINE (Center Window) - width 4 cols */}
          <section className="lg:col-span-4 flex flex-col items-center gap-2 order-1 lg:order-2">
            <div className={`p-1 transition-all duration-500 bg-black border-2 border-[#00f0ff] w-full shadow-[0_0_15px_rgba(0,240,255,0.2)]`}>
              <div className="bg-black p-4 flex flex-col gap-2 relative">
                
                {/* Embedded Grid lines reflection */}
                <div className="absolute inset-0 bg-[#000000]/60 overflow-hidden pointer-events-none" />

                <div className="flex justify-between items-center mb-1 text-zinc-400 z-10">
                  <span className="flex items-center gap-1.5 font-mono text-xs text-[#00f0ff] uppercase tracking-widest">
                    <Gamepad2 className="w-3.5 h-3.5" style={{ color: "#ff00ff" }} />
                    CYBER_GAME_DECK :: 20x20
                  </span>
                  {isGameRunning && (
                    <span className="text-[10px] font-mono bg-[#ff00ff]/20 text-[#ff00ff] border border-[#ff00ff]/40 px-1.5 py-0.2 rounded-none animate-pulse uppercase">
                      LINK_OK
                    </span>
                  )}
                </div>

                <div className="z-10 relative">
                  <SnakeGame
                    theme={activeTheme}
                    onScoreChange={handleScoreChange}
                    gameRunning={isGameRunning}
                    setGameRunningState={setIsGameRunning}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* COLUMN 3: MUSIC PLAYER & ANALOG SYNTH PANEL (Right Sidebar) - width 4 cols */}
          <section className="lg:col-span-4 flex flex-col gap-6 order-3">
            <MusicPlayer
              currentTrack={currentTrack}
              isPlaying={isAudioPlaying}
              onTogglePlay={handleToggleAudio}
              onSkipForward={handleSkipForward}
              onSkipBack={handleSkipBack}
              themeColor={activeTheme.primaryColor}
              themeSecondary={activeTheme.secondaryColor}
            />

            <SynthEqualizer
              settings={synthSettings}
              onChangeSettings={setSynthSettings}
              volume={volume}
              onChangeVolume={setVolume}
              themeColor={activeTheme.primaryColor}
            />
          </section>

        </div>
      </main>

      {/* FOOTER METRICS AND TECH CREDIT */}
      <footer className="border-t-2 border-[#00f0ff]/30 py-4 mt-auto bg-black z-10 scanline-overlay">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-[10px] text-zinc-500 font-mono tracking-widest uppercase">
            SPECS:: REACT_19 • HTML5_AUDIO_CONTEXT_DSP • CYBER_GLITCH_ART_RENDER
          </p>
          <div className="flex items-center gap-3 font-mono text-[10px] text-zinc-500">
            <span>GRID_COORDINATES: 20x20</span>
            <span>•</span>
            <span>STATUS: INTENSE_COGNITIVE_COCKPIT</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
