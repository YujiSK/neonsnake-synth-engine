import React, { useEffect, useRef, useState } from "react";
import { audioSynth } from "../utils/audioSynth";

interface NeonVisualizerProps {
  isPlaying: boolean;
  themeColor: string; // e.g. '#ec4899'
  themeSecondary: string; // e.g. '#3b82f6'
}

export const NeonVisualizer: React.FC<NeonVisualizerProps> = ({
  isPlaying,
  themeColor,
  themeSecondary,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const [dimensions, setDimensions] = useState({ width: 300, height: 120 });
  
  // Setup ResizeObserver to properly size the canvas, following instructions
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const { width, height } = entries[0].contentRect;
      setDimensions({
        width: Math.max(width, 100),
        height: Math.max(height, 60),
      });
    });

    resizeObserver.observe(container);
    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Visualizer main rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let timeIndex = 0;
    const dataArray = new Uint8Array(128);

    const render = () => {
      timeIndex += 0.05;
      const analyser = audioSynth.getAnalyser();
      const width = canvas.width;
      const height = canvas.height;

      // Dark fade-out to create path trails for glowing neon
      ctx.fillStyle = "rgba(10, 10, 18, 0.25)";
      ctx.fillRect(0, 0, width, height);

      // Draw subtle grid lines
      ctx.strokeStyle = "rgba(30, 41, 59, 0.15)";
      ctx.lineWidth = 1;
      const gridSize = 20;
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      if (isPlaying && analyser) {
        // Read real audio frequency data!
        analyser.getByteFrequencyData(dataArray);
        const bufferLength = dataArray.length;
        const barWidth = (width / bufferLength) * 1.5;
        let x = 0;

        // Visualizer bar graphs with neon glow
        for (let i = 0; i < bufferLength; i++) {
          const percent = dataArray[i] / 255;
          const barHeight = percent * (height * 0.85);

          // Create dynamic vertical gradient based on selected theme
          const gradient = ctx.createLinearGradient(0, height, 0, height - barHeight);
          gradient.addColorStop(0, "rgba(10, 10, 18, 0.1)");
          gradient.addColorStop(0.5, themeSecondary);
          gradient.addColorStop(1, themeColor);

          ctx.shadowBlur = percent > 0.4 ? 10 : 3;
          ctx.shadowColor = themeColor;
          ctx.fillStyle = gradient;

          // Draw double bars mirror reflected
          ctx.fillRect(x, height - barHeight, barWidth - 1, barHeight);
          ctx.fillRect(width - x - barWidth, height - barHeight, barWidth - 1, barHeight);

          x += barWidth;
        }
        
        ctx.shadowBlur = 0; // reset shadow
      } else {
        // Standby animated sine waves using clean CSS curves
        ctx.beginPath();
        ctx.lineWidth = 2.5;
        
        // Neon ambient gradient
        const lineGrad = ctx.createLinearGradient(0, 0, width, 0);
        lineGrad.addColorStop(0, themeColor);
        lineGrad.addColorStop(0.5, themeSecondary);
        lineGrad.addColorStop(1, themeColor);
        ctx.strokeStyle = lineGrad;
        ctx.shadowBlur = 8;
        ctx.shadowColor = themeColor;

        // Draw multiple overlapping ambient waves representing standby status
        for (let waveMultiplier = 1; waveMultiplier <= 3; waveMultiplier++) {
          ctx.beginPath();
          ctx.lineWidth = 2.5 - waveMultiplier * 0.6;
          ctx.strokeStyle = waveMultiplier === 1 ? lineGrad : "rgba(30, 41, 59, 0.4)";
          
          for (let col = 0; col < width; col++) {
            const angle = (col / width) * Math.PI * 4 + timeIndex * waveMultiplier;
            const amp = Math.sin(angle) * (12 / waveMultiplier) + (height / 2);
            if (col === 0) {
              ctx.moveTo(col, amp);
            } else {
              ctx.lineTo(col, amp);
            }
          }
          ctx.stroke();
        }

        ctx.shadowBlur = 0;
      }

      animationRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, themeColor, themeSecondary, dimensions]);

  return (
    <div
      ref={containerRef}
      id="neon-visualizer-container"
      className="relative w-full h-full bg-slate-950/70 rounded-xl overflow-hidden border border-slate-850 shadow-inner"
    >
      <canvas
        ref={canvasRef}
        id="neon-visualizer-canvas"
        width={dimensions.width}
        height={dimensions.height}
        className="block"
      />
      {/* Outer subtle scanning line representing retro monitor CRT effect */}
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_bottom,rgba(255,255,255,0.015)_50%,rgba(0,0,0,0.15)_50%)] bg-[length:100%_4px]" />
    </div>
  );
};
