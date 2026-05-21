import React, { useEffect, useRef, useState, useCallback } from "react";
import { Play, Pause, RotateCcw, Shield, ShieldAlert, Cpu, Trophy } from "lucide-react";
import { GameState, NeonTheme } from "../types";

interface SnakeGameProps {
  theme: NeonTheme;
  onScoreChange: (score: number) => void;
  gameRunning: boolean;
  setGameRunningState: (rawState: boolean) => void;
}

interface Point {
  x: number;
  y: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
}

interface FoodItem extends Point {
  type: "normal" | "golden" | "slow";
  color: string;
  points: number;
  glowColor: string;
}

export const SnakeGame: React.FC<SnakeGameProps> = ({
  theme,
  onScoreChange,
  gameRunning,
  setGameRunningState,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameLoopRef = useRef<number | null>(null);

  // Settings
  const [gridSize] = useState<number>(20); // 20x20 cell grid
  const [boardSize, setBoardSize] = useState<number>(340);
  const [wrapAround, setWrapAround] = useState<boolean>(true); // Wrapper mode default

  // Core Game State
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    highScore: parseInt(localStorage.getItem("snake_highScore") || "0", 10),
    isPlaying: false,
    isPaused: false,
    isGameOver: false,
    speed: 130, // speed in ms interval (higher = slower)
    snakeLength: 3,
  });

  // Mutable refs to prevent React state re-render lags inside loop
  const snakeRef = useRef<Point[]>([
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ]);
  const directionRef = useRef<Point>({ x: 1, y: 0 });
  const nextDirectionsQueueRef = useRef<Point[]>([]);
  const foodRef = useRef<FoodItem>({ x: 14, y: 10, type: "normal", color: "#f43f5e", points: 10, glowColor: "#fda4af" });
  const particlesRef = useRef<Particle[]>([]);
  const lastUpdateTimeRef = useRef<number>(0);

  // Synchronize top-level play state
  const syncRunningState = useCallback((isRunning: boolean) => {
    setGameRunningState(isRunning);
    setGameState((prev) => ({ ...prev, isPlaying: isRunning }));
  }, [setGameRunningState]);

  // High score tracking
  const updateHighScore = useCallback((currentScore: number) => {
    setGameState((prev) => {
      if (currentScore > prev.highScore) {
        localStorage.setItem("snake_highScore", currentScore.toString());
        return { ...prev, highScore: currentScore };
      }
      return prev;
    });
  }, []);

  // Generate food at random valid positions
  const spawnFood = useCallback((): FoodItem => {
    let newX = 0;
    let newY = 0;
    let isCollision = true;

    // Make sure we never spawn food on top of the snake body
    while (isCollision) {
      newX = Math.floor(Math.random() * gridSize);
      newY = Math.floor(Math.random() * gridSize);
      isCollision = snakeRef.current.some((cell) => cell.x === newX && cell.y === newY);
    }

    // Determine type: 15% Golden, 10% Slowdown Blueberry, 75% Normal
    const rand = Math.random();
    if (rand < 0.15) {
      return {
        x: newX,
        y: newY,
        type: "golden",
        color: "#f59e0b", // amber/gold
        points: 30,
        glowColor: "#fef08a",
      };
    } else if (rand < 0.25) {
      return {
        x: newX,
        y: newY,
        type: "slow",
        color: "#06b6d4", // cyan
        points: 15,
        glowColor: "#67e8f9",
      };
    } else {
      return {
        x: newX,
        y: newY,
        type: "normal",
        color: theme.primaryColor,
        points: 10,
        glowColor: theme.glowClass,
      };
    }
  }, [gridSize, theme]);

  // Create neon micro-particle sparks
  const spawnExplosion = useCallback((x: number, y: number, color: string) => {
    const counts = 12;
    for (let i = 0; i < counts; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1.5 + Math.random() * 2.5;
      particlesRef.current.push({
        x: x + 0.5, // middle of block
        y: y + 0.5,
        vx: Math.cos(angle) * speed * 0.12,
        vy: Math.sin(angle) * speed * 0.12,
        color: color,
        size: 2 + Math.random() * 3,
        alpha: 1.0,
        decay: 0.02 + Math.random() * 0.03,
      });
    }
  }, []);

  // Reset Game completely
  const resetGame = useCallback(() => {
    snakeRef.current = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    directionRef.current = { x: 1, y: 0 };
    nextDirectionsQueueRef.current = [];
    foodRef.current = spawnFood();
    particlesRef.current = [];
    lastUpdateTimeRef.current = 0;

    setGameState((prev) => ({
      ...prev,
      score: 0,
      isGameOver: false,
      isPaused: false,
      speed: 130,
      snakeLength: 3,
    }));
    onScoreChange(0);
    syncRunningState(true);
  }, [spawnFood, onScoreChange, syncRunningState]);

  // Handle game pausing
  const togglePause = useCallback(() => {
    setGameState((prev) => {
      const nextPaused = !prev.isPaused;
      const nextPlaying = !nextPaused;
      // schedule updating parent state asynchronously to prevent React rendering errors
      setTimeout(() => {
        setGameRunningState(nextPlaying);
      }, 0);
      return { ...prev, isPaused: nextPaused, isPlaying: nextPlaying };
    });
  }, [setGameRunningState]);

  // Queue directions safely
  const queueDirection = useCallback((dx: number, dy: number) => {
    const lastDir = nextDirectionsQueueRef.current.length > 0
      ? nextDirectionsQueueRef.current[nextDirectionsQueueRef.current.length - 1]
      : directionRef.current;

    // Prevent direct reversal
    if (dx !== 0 && lastDir.x !== 0) return;
    if (dy !== 0 && lastDir.y !== 0) return;

    nextDirectionsQueueRef.current.push({ x: dx, y: dy });
  }, []);

  // Keyboard handler keydown
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent screen jumping
      const capturedKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"];
      if (capturedKeys.includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === "Space") {
        if (gameState.isGameOver) {
          resetGame();
        } else {
          togglePause();
        }
        return;
      }

      if (!gameState.isPlaying || gameState.isPaused || gameState.isGameOver) {
        return;
      }

      switch (e.code) {
        // Up
        case "ArrowUp":
        case "KeyW":
          queueDirection(0, -1);
          break;
        // Down
        case "ArrowDown":
        case "KeyS":
          queueDirection(0, 1);
          break;
        // Left
        case "ArrowLeft":
        case "KeyA":
          queueDirection(-1, 0);
          break;
        // Right
        case "ArrowRight":
        case "KeyD":
          queueDirection(1, 0);
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [gameState.isPlaying, gameState.isPaused, gameState.isGameOver, togglePause, resetGame, queueDirection]);

  // Resize canvas responsively based on container size, maintaining grid size
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries || entries.length === 0) return;
      const width = entries[0].contentRect.width;
      
      // Look at the parent container boundary width to fully eliminate scale layout feedback loops
      const parentEl = container.parentElement;
      const parentWidth = parentEl ? parentEl.getBoundingClientRect().width : width;
      
      // Calculate safety fits to keep items strictly inside grid structures (such as column cards)
      const targetSize = Math.max(220, Math.min(parentWidth - 32, 380));
      setBoardSize(targetSize);
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  // Main high speed animation frame game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const scale = boardSize / gridSize;

    const tick = (timestamp: number) => {
      // 1. Process Logic ticks based on custom speed timer
      if (gameState.isPlaying && !gameState.isPaused && !gameState.isGameOver) {
        if (!lastUpdateTimeRef.current) lastUpdateTimeRef.current = timestamp;
        const elapsed = timestamp - lastUpdateTimeRef.current;

        if (elapsed >= gameState.speed) {
          lastUpdateTimeRef.current = timestamp;

          // Consume queued directions
          if (nextDirectionsQueueRef.current.length > 0) {
            directionRef.current = nextDirectionsQueueRef.current.shift()!;
          }

          const head = { ...snakeRef.current[0] };
          const dir = directionRef.current;
          let newHead = { x: head.x + dir.x, y: head.y + dir.y };

          // Handle Wall Boundaries
          if (wrapAround) {
            // Screen Wrapping
            newHead.x = (newHead.x + gridSize) % gridSize;
            newHead.y = (newHead.y + gridSize) % gridSize;
          } else {
            // Collision death checks
            if (newHead.x < 0 || newHead.x >= gridSize || newHead.y < 0 || newHead.y >= gridSize) {
              setGameState((prev) => ({ ...prev, isGameOver: true }));
              setTimeout(() => {
                syncRunningState(false);
              }, 0);
            }
          }

          // Check self body collision
          const isSelfColliding = snakeRef.current.some((cell) => cell.x === newHead.x && cell.y === newHead.y);
          if (isSelfColliding) {
            setGameState((prev) => ({ ...prev, isGameOver: true }));
            setTimeout(() => {
              syncRunningState(false);
            }, 0);
          }

          if (!gameState.isGameOver && !isSelfColliding) {
            // Prepend new head
            snakeRef.current.unshift(newHead);

            // Check if food eaten
            const food = foodRef.current;
            if (newHead.x === food.x && newHead.y === food.y) {
              // Spark particles burst
              spawnExplosion(food.x, food.y, food.color);

              // Update scores
              const addedPoints = food.points;
              let nextScore = 0;
              setGameState((prev) => {
                nextScore = prev.score + addedPoints;

                // Speed increases as snake eats (interval reduces down to min 60ms)
                const nextSpeed = Math.max(60, 130 - Math.floor(nextScore / 50) * 8);

                return {
                  ...prev,
                  score: nextScore,
                  snakeLength: prev.snakeLength + 1,
                  speed: food.type === "slow" ? prev.speed + 20 : nextSpeed, // custom mechanics
                };
              });

              // Call external callbacks outside of current state render cycle
              setTimeout(() => {
                onScoreChange(nextScore);
                updateHighScore(nextScore);
              }, 0);

              // Respawn food
              foodRef.current = spawnFood();
            } else {
              // Pop last block
              snakeRef.current.pop();
            }
          }
        }
      }

      // 2. Perform Particles update frame
      particlesRef.current.forEach((p, idx) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
      });
      // Filter dead/invisible particles
      particlesRef.current = particlesRef.current.filter((p) => p.alpha > 0);

      // 3. Clear and render canvas frame
      ctx.fillStyle = "#020617"; // heavy obsidian slate background
      ctx.fillRect(0, 0, boardSize, boardSize);

      // Draw subtle grid mesh
      ctx.strokeStyle = "rgba(15, 23, 42, 0.4)";
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= gridSize; i++) {
        // Vertical
        ctx.beginPath();
        ctx.moveTo(i * scale, 0);
        ctx.lineTo(i * scale, boardSize);
        ctx.stroke();

        // Horizontal
        ctx.beginPath();
        ctx.moveTo(0, i * scale);
        ctx.lineTo(boardSize, i * scale);
        ctx.stroke();
      }

      // Draw floating spark particles with glow
      particlesRef.current.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.shadowBlur = p.size * 2;
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x * scale, p.y * scale, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Welcome/Starting screen check to prevent bleeding of snake/food before startup
      const isWelcome = !gameState.isPlaying && !gameState.isPaused && !gameState.isGameOver;

      if (!isWelcome) {
        // Draw food with a magnificent neon aura glow
        const food = foodRef.current;
        ctx.save();
        ctx.shadowBlur = 18;
        ctx.shadowColor = food.color;
        ctx.fillStyle = food.color;

        if (food.type === "golden") {
          // Draw golden diamond
          ctx.beginPath();
          ctx.moveTo(food.x * scale + scale / 2, food.y * scale);
          ctx.lineTo(food.x * scale + scale, food.y * scale + scale / 2);
          ctx.lineTo(food.x * scale + scale / 2, food.y * scale + scale);
          ctx.lineTo(food.x * scale, food.y * scale + scale / 2);
          ctx.closePath();
          ctx.fill();
        } else if (food.type === "slow") {
          // Draw custom blueberry star star shape
          ctx.beginPath();
          ctx.arc(food.x * scale + scale / 2, food.y * scale + scale / 2, scale / 2 * 0.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Standard high circular food
          ctx.beginPath();
          ctx.arc(food.x * scale + scale / 2, food.y * scale + scale / 2, scale / 2 * 0.75, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Draw Glowing Snake body
        snakeRef.current.forEach((cell, index) => {
          ctx.save();
          const isHead = index === 0;

          // Visual layout gradients: face from head colors down to decay tail
          if (isHead) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = theme.glowClass;
            ctx.fillStyle = theme.primaryColor;
          } else {
            ctx.shadowBlur = 5;
            ctx.shadowColor = theme.secondaryColor;
            // Slowly transition color intensity down the body length
            const alphaFactor = Math.max(0.3, 1 - index / snakeRef.current.length);
            ctx.fillStyle = `rgba(${parseInt(theme.secondaryColor.slice(1, 3), 16)}, ${parseInt(theme.secondaryColor.slice(3, 5), 16)}, ${parseInt(theme.secondaryColor.slice(5, 7), 16)}, ${alphaFactor})`;
          }

          // Rounded neon blocks for futuristic look
          const space = 1.5;
          const radius = isHead ? scale * 0.35 : scale * 0.25;
          const x = cell.x * scale + space;
          const y = cell.y * scale + space;
          const size = scale - space * 2;

          ctx.beginPath();
          ctx.roundRect(x, y, size, size, radius);
          ctx.fill();

          // Draw cute minimal cyborg snake goggles or glowing sensory dot
          if (isHead) {
            ctx.fillStyle = "#ffffff";
            const dir = directionRef.current;
            let eyeX = x + size / 2;
            let eyeY = y + size / 2;

            if (dir.x > 0) eyeX += size * 0.18;
            else if (dir.x < 0) eyeX -= size * 0.18;
            else if (dir.y > 0) eyeY += size * 0.18;
            else if (dir.y < 0) eyeY -= size * 0.18;

            ctx.beginPath();
            ctx.arc(eyeX, eyeY, scale * 0.12, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.restore();
        });
      }

      // Overlay Pause or Game Over screens nicely directly on target canvas
      if (gameState.isGameOver) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.95)";
        ctx.fillRect(0, 0, boardSize, boardSize);

        // Draw magenta scanlines and failure signal
        ctx.shadowBlur = 8;
        ctx.shadowColor = "#ff00ff";
        ctx.fillStyle = "#ff00ff";
        ctx.font = "14px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.fillText("SYS_FAILURE::CRASH", boardSize / 2, boardSize / 2 - 20);

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#00f0ff";
        ctx.font = "11px 'Press Start 2P', monospace";
        ctx.fillText(`SCORE: ${gameState.score}`, boardSize / 2, boardSize / 2 + 15);
        ctx.font = "9px monospace";
        ctx.fillStyle = "#ffffff";
        ctx.fillText("PRESS [SPACE] OR CLICK RESET TO RE-BOOT", boardSize / 2, boardSize / 2 + 45);
      } else if (gameState.isPaused) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.9)";
        ctx.fillRect(0, 0, boardSize, boardSize);

        ctx.shadowBlur = 8;
        ctx.shadowColor = "#00f0ff";
        ctx.fillStyle = "#00f0ff";
        ctx.font = "11px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.fillText("SYS_SUSPENDED", boardSize / 2, boardSize / 2 - 5);

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffffff";
        ctx.font = "11px monospace";
        ctx.fillText("TAP SPACE BAR TO ENERGIZE ENGINE", boardSize / 2, boardSize / 2 + 25);
      } else if (isWelcome) {
        // Starting screens
        ctx.fillStyle = "rgba(0, 0, 0, 0.95)";
        ctx.fillRect(0, 0, boardSize, boardSize);

        ctx.shadowBlur = 12;
        ctx.shadowColor = "#00f0ff";
        ctx.fillStyle = "#00f0ff";
        ctx.font = "12px 'Press Start 2P', monospace";
        ctx.textAlign = "center";
        ctx.fillText("CYBER_SNAKE_CORE", boardSize / 2, boardSize / 2 - 30);

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ff00ff";
        ctx.font = "12px monospace";
        ctx.fillText("WASD / ARROW KEYS TO NAVIGATE", boardSize / 2, boardSize / 2 + 10);

        ctx.fillStyle = "#888888";
        ctx.font = "10px monospace";
        ctx.fillText("DSP SEQUENCER WILL ACCELERATE IN SYNCH", boardSize / 2, boardSize / 2 + 35);

        // Rectangular start trigger gate
        ctx.fillStyle = "#ff00ff";
        ctx.fillRect(boardSize / 2 - 55, boardSize / 2 + 65, 110, 32);

        ctx.fillStyle = "#000000";
        ctx.font = "bold 11px 'Press Start 2P', 'Courier New', monospace";
        ctx.fillText("START", boardSize / 2, boardSize / 2 + 85);
      }

      gameLoopRef.current = requestAnimationFrame(tick);
    };

    gameLoopRef.current = requestAnimationFrame(tick);
    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current);
      }
    };
  }, [boardSize, gridSize, theme, gameState.isPlaying, gameState.isPaused, gameState.isGameOver, gameState.speed, wrapAround, spawnFood, spawnExplosion, onScoreChange, syncRunningState, updateHighScore]);

  // Click on Canvas Start Area triggers manual grid generation
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!gameState.isPlaying && !gameState.isGameOver) {
      resetGame();
    }
  };

  return (
    <div ref={containerRef} className="flex flex-col items-center w-full relative">
      
      {/* HUD Info top panel */}
      <div 
        className="flex justify-between items-center w-full mb-3 bg-black p-3 rounded-none border-2 border-[#00f0ff] relative z-10 scanline-overlay shadow-[0_0_10px_rgba(0,240,255,0.25)]"
        style={{ maxWidth: boardSize + 22 }}
      >
        <div className="flex items-center gap-2">
          <Trophy className="w-4 h-4 text-[#ff00ff]" />
          <div className="text-left">
            <p className="text-[10px] text-zinc-400 font-mono uppercase tracking-widest">RECORD_DB</p>
            <p className="text-sm font-bold text-white font-mono">{gameState.highScore}</p>
          </div>
        </div>

        <div className="text-center">
          <p className="text-[10px] text-zinc-400 font-mono uppercase tracking-widest">GATE_SPEED</p>
          <p className="text-sm font-bold text-white font-mono">
            {Math.round(200 - gameState.speed)} HZ
          </p>
        </div>

        <div className="text-right">
          <p className="text-[10px] text-zinc-400 font-mono uppercase tracking-widest">STREAM_BITS</p>
          <div className="flex items-center gap-1.5 justify-end">
            <span className="w-2 h-2 bg-[#ff00ff] animate-ping" />
            <p className="text-lg font-bold font-mono text-[#ff00ff]">
              {gameState.score}
            </p>
          </div>
        </div>
      </div>

      {/* Main Arcade Frame Wrapper */}
      <div 
        className="relative p-2 bg-black border-2 border-[#ff00ff] shadow-[0_0_15px_rgba(255,0,255,0.2)] overflow-hidden self-center rounded-none"
        style={{ width: boardSize + 18, height: boardSize + 18 }}
      >
        <canvas
          ref={canvasRef}
          width={boardSize}
          height={boardSize}
          onClick={handleCanvasClick}
          className="cursor-pointer border border-[#ff00ff]/30 bg-black"
          style={{ width: boardSize, height: boardSize }}
        />
        
        {/* CRT Scanline aesthetics overlay */}
        <div className="absolute inset-2 pointer-events-none ring-1 ring-[#00f0ff]/30 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-black/10 to-transparent pointer-events-none" />
          <div className="absolute inset-0 scanline-overlay opacity-30 pointer-events-none" />
        </div>
      </div>

      {/* Bottom controls panel */}
      <div 
        className="flex flex-col gap-3 w-full mt-4 relative z-10"
        style={{ maxWidth: boardSize + 22 }}
      >
        <div className="flex justify-between items-center gap-2">
          {/* Engine boundary toggle wrap around or hard border walls */}
          <button
            onClick={() => setWrapAround(!wrapAround)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-none border border-zinc-800 font-mono bg-black hover:bg-zinc-950 text-zinc-300 hover:border-[#ff00ff]"
          >
            {wrapAround ? (
              <>
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
                <span>BOUNDS::WRAP_ON</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                <span>BOUNDS::HARD_WALLS</span>
              </>
            )}
          </button>

          {/* Quick reset button */}
          <button
            onClick={resetGame}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-none border border-zinc-800 font-mono bg-black hover:bg-zinc-950 text-zinc-300 hover:border-[#ff00ff]"
          >
            <RotateCcw className="w-3.5 h-3.5 text-zinc-400" />
            <span>RESET_STREAM</span>
          </button>
        </div>

        {/* Mobile-friendly Button controls D-PAD directly underneath */}
        <div className="flex flex-col items-center gap-1.5 py-2 px-3 rounded-none bg-[#090909] border-2 border-[#00f0ff]/40 shadow-[0_0_10px_rgba(0,240,255,0.1)]">
          <p className="text-[10px] uppercase tracking-widest text-[#00f0ff] font-mono mb-1">CYBER_D_PAD_CONTROLLER</p>
          <div className="grid grid-cols-3 gap-2 w-36">
            <div />
            <button
              onClick={() => { if (gameState.isPlaying && !gameState.isPaused) queueDirection(0, -1); }}
              className="flex items-center justify-center p-2 rounded-none bg-black hover:bg-zinc-900 border border-zinc-800 active:border-[#00f0ff] select-none text-zinc-400 hover:text-white"
            >
              ▲
            </button>
            <div />

            <button
              onClick={() => { if (gameState.isPlaying && !gameState.isPaused) queueDirection(-1, 0); }}
              className="flex items-center justify-center p-2 rounded-none bg-black hover:bg-zinc-900 border border-zinc-800 active:border-[#00f0ff] select-none text-zinc-400 hover:text-white"
            >
              ◀
            </button>
            <button
              onClick={() => {
                if (gameState.isGameOver) resetGame();
                else togglePause();
              }}
              className="flex items-center justify-center p-2 rounded-none bg-zinc-900 hover:bg-zinc-800 border-2 active:scale-95 border-[#ff00ff] select-none text-[#ff00ff] hover:text-[#00f0ff] hover:border-[#00f0ff]"
            >
              {gameState.isGameOver ? <RotateCcw className="w-3.5 h-3.5" /> : gameState.isPaused || !gameState.isPlaying ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => { if (gameState.isPlaying && !gameState.isPaused) queueDirection(1, 0); }}
              className="flex items-center justify-center p-2 rounded-none bg-black hover:bg-zinc-900 border border-zinc-800 active:border-[#00f0ff] select-none text-zinc-400 hover:text-white"
            >
              ▶
            </button>

            <div />
            <button
              onClick={() => { if (gameState.isPlaying && !gameState.isPaused) queueDirection(0, 1); }}
              className="flex items-center justify-center p-2 rounded-none bg-black hover:bg-zinc-900 border border-zinc-800 active:border-[#00f0ff] select-none text-zinc-400 hover:text-white"
            >
              ▼
            </button>
            <div />
          </div>
        </div>

      </div>
    </div>
  );
};
