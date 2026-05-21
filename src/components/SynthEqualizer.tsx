import React from "react";
import { Sliders, Volume2, Zap } from "lucide-react";
import { SynthSettings } from "../types";

interface SynthEqualizerProps {
  settings: SynthSettings;
  onChangeSettings: (settings: SynthSettings) => void;
  volume: number;
  onChangeVolume: (vol: number) => void;
  themeColor: string;
}

export const SynthEqualizer: React.FC<SynthEqualizerProps> = ({
  settings,
  onChangeSettings,
  volume,
  onChangeVolume,
  themeColor,
}) => {
  const handleSliderChange = <K extends keyof SynthSettings>(
    key: K,
    val: SynthSettings[K]
  ) => {
    onChangeSettings({
      ...settings,
      [key]: val,
    });
  };

  return (
    <div
      id="synth-equalizer-container"
      className="bg-black/95 p-4 rounded-none border-2 border-[#ff00ff] backdrop-blur-md flex flex-col gap-4 w-full shadow-[0_0_15px_rgba(255,0,255,0.25)] relative scanline-overlay"
    >
      <h3 className="text-sm font-bold uppercase tracking-wider text-white font-mono flex items-center justify-between border-b border-[#ff00ff]/30 pb-2">
        <span className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#00f0ff]" />
          DSP_CORE_MODULE
        </span>
        <span className="text-[10px] text-[#00f0ff] uppercase font-mono animate-glitch">ANALOG_GATE</span>
      </h3>

      {/* Main master sound volume */}
      <div className="flex items-center gap-3 bg-black/80 p-2.5 rounded-none border border-zinc-800">
        <Volume2 className="w-4 h-4 text-[#00f0ff] shrink-0" />
        <div className="flex-1">
          <div className="flex justify-between text-[11px] font-mono text-zinc-400 mb-1">
            <span>MASTER GAIN [dB]</span>
            <span className="text-[#ff00ff] font-bold">{Math.round(volume * 100)}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
            className="w-full h-1 bg-zinc-900 rounded-none appearance-none cursor-pointer accent-[#ff00ff]"
            style={{
              background: `linear-gradient(to right, #00f0ff ${volume * 100}%, #222 ${volume * 100}%)`,
            }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3.5">
        
        {/* Output wave type selector */}
        <div>
          <label className="block text-[11px] font-mono text-zinc-400 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#ff00ff]" />
            OSC_WAVEFORMS_VCO
          </label>
          <div className="grid grid-cols-4 gap-1 bg-black p-1 rounded-none border border-zinc-800">
            {(["sawtooth", "square", "triangle", "sine"] as OscillatorType[]).map((wave) => (
              <button
                key={wave}
                type="button"
                onClick={() => handleSliderChange("waveform", wave)}
                className={`py-1 text-[10px] font-mono uppercase rounded-none transition-all ${
                  settings.waveform === wave
                    ? "bg-[#ff00ff] font-bold text-black border border-black"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
              >
                {wave.slice(0, 4)}
              </button>
            ))}
          </div>
        </div>

        {/* Filters and tempo */}
        <div className="flex flex-col gap-3">
          
          {/* Audio Tempo BPM */}
          <div>
            <div className="flex justify-between text-[11px] font-mono text-zinc-400 mb-1 uppercase tracking-wide">
              <span>Sequencer_BPM</span>
              <span className="font-bold text-[#00f0ff]">
                {settings.tempo} BPM
              </span>
            </div>
            <input
              type="range"
              min="70"
              max="180"
              step="1"
              value={settings.tempo}
              onChange={(e) => handleSliderChange("tempo", parseInt(e.target.value))}
              className="w-full h-1 bg-zinc-900 rounded-none appearance-none cursor-pointer accent-[#00f0ff]"
              style={{
                background: `linear-gradient(to right, #ff00ff ${((settings.tempo - 70) / 110) * 100}%, #222 ${((settings.tempo - 70) / 110) * 100}%)`,
              }}
            />
          </div>

          {/* Filter Cutoff */}
          <div>
            <div className="flex justify-between text-[11px] font-mono text-zinc-400 mb-1 uppercase tracking-wide">
              <span>Lowpass_Cutoff</span>
              <span className="font-bold text-[#00f0ff]">
                {settings.filterCutoff} HZ
              </span>
            </div>
            <input
              type="range"
              min="200"
              max="8000"
              step="100"
              value={settings.filterCutoff}
              onChange={(e) => handleSliderChange("filterCutoff", parseInt(e.target.value))}
              className="w-full h-1 bg-zinc-900 rounded-none appearance-none cursor-pointer accent-[#00f0ff]"
              style={{
                background: `linear-gradient(to right, #ff00ff ${((settings.filterCutoff - 200) / 7800) * 100}%, #222 ${((settings.filterCutoff - 200) / 7800) * 100}%)`,
              }}
            />
          </div>

          {/* Filter Resonance */}
          <div>
            <div className="flex justify-between text-[11px] font-mono text-zinc-400 mb-1 uppercase tracking-wide">
              <span>Lowpass_Resonance_Q</span>
              <span className="font-bold text-[#00f0ff]">
                {settings.resonance}
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="15"
              step="0.5"
              value={settings.resonance}
              onChange={(e) => handleSliderChange("resonance", parseFloat(e.target.value))}
              className="w-full h-1 bg-zinc-900 rounded-none appearance-none cursor-pointer accent-[#00f0ff]"
              style={{
                background: `linear-gradient(to right, #ff00ff ${((settings.resonance - 1) / 14) * 100}%, #222 ${((settings.resonance - 1) / 14) * 100}%)`,
              }}
            />
          </div>

          {/* Echo Feedback Delay */}
          <div>
            <div className="flex justify-between text-[11px] font-mono text-zinc-400 mb-1 uppercase tracking-wide">
              <span>Echo_Delay_Feed</span>
              <span className="font-bold text-[#00f0ff]">
                {Math.round(settings.reverb * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="0.85"
              step="0.05"
              value={settings.reverb}
              onChange={(e) => handleSliderChange("reverb", parseFloat(e.target.value))}
              className="w-full h-1 bg-zinc-900 rounded-none appearance-none cursor-pointer accent-[#00f0ff]"
              style={{
                background: `linear-gradient(to right, #ff00ff ${(settings.reverb / 0.85) * 100}%, #222 ${(settings.reverb / 0.85) * 100}%)`,
              }}
            />
          </div>

        </div>

      </div>
    </div>
  );
};
