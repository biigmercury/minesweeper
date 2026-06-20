import React, { useState } from "react";
import {
  X,
  Tv,
  BookOpen,
  Play,
  Gamepad2,
  Flag,
  Flame,
  MousePointerClick,
  Info,
  CheckCircle,
  HelpCircle,
  Sparkles,
  ArrowRight,
  RefreshCw
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Embeddable "How to Play Minesweeper" tutorial (rules, numbers, flags & logic).
const TUTORIAL_VIDEO_ID = "wC2mv1yKjp0";

interface InstructionCodexProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTheme: string;
}

export function InstructionCodex({ isOpen, onClose, selectedTheme }: InstructionCodexProps) {
  const [activeTab, setActiveTab] = useState<"VIDEO" | "RULES" | "PLAYGROUND">("RULES");

  // Sandbox State for 3x3 playground
  // Grid config: cell at 2,2 (bottom right) is a mine, others are safe
  const initialSandboxGrid = () => [
    [{ r: 0, c: 0, val: 1, isRev: false, isFlagged: false }, { r: 0, c: 1, val: 1, isRev: false, isFlagged: false }, { r: 0, c: 2, val: 0, isRev: false, isFlagged: false }],
    [{ r: 1, c: 0, val: 1, isRev: false, isFlagged: false }, { r: 1, c: 1, val: 1, isRev: false, isFlagged: false }, { r: 1, c: 2, val: 0, isRev: false, isFlagged: false }],
    [{ r: 2, c: 0, val: 1, isRev: false, isFlagged: false }, { r: 2, c: 1, val: 1, isRev: false, isFlagged: false }, { r: 2, c: 2, val: 1, isRev: false, isFlagged: false }] // mine at 2,2 is adjacent to three of these, wait
  ];
  // Let's create an elegant exact 3x3:
  // Mines are at (1,1) for simplicity.
  const getSandboxMinesGrid = () => [
    [
      { r: 0, c: 0, mine: false, count: 1, isRevealed: false, isFlagged: false },
      { r: 0, c: 1, mine: false, count: 1, isRevealed: false, isFlagged: false },
      { r: 0, c: 2, mine: false, count: 1, isRevealed: false, isFlagged: false },
    ],
    [
      { r: 1, c: 0, mine: false, count: 1, isRevealed: false, isFlagged: false },
      { r: 1, c: 1, mine: true, count: 0, isRevealed: false, isFlagged: false },
      { r: 1, c: 2, mine: false, count: 1, isRevealed: false, isFlagged: false },
    ],
    [
      { r: 2, c: 0, mine: false, count: 1, isRevealed: false, isFlagged: false },
      { r: 2, c: 1, mine: false, count: 1, isRevealed: false, isFlagged: false },
      { r: 2, c: 2, mine: false, count: 1, isRevealed: false, isFlagged: false },
    ],
  ];

  const [sandboxGrid, setSandboxGrid] = useState(getSandboxMinesGrid());
  const [sandboxTool, setSandboxTool] = useState<"REVEAL" | "FLAG">("REVEAL");
  const [sandboxStatus, setSandboxStatus] = useState<"PLAYING" | "EXPLODED" | "WON">("PLAYING");

  const resetSandbox = () => {
    setSandboxGrid(getSandboxMinesGrid());
    setSandboxStatus("PLAYING");
  };

  const checkSandboxWin = (currentGrid: typeof sandboxGrid) => {
    // Check if all non-mine cells are revealed
    let allRevealed = true;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const cell = currentGrid[r][c];
        if (!cell.mine && !cell.isRevealed) {
          allRevealed = false;
        }
      }
    }
    return allRevealed;
  };

  const handleSandboxCellClick = (r: number, c: number, type?: "right") => {
    if (sandboxStatus !== "PLAYING") return;
    const clickedCell = sandboxGrid[r][c];

    // Handle right click or Flag mode
    if (type === "right" || sandboxTool === "FLAG") {
      const nextGrid = sandboxGrid.map((rowArr, ri) =>
        rowArr.map((cell, ci) => {
          if (ri === r && ci === c) {
            return { ...cell, isFlagged: !cell.isFlagged };
          }
          return cell;
        })
      );
      setSandboxGrid(nextGrid);
      return;
    }

    // Handle left click (Reveal mode)
    if (clickedCell.isFlagged) return; // ignore if flagged

    if (clickedCell.mine) {
      // Boom!
      const nextGrid = sandboxGrid.map((rowArr, ri) =>
        rowArr.map((cell, ci) => {
          if (cell.mine) {
            return { ...cell, isRevealed: true };
          }
          return cell;
        })
      );
      setSandboxGrid(nextGrid);
      setSandboxStatus("EXPLODED");
    } else {
      // Reveal single cell
      const nextGrid = sandboxGrid.map((rowArr, ri) =>
        rowArr.map((cell, ci) => {
          if (ri === r && ci === c) {
            return { ...cell, isRevealed: true };
          }
          return cell;
        })
      );
      setSandboxGrid(nextGrid);
      if (checkSandboxWin(nextGrid)) {
        setSandboxStatus("WON");
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-indigo-950/80 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-4xl bg-linear-to-b from-[#0e0c21] to-[#04030a] border-2 border-indigo-800 rounded-[30px] shadow-2xl p-6 md:p-8 space-y-6 overflow-hidden max-h-[90vh] flex flex-col"
      >
        {/* Glow Effects */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-fuchsia-500/10 blur-3xl rounded-full -mr-20 -mt-20 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-indigo-500/10 blur-3xl rounded-full -ml-20 -mb-20 pointer-events-none" />

        {/* Modal Header */}
        <div className="flex justify-between items-start z-10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-indigo-500/35 border border-indigo-500/30 text-indigo-200 text-[9.5px] font-black uppercase tracking-widest rounded-md italic">
                OPERATIONS MANUAL
              </span>
              <span className="text-fuchsia-400 font-mono text-[9px] font-black tracking-wide">SECURE_ARCHIVE_NODE // v4.2</span>
            </div>
            <h3 className="text-xl md:text-2xl font-black text-white uppercase italic tracking-tight">
              Tactical Sweeper Drill Academy
            </h3>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-2 text-indigo-400 hover:text-white bg-indigo-950/50 hover:bg-rose-950/20 border border-indigo-900 rounded-xl transition duration-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="grid grid-cols-3 gap-2 p-1.5 bg-indigo-950/40 border border-indigo-900 rounded-2xl z-10 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("RULES")}
            className={`py-3 rounded-xl font-bold font-sans text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "RULES"
                ? "bg-linear-to-r from-indigo-600 to-fuchsia-600 text-white font-black italic shadow-lg"
                : "text-indigo-300 hover:text-white hover:bg-indigo-900/10"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span className="hidden sm:inline">Tactical Rules</span> Codex
          </button>
          
          <button
            type="button"
            onClick={() => setActiveTab("VIDEO")}
            className={`py-3 rounded-xl font-bold font-sans text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "VIDEO"
                ? "bg-linear-to-r from-indigo-600 to-fuchsia-600 text-white font-black italic shadow-lg"
                : "text-indigo-300 text-indigo-300 hover:text-white hover:bg-indigo-900/10"
            }`}
          >
            <Tv className="w-4 h-4" />
            <span className="hidden sm:inline">Explanatory</span> Video Class
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("PLAYGROUND")}
            className={`py-3 rounded-xl font-bold font-sans text-xs uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === "PLAYGROUND"
                ? "bg-linear-to-r from-indigo-600 to-fuchsia-600 text-white font-black italic shadow-lg"
                : "text-indigo-300 text-indigo-300 hover:text-white hover:bg-indigo-900/10"
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            Simulation Range
          </button>
        </div>

        {/* Tab Content Display (overflow auto within container) */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 min-h-[300px] z-10">

          {/* 1. TACTICAL RULES CODEX */}
          {activeTab === "RULES" && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="p-4 bg-indigo-950/25 border border-indigo-900 rounded-2xl flex items-start gap-3">
                <Info className="w-5 h-5 text-indigo-400 mt-0.5 shrink-0" />
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-white uppercase italic tracking-wide">THE STRATEGIC OBJECTIVE</h4>
                  <p className="text-[11px] text-indigo-300 leading-relaxed font-sans">
                    Your goal is to detect and secure every single hidden threat node (Mine) buried across the sector grid, while completely uncovering/sweeping every single safe terminal. Let's learn the tactical directives.
                  </p>
                </div>
              </div>

              {/* Grid rules bento */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Rule 1: The Adjacence Numbers */}
                <div className="p-4 bg-indigo-950/15 border border-indigo-900 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-indigo-500/20 text-indigo-300 font-bold flex items-center justify-center text-xs font-sans">
                      1
                    </div>
                    <h4 className="text-xs font-black text-indigo-200 uppercase italic">Adjacent threat proximity indicators</h4>
                  </div>
                  <p className="text-[11px] text-indigo-300 leading-relaxed">
                    When you click an empty tile, it unveils either a blank spacer or a <strong>numeric value</strong>. That number tells you exactly how many threat mines exist in the 8 adjacent surrounding squares.
                  </p>
                  <div className="flex justify-center py-2">
                    <div className="grid grid-cols-3 gap-1">
                      <div className="w-7 h-7 bg-indigo-900/10 border border-indigo-800 rounded-lg flex items-center justify-center text-[10px] text-indigo-400">?</div>
                      <div className="w-7 h-7 bg-indigo-900/10 border border-indigo-800 rounded-lg flex items-center justify-center text-[10px] text-indigo-400">?</div>
                      <div className="w-7 h-7 bg-indigo-900/10 border border-indigo-800 rounded-lg flex items-center justify-center text-[10px] text-indigo-400">?</div>
                      <div className="w-7 h-7 bg-indigo-900/10 border border-indigo-800 rounded-lg flex items-center justify-center text-[10px] text-indigo-400">?</div>
                      <div className="w-7 h-7 bg-indigo-950/70 border border-indigo-800 rounded-lg flex items-center justify-center text-xs font-black text-cyan-400">1</div>
                      <div className="w-7 h-7 bg-indigo-900/10 border border-indigo-800 rounded-lg flex items-center justify-center text-[10px] text-indigo-400">?</div>
                      <div className="w-7 h-7 bg-indigo-900/10 border border-indigo-800 rounded-lg flex items-center justify-center text-[10px] text-indigo-400">?</div>
                      <div className="w-7 h-7 bg-indigo-900/10 border border-indigo-800 rounded-lg flex items-center justify-center text-[10px] text-indigo-400 font-bold text-rose-500">💥</div>
                      <div className="w-7 h-7 bg-indigo-900/10 border border-indigo-800 rounded-lg flex items-center justify-center text-[10px] text-indigo-400">?</div>
                    </div>
                  </div>
                  <span className="text-[9px] text-indigo-400 block text-center uppercase italic">The center is 1, meaning exactly 1 of its neighbors contains a mine!</span>
                </div>

                {/* Rule 2: Flagging suspected coordinates */}
                <div className="p-4 bg-indigo-950/15 border border-indigo-900 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-fuchsia-500/20 text-fuchsia-300 font-bold flex items-center justify-center text-xs font-sans">
                      2
                    </div>
                    <h4 className="text-xs font-black text-fuchsia-300 uppercase italic">Lock Down Security Flags</h4>
                  </div>
                  <p className="text-[11px] text-indigo-300 leading-relaxed">
                    Once you determine a cell definitely contains a mine based on logic, <strong>Right-click</strong> on desktop, or toggle <strong>Flagging Mode</strong> on mobile, to put a security flag on it. This blocks clicks to prevent accidental explosions.
                  </p>
                  <div className="flex justify-center items-center gap-4 py-2 text-center">
                    <div className="bg-indigo-950/50 p-2 border border-indigo-800 rounded-xl flex items-center gap-1.5">
                      <MousePointerClick className="w-4 h-4 text-indigo-400" />
                      <span className="text-[10px] text-indigo-200">Sweep Click</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-indigo-500" />
                    <div className="bg-fuchsia-950/40 p-2 border border-fuchsia-800 rounded-xl flex items-center gap-1.5">
                      <Flag className="w-4 h-4 text-fuchsia-400 animate-pulse" />
                      <span className="text-[10px] text-fuchsia-300">Flag Secure</span>
                    </div>
                  </div>
                  <span className="text-[9px] text-indigo-400 block text-center uppercase italic">Flagging coordinates decreases your active Threat count!</span>
                </div>

                {/* Rule 3: The Rapid Chording Sweep */}
                <div className="p-4 bg-indigo-950/15 border border-indigo-900 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-xs font-sans">
                      ⚡
                    </div>
                    <h4 className="text-xs font-black text-emerald-400 uppercase italic">Pro Command: The Chording Action</h4>
                  </div>
                  <p className="text-[11px] text-indigo-300 leading-relaxed">
                    If an uncovered number tile has exactly the same number of flags adjacent to it as its value, <strong>click that number tile</strong>. The system instantly sweeps all remaining non-flagged adjacent cells! This speeds up sector clearing 3x.
                  </p>
                </div>

                {/* Rule 4: Critical AI Assist Intel */}
                <div className="p-4 bg-indigo-950/15 border border-indigo-900 rounded-2xl space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center text-xs font-sans">
                      🤖
                    </div>
                    <h4 className="text-xs font-black text-amber-400 uppercase italic">The AI Deepmind Strategist</h4>
                  </div>
                  <p className="text-[11px] text-indigo-300 leading-relaxed">
                    Stuck? Unsure whether to guess? Request an AI Strategic scan. The system uses a multi-tiered solver to find either a mathematically safe tile or locate a hidden mine. Use sparingly, as you have limited assist charges!
                  </p>
                </div>

              </div>

              {/* Action Button to play */}
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab("PLAYGROUND")}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-black font-sans uppercase text-xs italic tracking-wider rounded-xl transition flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/20"
                >
                  <Gamepad2 className="w-4 h-4" />
                  Try practice sandbox range
                </button>
              </div>

            </motion.div>
          )}

          {/* 2. EXPLANATORY TUTORIAL VIDEO CLASS */}
          {activeTab === "VIDEO" && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {/* Educational message & external backup links */}
              <div className="p-4 bg-indigo-950/30 border border-indigo-900 rounded-xl text-center space-y-2">
                <span className="text-[10px] text-indigo-400 font-mono block uppercase tracking-widest mb-1">EDUCATIONAL REFUGE STREAM</span>
                <h4 className="text-sm font-black text-white uppercase italic tracking-tight">How to Play Minesweeper (Quick Academy)</h4>
                <p className="text-[11px] text-indigo-300 font-sans leading-relaxed">
                  Watch this quick 3-minute tutorial that visually explains how to spot mines like an expert. 
                  <br />
                  <span className="text-amber-400 font-bold">⚠️ Embedded blocks active?</span> If the iframe stream doesn't authorize below:
                </p>
                <div className="pt-1">
                  <a
                    href={`https://www.youtube.com/watch?v=${TUTORIAL_VIDEO_ID}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 hover:text-white rounded-lg border border-rose-500/30 text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-rose-300" />
                    Open Video Lesson in New Tab
                  </a>
                </div>
              </div>

              {/* Responsive Video Frame (privacy-friendly nocookie domain) */}
              <div className="relative w-full aspect-video rounded-2xl bg-indigo-950 border border-indigo-800 overflow-hidden shadow-2xl">
                <iframe
                  className="absolute inset-0 w-full h-full"
                  src={`https://www.youtube-nocookie.com/embed/${TUTORIAL_VIDEO_ID}?rel=0&modestbranding=1`}
                  title="How to Play Minesweeper"
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                ></iframe>
              </div>

              <div className="p-3 bg-indigo-950/10 border border-indigo-900/50 rounded-xl flex items-center justify-between text-[11px] text-indigo-300">
                <span>⚡ Beginner tutorial — rules, numbers, flags &amp; logic</span>
                <span className="text-xs font-mono font-bold">Watch on YouTube</span>
              </div>
            </motion.div>
          )}

          {/* 3. SIMULATION RANGE (SANDBOX PLAYGROUND) */}
          {activeTab === "PLAYGROUND" && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5 flex flex-col items-center text-center"
            >
              <div className="max-w-md space-y-1.5">
                <h4 className="text-xs font-black text-indigo-200 uppercase tracking-widest italic">3x3 RANGE TACTICAL GRID</h4>
                <p className="text-[11px] text-indigo-300 leading-relaxed font-sans">
                  The target is simple. Exactly <strong>1 mine</strong> is buried in this 3x3 sector. Solve the layout safely! Click to reveal, or toggle Flagging to lock down.
                </p>
              </div>

              {/* Sandbox controls */}
              <div className="flex gap-2.5 p-1 bg-indigo-950 border border-indigo-800 rounded-xl w-full max-w-sm justify-center">
                <button
                  type="button"
                  onClick={() => setSandboxTool("REVEAL")}
                  className={`px-3 py-1.5 text-[10px] font-black uppercase rounded-lg cursor-pointer transition flex items-center gap-1 ${
                    sandboxTool === "REVEAL" ? "bg-cyan-500 text-black italic font-black" : "text-indigo-400 hover:text-white"
                  }`}
                >
                  <MousePointerClick className="w-3.5 h-3.5" />
                  Reveal (Sweep)
                </button>
                <button
                  type="button"
                  onClick={() => setSandboxTool("FLAG")}
                  className={`px-3 py-1.5 text-[10px] font-black uppercase rounded-lg cursor-pointer transition flex items-center gap-1 ${
                    sandboxTool === "FLAG" ? "bg-fuchsia-600 text-white italic font-black" : "text-indigo-400 hover:text-white"
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  Flag Threat
                </button>
              </div>

              {/* Sandbox Board Container */}
              <div className="relative p-5 bg-indigo-950/50 border border-indigo-900 rounded-3xl select-none">
                
                {/* Board Rows */}
                <div className="space-y-1.5">
                  {sandboxGrid.map((rowArr, ri) => (
                    <div key={ri} className="flex gap-1.5">
                      {rowArr.map((cell, ci) => {
                        let btnClass = "w-11 h-11 rounded-lg flex items-center justify-center text-xs font-black font-mono select-none cursor-pointer border transition-all duration-150 ";
                        let label: React.ReactNode = "";

                        if (cell.isRevealed) {
                          if (cell.mine) {
                            btnClass += "bg-rose-950/80 border-rose-500 text-rose-400";
                            label = <Flame className="w-4 h-4 text-rose-500 animate-bounce" />;
                          } else {
                            btnClass += "bg-indigo-900/30 border-indigo-800 text-cyan-400";
                            label = cell.count > 0 ? cell.count : "";
                          }
                        } else {
                          btnClass += "bg-indigo-950 border-indigo-800 hover:bg-indigo-900/40 text-transparent";
                          if (cell.isFlagged) {
                            label = <Flag className="w-3.5 h-3.5 text-fuchsia-400 animate-pulse" />;
                          }
                        }

                        return (
                          <button
                            key={ci}
                            type="button"
                            onClick={() => handleSandboxCellClick(ri, ci)}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              handleSandboxCellClick(ri, ci, "right");
                            }}
                            className={btnClass}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>

                {/* Overlay results overlay */}
                <AnimatePresence>
                  {sandboxStatus !== "PLAYING" && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="absolute inset-0 bg-[#070513]/90 rounded-3xl flex flex-col items-center justify-center p-4 space-y-3 border border-indigo-800"
                    >
                      {sandboxStatus === "WON" ? (
                        <>
                          <CheckCircle className="w-8 h-8 text-emerald-400 animate-bounce" />
                          <h5 className="text-xs font-black uppercase text-white font-mono italic tracking-wide">PRACTICE RUN COMPLETED</h5>
                          <p className="text-[10px] text-indigo-300 max-w-xs font-sans">
                            Outstanding sweep logic! You solved the sector without detonating the payload.
                          </p>
                        </>
                      ) : (
                        <>
                          <Flame className="w-8 h-8 text-rose-500 animate-bounce" />
                          <h5 className="text-xs font-black uppercase text-rose-400 font-mono italic tracking-wide">BOOM! BLAST DISCHARGE</h5>
                          <p className="text-[10px] text-indigo-300 max-w-xs font-sans">
                            Oh no! You touched the mine. Hit retry range to secure the coordinate sector successfully.
                          </p>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={resetSandbox}
                        className="px-4 py-1.5 bg-indigo-900 hover:bg-indigo-800 text-indigo-200 border border-indigo-800 rounded-lg text-[9px] font-black uppercase italic cursor-pointer transition"
                      >
                        Retry Practice Range
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="text-[10px] text-indigo-400 max-w-md leading-relaxed font-sans italic">
                💡 Tip: Each number tile (like &quot;1&quot;) indicates that exactly 1 of the adjacent surrounding tiles holds a mine.
              </div>

            </motion.div>
          )}

        </div>

        {/* Modal Footer Controls */}
        <div className="pt-4 border-t border-indigo-950 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 bg-indigo-950 font-sans hover:bg-indigo-900 text-indigo-300 hover:text-white border border-indigo-800 uppercase text-xs font-black tracking-wider rounded-xl transition cursor-pointer italic"
          >
            Acknowledge Directives
          </button>
        </div>

      </motion.div>
    </div>
  );
}
