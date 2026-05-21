import React from "react";
import { Play, Pause, SkipForward, SkipBack, Disc } from "lucide-react";
import { Track } from "../types";
import { NeonVisualizer } from "./NeonVisualizer";

interface MusicPlayerProps {
  currentTrack: Track;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onSkipForward: () => void;
  onSkipBack: () => void;
  themeColor: string;
  themeSecondary: string;
}

export const MusicPlayer: React.FC<MusicPlayerProps> = ({
  currentTrack,
  isPlaying,
  onTogglePlay,
  onSkipForward,
  onSkipBack,
  themeColor,
  themeSecondary,
}) => {
  return (
    <div
      id="music-player-container"
      className="bg-black/95 p-5 rounded-none border-2 border-[#00f0ff] backdrop-blur-md flex flex-col gap-4 w-full shadow-[0_0_15px_rgba(0,240,255,0.25)] relative overflow-hidden scanline-overlay"
    >
      {/* Glitch Tech Header Banner */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#ff00ff] via-[#00f0ff] to-[#ff00ff] animate-screen-tear" />

      {/* Cassette/Vinyl Rotating visualizer art */}
      <div className="flex flex-col items-center py-4 bg-black/90 rounded-none border border-zinc-800 shadow-inner relative overflow-hidden group">
        <div className="absolute top-2 right-3 flex items-center gap-1 font-mono text-[9px] text-[#ff00ff] uppercase tracking-wider">
          <span className={`w-2 h-2 rounded-none ${isPlaying ? "bg-[#ff00ff] animate-ping" : "bg-zinc-800"}`} />
          <span>{isPlaying ? "LIVE_LINK" : "STANDBY"}</span>
        </div>

        {/* Dynamic generative CSS retro record tape */}
        <div className="relative w-28 h-28 flex items-center justify-center my-2">
          {/* Neon rotating background disc ring */}
          <div
            className={`absolute inset-0 rounded-full border-2 border-dashed opacity-40 ${
              isPlaying ? "animate-[spin_10s_linear_infinite]" : ""
            }`}
            style={{ borderColor: "#00f0ff" }}
          />
          {/* Solid spinning background record */}
          <div
            className={`w-24 h-24 rounded-full bg-zinc-950 flex items-center justify-center border border-[#ff00ff] shadow-xl transition-transform duration-500 relative ${
              isPlaying ? "animate-[spin_6s_linear_infinite]" : ""
            }`}
          >
            {/* Grooves */}
            <div className="absolute inset-2 rounded-full border border-zinc-900" />
            <div className="absolute inset-4 rounded-full border border-zinc-900" />

            {/* Inner vinyl sticker label in selected theme color */}
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-tr transition-all"
              style={{
                background: `linear-gradient(to top right, #ff00ff, #00f0ff)`,
                boxShadow: `0 0 10px #ff00ff`,
              }}
            >
              <Disc className="w-5 h-5 text-black opacity-90 animate-pulse" />
            </div>

            {/* Spindle hole */}
            <div className="w-2 rounded-full bg-zinc-950 absolute" />
          </div>
        </div>

        {/* Song titles list */}
        <div className="text-center mt-3 px-4 w-full">
          <div className="h-6 overflow-hidden relative">
            <h4
              className="text-lg font-bold text-white uppercase tracking-wide truncate group-hover:animate-marquee font-mono"
            >
              {currentTrack.title}
            </h4>
          </div>
          <p className="text-xs text-[#00f0ff] font-mono tracking-widest uppercase mt-0.5 animate-glitch">
            {currentTrack.artist}
          </p>
          <div className="flex items-center justify-center gap-1.5 mt-2">
            <span className="text-[10px] px-2 py-0.5 bg-black border border-zinc-800 text-zinc-400 font-mono">
              HZ: {currentTrack.bpm}
            </span>
            <span className="text-[10px] px-2 py-0.5 bg-black border border-zinc-800 text-zinc-400 font-mono">
              TYPE: {currentTrack.genre}
            </span>
          </div>
        </div>
      </div>

      {/* Embedded Real-time Audio Visualizer */}
      <div className="h-28 w-full border border-zinc-900 bg-black/90">
        <NeonVisualizer
          isPlaying={isPlaying}
          themeColor="#00f0ff"
          themeSecondary="#ff00ff"
        />
      </div>

      {/* Playback Transport Buttons */}
      <div className="flex flex-col gap-2 mt-1">
        <div className="flex items-center justify-center gap-4">
          {/* Back skip */}
          <button
            onClick={onSkipBack}
            className="p-3 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-[#ff00ff] hover:text-[#00f0ff] transition-all cursor-pointer group rounded-none"
            title="Channel Back"
          >
            <SkipBack className="w-4 h-4 transform group-hover:-translate-x-0.5 transition-transform" />
          </button>

          {/* PLAY AND PAUSE MAIN BAR */}
          <button
            onClick={onTogglePlay}
            className="px-6 py-3 flex items-center justify-center text-black font-pixel text-xs tracking-wider transition-all cursor-pointer bg-[#ff00ff] hover:bg-[#00f0ff] active:scale-95 duration-200 border-b-4 border-black/30 shadow-[0_0_10px_rgba(255,0,255,0.4)]"
            title={isPlaying ? "Suspend Audio" : "Boot Audio"}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-black stroke-black" />
            ) : (
              <Play className="w-4 h-4 fill-black stroke-black ml-0.5" />
            )}
            <span className="ml-2">EXEC_GATE</span>
          </button>

          {/* Forward skip */}
          <button
            onClick={onSkipForward}
            className="p-3 bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-[#ff00ff] hover:text-[#00f0ff] transition-all cursor-pointer group rounded-none"
            title="Next Channel"
          >
            <SkipForward className="w-4 h-4 transform group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        <p className="text-[10px] text-center uppercase tracking-widest text-[#00f0ff]/70 font-mono mt-1">
          SYS::AUDIO_DECODER_TRANS_LINK
        </p>
      </div>

    </div>
  );
};
