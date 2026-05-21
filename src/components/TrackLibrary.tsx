import React, { useState } from "react";
import { Sparkles, Music, Play, Cpu, Send } from "lucide-react";
import { Track } from "../types";

interface TrackLibraryProps {
  tracks: Track[];
  currentTrack: Track;
  isPlaying: boolean;
  onSelectTrack: (track: Track) => void;
  onTogglePlay: () => void;
  onAddTrack: (track: Track) => void;
}

export const TrackLibrary: React.FC<TrackLibraryProps> = ({
  tracks,
  currentTrack,
  isPlaying,
  onSelectTrack,
  onTogglePlay,
  onAddTrack,
}) => {
  const [promptInput, setPromptInput] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [logMessages, setLogMessages] = useState<string[]>([]);

  // Simulation of AI song generation based on user prompt
  const handleGenerateTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptInput.trim() || isGenerating) return;

    setIsGenerating(true);
    setLogMessages([]);

    const steps = [
      "📡 CONNECTING_SYNTH_logic_cores...",
      "🔬 DECODING_PROMPT_vectors_1010...",
      "🎚️ SPINNING_up_oscillators_sine/saw...",
      "⚙️ BINDING_filter_ADSR_envelope...",
      "⚡ PROGRAM_binary_stream_compiled_OK!"
    ];

    for (let i = 0; i < steps.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 500));
      setLogMessages((prev) => [...prev, steps[i]]);
    }

    // Parse the user prompt to give a cool tailored synthesized experience
    const searchStr = promptInput.toLowerCase();
    
    // Default variations
    let bpm = 110;
    if (searchStr.includes("fast") || searchStr.includes("speed")) bpm = 140;
    else if (searchStr.includes("slow") || searchStr.includes("ambient") || searchStr.includes("relax")) bpm = 80;
    else bpm = 95 + Math.floor(Math.random() * 40);

    let genre = "Cyberpop";
    if (searchStr.includes("chiptune") || searchStr.includes("8-bit") || searchStr.includes("retro")) genre = "Chiptune 8-Bit";
    else if (searchStr.includes("ambient") || searchStr.includes("smooth")) genre = "Electro Ambient";
    else if (searchStr.includes("synthwave") || searchStr.includes("cyberpunk")) genre = "Synthwave";

    // Generate randomized colors for the new track styling
    const colorPairs = [
      { color: "from-[#ff00ff] to-[#00f0ff]", hex: "#ff00ff" },
      { color: "from-[#00f0ff] to-[#ff00ff]", hex: "#00f0ff" },
    ];
    const chosenColor = colorPairs[Math.floor(Math.random() * colorPairs.length)];

    const newTrackId = `ai_gen_${Date.now()}`;
    const newTrack: Track = {
      id: newTrackId,
      title: searchStr.slice(0, 16).toUpperCase() || `DEC_PULSE_${Math.floor(Math.random() * 900 + 100)}`,
      artist: "CYBER RETRO AI SYNTH",
      description: `Generated from input prompt: "${promptInput}"`,
      genre: genre,
      bpm: bpm,
      color: chosenColor.color,
      accentHex: chosenColor.hex,
      prompt: promptInput,
    };

    onAddTrack(newTrack);
    onSelectTrack(newTrack);
    setPromptInput("");
    setIsGenerating(false);
  };

  return (
    <div id="track-library-container" className="flex flex-col gap-5 w-full">
      
      {/* Playlist tracks mapping */}
      <div className="bg-black/95 p-4 rounded-none border-2 border-[#00f0ff] shadow-[0_0_15px_rgba(0,240,255,0.2)]">
        <h3 className="text-sm font-bold uppercase tracking-widest text-[#00f0ff] font-mono flex items-center gap-2 mb-3.5 border-b border-zinc-800 pb-2">
          <Music className="w-4 h-4 text-[#ff00ff]" />
          ACTIVE_CHANNELS
        </h3>

        <div className="flex flex-col gap-2">
          {tracks.map((t) => {
            const isCurrent = t.id === currentTrack.id;
            return (
              <button
                key={t.id}
                onClick={() => onSelectTrack(t)}
                className={`flex items-center justify-between p-3 rounded-none border text-left transition-all duration-200 group relative overflow-hidden ${
                  isCurrent
                    ? "bg-zinc-950/90 border-[#ff00ff] shadow-[0_0_10px_rgba(255,0,255,0.3)] translate-x-1"
                    : "bg-black border-zinc-900 hover:border-zinc-800 hover:bg-zinc-950"
                }`}
              >
                {/* Active indicator bar */}
                {isCurrent && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#ff00ff]" />
                )}

                <div className="flex items-center gap-3 min-w-0 z-10">
                  {/* Virtual Disk icon */}
                  <div
                    className={`w-9 h-9 rounded-none flex items-center justify-center bg-gradient-to-br ${
                      t.color
                    } text-black font-bold shadow-md transform transition-transform duration-500 ${
                      isCurrent && isPlaying ? "rotate-180 scale-105" : "group-hover:scale-105"
                    }`}
                  >
                    <Cpu className="w-5 h-5 opacity-90" />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white truncate flex items-center gap-1.5 uppercase tracking-wide">
                      {t.title}
                      {t.prompt && (
                        <span className="text-[9px] bg-black text-[#ff00ff] border border-[#ff00ff] px-1 font-mono uppercase">
                          AI_SYN
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-zinc-400 font-mono uppercase mt-0.5">
                      {t.genre} • {t.bpm}_bpm
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 z-10">
                  {isCurrent ? (
                    <div className="flex items-center gap-1">
                      {isPlaying ? (
                        <div className="flex items-center gap-0.5 h-3">
                          <span className="w-0.5 h-2 bg-[#ff00ff] animate-[bounce_0.6s_infinite_100ms]" />
                          <span className="w-0.5 h-3 bg-[#00f0ff] animate-[bounce_0.6s_infinite_200ms]" />
                          <span className="w-0.5 h-1.5 bg-[#ff00ff] animate-[bounce_0.6s_infinite_300ms]" />
                        </div>
                      ) : (
                        <Play className="w-3.5 h-3.5 text-[#ff00ff]" />
                      )}
                    </div>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* AI MUSIC PROMPT SANDBOX */}
      <div className="bg-black/95 p-4 rounded-none border-2 border-[#ff00ff] shadow-[0_0_15px_rgba(255,0,255,0.25)] flex flex-col gap-3 relative scanline-overlay">
        
        <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#ff00ff] font-mono flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#00f0ff]" />
            AI_PROMPT_COMPILE
          </h3>
          <span className="text-[10px] font-mono text-[#00f0ff] animate-glitch">SYS::v3.5A</span>
        </div>

        <p className="text-xs text-zinc-400 leading-relaxed font-mono">
          Feed seed strings to prompt model synth algorithms. Compile frequencies, instruments, genres, or nostalgic glitch waveforms.
        </p>

        <form onSubmit={handleGenerateTarget} className="flex flex-col gap-2 mt-1">
          <div className="relative">
            <input
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="e.g. fast aggressive chiptune square arpeggio..."
              disabled={isGenerating}
              className="w-full text-xs font-mono px-3 py-2.5 bg-black border-2 border-zinc-800/80 rounded-none text-[#00f0ff] placeholder:text-zinc-700 focus:outline-none focus:border-[#00f0ff] transition-all disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!promptInput.trim() || isGenerating}
              className="absolute right-1.5 top-1.5 p-1 rounded-none text-[#ff00ff] hover:text-[#00f0ff] transition-colors disabled:opacity-30"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>

        {/* Command terminal log traces of compilation */}
        {(isGenerating || logMessages.length > 0) && (
          <div className="bg-black p-2.5 rounded-none border border-zinc-800 font-mono text-[10px] text-[#00f0ff] whitespace-pre-line flex flex-col gap-1 min-h-20 max-h-32 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-900 pb-1 mb-1 text-zinc-500 uppercase tracking-wider">
              <span>COMPILER_STDOUT</span>
              {isGenerating && <span className="animate-pulse text-[#ff00ff]">● RAW_COMPILE</span>}
            </div>
            {logMessages.map((msg, i) => (
              <div key={i} className="line-clamp-1">
                {msg}
              </div>
            ))}
            {isGenerating && (
              <div className="flex items-center gap-1.5 mt-0.5 text-[#ff00ff]">
                <span className="w-1.5 h-3 bg-[#ff00ff] animate-[pulse_0.8s_infinite]" />
                <span>Running DSP core pipeline registers...</span>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-1 mt-1">
          <span className="text-[10px] text-zinc-500 mr-1 font-mono uppercase">SEED_ATTR:</span>
          {["glitchy space noise", "hyper speedrun beat", "raw modular saw"].map((idea) => (
            <button
              key={idea}
              type="button"
              disabled={isGenerating}
              onClick={() => setPromptInput(idea)}
              className="text-[10px] font-mono px-2 py-0.5 rounded-none border border-zinc-800 bg-black text-zinc-400 hover:text-[#00f0ff] hover:border-[#00f0ff] transition-all disabled:opacity-30"
            >
              +{idea}
            </button>
          ))}
        </div>

      </div>
      
    </div>
  );
};
