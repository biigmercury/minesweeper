/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import {
  Play,
  Clock,
  Flag,
  Flame,
  Zap,
  Info,
  RefreshCw,
  Award,
  Compass,
  Cpu,
  Tv,
  Landmark,
  User,
  Shield,
  HelpCircle,
  Volume2,
  VolumeX,
  Sparkles,
  Search,
  CheckCircle,
  Skull,
  MousePointerClick
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { Difficulty, Theme, CellState, GameState, MinesweeperStats, CustomConfig } from "./types";
import { ThemeSelector } from "./components/ThemeSelector";
import { Leaderboard, loadStats, saveStats } from "./components/Leaderboard";
import { InteractiveHelp } from "./components/InteractiveHelp";
import { InstructionCodex } from "./components/InstructionCodex";
import { getBriefing, getHintNarration, getDebrief } from "./narrative";
import { sfx } from "./audio";

// Small artificial delay so the "synthesizing / scanning" animations stay visible
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Thematic words bank for generating unique coordinate titles
const COORD_THEME_WORDS = {
  CYBER: ["System Router", "Mainframe Cache", "Security Core", "Fiber Relay", "Admin Gateway", "Database Vault", "Debug Port", "Override Junction", "Proxy Host", "Telemetry Array", "Thermal Fan", "Power Grid"],
  ABYSS: ["Seismic Valve", "Sonar Transducer", "Acoustic Hydrophone", "Thermal Vent", "Hull Hydro-conduit", "Ballast Regulator", "Atmospheric Scrubber", "Pressure Manometer", "Magnetic Compass", "Steering Rudder", "Battery Bank", "Bilge Valve"],
  PHARAOH: ["Granite Sarcophagus", "Mercury Altar", "Scarab Pedestal", "Amulet Chamber", "Anubis Relic", "Clay Papyrus Jar", "Hieroglyph Slab", "Lapis Lazuli Vault", "Pharaoh Seal", "Brazier Stand", "Canopic Jar", "Royal Corridor"],
  ARCADE: ["8-Bit Sprite", "Vaporwave Synth", "Silicon Glitch", "Raster Bitmap", "Cathode Scanline", "Pixel Memory", "Joystick Relay", "Atari Port", "Synth-bass Osc", "CRT Screen", "Cabinet ROM", "Vectrex Vector"]
};

// Standard presets for classic Minesweeper difficulties
const DIFFICULTY_PRESETS = {
  BEGINNER: { rows: 9, cols: 9, mines: 10 },
  INTERMEDIATE: { rows: 16, cols: 16, mines: 40 },
  EXPERT: { rows: 16, cols: 30, mines: 99 },
  CUSTOM: { rows: 12, cols: 12, mines: 18 }
};

export default function App() {
  // Configurations states
  const [playerName, setPlayerName] = useState<string>("Sovereign Agent");
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>("BEGINNER");
  const [selectedTheme, setSelectedTheme] = useState<Theme>("CYBER");
  const [customConfig, setCustomConfig] = useState<CustomConfig>({ rows: 12, cols: 12, mines: 18 });
  const [statsTrigger, setStatsTrigger] = useState<number>(0);

  // Play controls
  const [grid, setGrid] = useState<CellState[][]>([]);
  const [isFirstClick, setIsFirstClick] = useState<boolean>(true);
  const [timer, setTimer] = useState<number>(0);
  const [phase, setPhase] = useState<"CONFIG" | "PLAYING" | "VICTORY" | "DEFEAT">("CONFIG");
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [interactionMode, setInteractionMode] = useState<"REVEAL" | "FLAG">("REVEAL"); // mobile optimization selector
  const [gridScale, setGridScale] = useState<number>(1.0); // optional user zoom multiplier
  const [manualModalOpen, setManualModalOpen] = useState<boolean>(false);

  // Auto-fit board sizing: measure the board panel and compute a base cell size
  // so the entire grid fits the available width (no horizontal scroll by default,
  // including on mobile). The grid-size slider acts as an optional zoom on top.
  const boardWrapRef = useRef<HTMLDivElement>(null);
  const [fitCellSize, setFitCellSize] = useState<number>(34);
  const boardCols = grid[0]?.length ?? 0;

  useEffect(() => {
    const el = boardWrapRef.current;
    if (!el || boardCols === 0) return;

    const computeFit = () => {
      const small = window.innerWidth < 640;
      // Horizontal space consumed by panel padding, the row-label column, and gaps
      const outerPad = small ? 8 : 24; // panel p-2 / sm:p-6
      const innerPad = small ? 4 : 8;  // wrapper p-1 / sm:p-2
      const rowLabel = small ? 22 : 32; // row label width + right margin
      const labelGap = small ? 4 : 6;   // gap between label and cells
      const cellGap = small ? 4 : 6;    // gap-1 / sm:gap-1.5 between cells
      const maxCell = selectedDifficulty === "BEGINNER" ? 46 : 40;

      const usable =
        el.clientWidth - outerPad * 2 - innerPad * 2 - rowLabel - labelGap - (boardCols - 1) * cellGap;
      const raw = Math.floor(usable / boardCols);
      setFitCellSize(Math.max(16, Math.min(maxCell, raw)));
    };

    computeFit();
    const ro = new ResizeObserver(computeFit);
    ro.observe(el);
    window.addEventListener("resize", computeFit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", computeFit);
    };
  }, [boardCols, selectedDifficulty]);

  // Log counts
  const [clickCount, setClickCount] = useState<number>(0);

  // AI Assistant trackers
  const [aiHintsRemaining, setAiHintsRemaining] = useState<number>(2);
  const [aiHintText, setAiHintText] = useState<string | null>(null);
  const [boardBrief, setBoardBrief] = useState<string>("");
  const [debriefText, setDebriefText] = useState<string | null>(null);
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [isLoadingMain, setIsLoadingMain] = useState<boolean>(false);

  // Interval Ref
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // SFX utility with local mute check
  const playSound = (type: "click" | "flag" | "reveal" | "explosion" | "win", count = 0) => {
    if (isMuted) return;
    if (type === "click") sfx.playClick();
    if (type === "flag") sfx.playFlag();
    if (type === "reveal") sfx.playReveal(count);
    if (type === "explosion") sfx.playExplosion();
    if (type === "win") sfx.playWinFanfare();
  };

  // Safe timer disposal
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, []);

  // Set up timer increments
  useEffect(() => {
    if (phase === "PLAYING") {
      timerIntervalRef.current = setInterval(() => {
        setTimer((prev) => {
          if (prev >= 999) return 999;
          return prev + 1;
        });
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [phase]);

  // Generate blank grid for preliminary presentation
  const generateBlankGrid = (rows: number, cols: number): CellState[][] => {
    const list: CellState[][] = [];
    const prefixes = COORD_THEME_WORDS[selectedTheme];
    
    for (let r = 0; r < rows; r++) {
      const rowList: CellState[] = [];
      for (let c = 0; c < cols; c++) {
        const letter = String.fromCharCode(65 + c);
        const namePrefix = prefixes[(r + c) % prefixes.length];
        
        rowList.push({
          row: r,
          col: c,
          isMine: false,
          isRevealed: false,
          isFlagged: false,
          neighborMines: 0,
          name: `${namePrefix} [${letter}${r + 1}]`
        });
      }
      list.push(rowList);
    }
    return list;
  };

  // Launch initial game briefing and fetch AI theme guidelines
  const handleLaunchInfiltration = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoadingMain(true);
    setAiHintText(null);
    setDebriefText(null);
    setAiHintsRemaining(2);
    setTimer(0);
    setClickCount(0);
    setIsFirstClick(true);
    setInteractionMode("REVEAL");

    const dimensions = DIFFICULTY_PRESETS[selectedDifficulty];
    const rows = selectedDifficulty === "CUSTOM" ? customConfig.rows : dimensions.rows;
    const cols = selectedDifficulty === "CUSTOM" ? customConfig.cols : dimensions.cols;

    // Build initial blank board
    const initialGrid = generateBlankGrid(rows, cols);
    setGrid(initialGrid);

    // Locally generated mission briefing (brief delay keeps the launch animation visible)
    await delay(550);
    setBoardBrief(getBriefing(selectedTheme));
    setIsLoadingMain(false);
    setPhase("PLAYING");
  };

  // Safe-click Mines Generation: Triggered only upon first left click
  const placeMinesAndBuildValues = (firstRow: number, firstCol: number, currentGrid: CellState[][]) => {
    const totalRows = currentGrid.length;
    const totalCols = currentGrid[0].length;
    const dimensions = DIFFICULTY_PRESETS[selectedDifficulty];
    const targetMines = selectedDifficulty === "CUSTOM" ? customConfig.mines : dimensions.mines;

    // Collect all valid locations except the coordinate clicked and its 8 surrounding neighbors (if grid is large enough)
    const validPositions: { r: number; c: number }[] = [];
    for (let r = 0; r < totalRows; r++) {
      for (let c = 0; c < totalCols; c++) {
        const isSelfOrNeighbor = Math.abs(r - firstRow) <= 1 && Math.abs(c - firstCol) <= 1;
        
        // If grid is too small (e.g. beginner/custom with high density), only protect the exact clicked cell
        if (totalRows * totalCols - 9 < targetMines) {
          if (r !== firstRow || c !== firstCol) {
            validPositions.push({ r, c });
          }
        } else {
          if (!isSelfOrNeighbor) {
            validPositions.push({ r, c });
          }
        }
      }
    }

    // Shuffle and pick top unique positions for mines
    const shuffled = [...validPositions];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const selectedMinesPositions = shuffled.slice(0, targetMines);
    
    // Create deep copy copy list
    const finalGrid = currentGrid.map((row) =>
      row.map((cell) => ({ ...cell, isMine: false, neighborMines: 0 }))
    );

    // Apply mines
    selectedMinesPositions.forEach((pos) => {
      finalGrid[pos.r][pos.c].isMine = true;
    });

    // Compute surrounding neighbor mine values
    for (let r = 0; r < totalRows; r++) {
      for (let c = 0; c < totalCols; c++) {
        if (finalGrid[r][c].isMine) continue;
        
        // Check 3x3 surrounding neighbors
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < totalRows && nc >= 0 && nc < totalCols) {
              if (finalGrid[nr][nc].isMine) count++;
            }
          }
        }
        finalGrid[r][c].neighborMines = count;
      }
    }

    setIsFirstClick(false);
    return finalGrid;
  };

  // Perform full visual cascade reveal of blank blocks (0 surrounding mines)
  const revealCellAndCascade = (startR: number, startC: number, currentGrid: CellState[][]) => {
    const totalRows = currentGrid.length;
    const totalCols = currentGrid[0].length;
    
    // Create helper copy dictionary
    const nextGrid = currentGrid.map((row) => row.map((cell) => ({ ...cell })));
    
    const revealQueue: { r: number; c: number }[] = [{ r: startR, c: startC }];
    const visited = new Set<string>();
    visited.add(`${startR},${startC}`);

    while (revealQueue.length > 0) {
      const { r, c } = revealQueue.shift()!;
      const cell = nextGrid[r][c];
      
      if (cell.isFlagged) continue;
      cell.isRevealed = true;

      // If the cell has NO neighbor mines, recursively disclose all its surrounding unrevealed neighbors
      if (cell.neighborMines === 0 && !cell.isMine) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < totalRows && nc >= 0 && nc < totalCols) {
              const neighbor = nextGrid[nr][nc];
              if (!neighbor.isRevealed && !neighbor.isFlagged && !visited.has(`${nr},${nc}`)) {
                visited.add(`${nr},${nc}`);
                revealQueue.push({ r: nr, c: nc });
              }
            }
          }
        }
      }
    }
    return nextGrid;
  };

  // Left mouse clicks: Revealing cell or flagging (if mobile flagging mode active)
  const handleCellLeftClick = (r: number, c: number) => {
    if (phase !== "PLAYING") return;

    const cell = grid[r][c];
    if (cell.isRevealed) {
      // Direct pass-through click to handle Chording (Quick reveal surrounding neighbors when flags match)
      handleCellChordingClick(r, c);
      return;
    }

    // Toggle Flag instead if flag-only mode is active
    if (interactionMode === "FLAG") {
      handleCellRightClick(r, c);
      return;
    }

    if (cell.isFlagged) return;

    let targetGrid = grid;
    setClickCount((prev) => prev + 1);

    // Safety-first placement on first click
    if (isFirstClick) {
      targetGrid = placeMinesAndBuildValues(r, c, grid);
    }

    const clickedCell = targetGrid[r][c];

    // Case 1: Explosion on Mine trigger
    if (clickedCell.isMine) {
      playSound("explosion");
      handleGameOverLoss(r, c, targetGrid);
      return;
    }

    // Case 2: Deep sweep cascade recursion
    const updatedGrid = revealCellAndCascade(r, c, targetGrid);
    setGrid(updatedGrid);
    playSound("reveal", clickedCell.neighborMines);

    // Verify win criteria
    checkWinCondition(updatedGrid);
  };

  // Toggle Red Flags on cells (right click / manual flagging mode)
  const handleCellRightClick = (r: number, c: number, e?: React.MouseEvent) => {
    if (e) e.preventDefault(); // prevent native menu
    if (phase !== "PLAYING") return;

    const cell = grid[r][c];
    if (cell.isRevealed) return;

    const nextGrid = grid.map((row) =>
      row.map((item) => {
        if (item.row === r && item.col === c) {
          return { ...item, isFlagged: !item.isFlagged };
        }
        return item;
      })
    );

    playSound("flag");
    setGrid(nextGrid);
  };

  // Advanced veteran function: Chording Sweep Double-Clicks
  const handleCellChordingClick = (r: number, c: number) => {
    const cell = grid[r][c];
    if (!cell.isRevealed || cell.neighborMines === 0) return;

    const totalRows = grid.length;
    const totalCols = grid[0].length;

    // Count flags surrounding this cell
    let flaggedCount = 0;
    const unrevealedNeighbors: { r: number; c: number }[] = [];

    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= 0 && nr < totalRows && nc >= 0 && nc < totalCols) {
          const neighbor = grid[nr][nc];
          if (!neighbor.isRevealed) {
            unrevealedNeighbors.push({ r: nr, c: nc });
            if (neighbor.isFlagged) flaggedCount++;
          }
        }
      }
    }

    // If flagged neighbors count meets the exact indicator value, auto-reveal all unflagged covered neighbors
    if (flaggedCount === cell.neighborMines) {
      let targetGrid = grid;
      let hitMine = false;
      let mineRow = -1;
      let mineCol = -1;

      // Identify if any safe cells being auto-opened harbor mines
      for (const pos of unrevealedNeighbors) {
        const targetNeighbor = targetGrid[pos.r][pos.c];
        if (!targetNeighbor.isFlagged && targetNeighbor.isMine) {
          hitMine = true;
          mineRow = pos.r;
          mineCol = pos.c;
          break;
        }
      }

      if (hitMine) {
        playSound("explosion");
        handleGameOverLoss(mineRow, mineCol, targetGrid);
        return;
      }

      // Sweep and cascade disclose all safely opening neighbors
      let updatedGrid = [...targetGrid.map(row => row.map(item => ({ ...item })))];
      for (const pos of unrevealedNeighbors) {
        const targetNeighbor = updatedGrid[pos.r][pos.c];
        if (!targetNeighbor.isFlagged && !targetNeighbor.isRevealed) {
          updatedGrid = revealCellAndCascade(pos.r, pos.c, updatedGrid);
        }
      }

      setClickCount((prev) => prev + 1);
      setGrid(updatedGrid);
      playSound("reveal", cell.neighborMines);
      checkWinCondition(updatedGrid);
    }
  };

  // Evaluate victory requirements: all safe blocks opened, zero mines triggered
  const checkWinCondition = (currentGrid: CellState[][]) => {
    let allSafeOpened = true;
    for (const row of currentGrid) {
      for (const cell of row) {
        if (!cell.isMine && !cell.isRevealed) {
          allSafeOpened = false;
          break;
        }
      }
    }

    if (allSafeOpened) {
      handleGameOverWin(currentGrid);
    }
  };

  // WIN: Execute victory, flag remaining mines, register stats, debrief via Gemini
  const handleGameOverWin = async (currentGrid: CellState[][]) => {
    setPhase("VICTORY");
    playSound("win");

    // Automatically flag all remaining mines as clear visual feedback
    const finalGrid = currentGrid.map((row) =>
      row.map((cell) => {
        if (cell.isMine) {
          return { ...cell, isFlagged: true };
        }
        return cell;
      })
    );
    setGrid(finalGrid);

    // Save statistics scorecards
    const stats = loadStats();
    stats.gamesPlayed += 1;
    stats.gamesWon += 1;
    stats.winStreak += 1;

    // Track best records for preset difficulties
    if (selectedDifficulty !== "CUSTOM") {
      const records = stats.bestTimes;
      const currentBest = records[selectedDifficulty];
      if (currentBest === null || timer < currentBest) {
        records[selectedDifficulty] = timer;
      }
    }

    saveStats(stats);
    setStatsTrigger((prev) => prev + 1); // trigger stats load reload in component

    // AI Debriefing post-game launch
    fetchGameDebrief("VICTORY", finalGrid);
  };

  // LOSS: Disclose all correct mine topologies and false flags
  const handleGameOverLoss = (explodedRow: number, explodedCol: number, currentGrid: CellState[][]) => {
    setPhase("DEFEAT");

    const finalGrid = currentGrid.map((row) =>
      row.map((cell) => {
        // Exploded cell gets fully exposed as target mine
        if (cell.row === explodedRow && cell.col === explodedCol) {
          return { ...cell, isRevealed: true };
        }
        // Force reveal other mines so players can see outline
        if (cell.isMine) {
          return { ...cell, isRevealed: true };
        }
        return cell;
      })
    );
    setGrid(finalGrid);

    // Save statistics scorecards
    const stats = loadStats();
    stats.gamesPlayed += 1;
    stats.winStreak = 0; // break score streak
    saveStats(stats);
    setStatsTrigger((prev) => prev + 1);

    fetchGameDebrief("DEFEAT", finalGrid);
  };

  // Generate the post-game commander debrief locally
  const fetchGameDebrief = async (outcome: "VICTORY" | "DEFEAT", finalGrid: CellState[][]) => {
    const totalCells = finalGrid.length * finalGrid[0].length;
    const presetMines = DIFFICULTY_PRESETS[selectedDifficulty];
    const totalMines = selectedDifficulty === "CUSTOM" ? customConfig.mines : presetMines.mines;

    // Brief delay so the "analyzing grid metrics" loading state is visible
    await delay(700);
    setDebriefText(
      getDebrief({
        theme: selectedTheme,
        outcome,
        difficulty: selectedDifficulty,
        time: timer,
        clicks: clickCount,
        cellsTotal: totalCells,
        minesTotal: totalMines
      })
    );
  };

  // Deterministically scan for the optimal safest hint cell or guaranteed mine cell
  const getOptimalHintCoordinate = (currentGrid: CellState[][]) => {
    const totalRows = currentGrid.length;
    if (totalRows === 0) return null;
    const totalCols = currentGrid[0].length;
    
    // 1. Look for Logical Safe Cells (revealed cell whose surrounding flag count matches its value)
    for (let r = 0; r < totalRows; r++) {
      for (let c = 0; c < totalCols; c++) {
        const cell = currentGrid[r][c];
        if (cell.isRevealed && cell.neighborMines > 0) {
          const unrevealedNeighbors: CellState[] = [];
          let flaggedCount = 0;
          
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < totalRows && nc >= 0 && nc < totalCols) {
                const neighbor = currentGrid[nr][nc];
                if (!neighbor.isRevealed) {
                  unrevealedNeighbors.push(neighbor);
                  if (neighbor.isFlagged) flaggedCount++;
                }
              }
            }
          }
          
          if (flaggedCount === cell.neighborMines) {
            const safeTarget = unrevealedNeighbors.find(n => !n.isFlagged);
            if (safeTarget) {
              return {
                row: safeTarget.row,
                col: safeTarget.col,
                name: safeTarget.name,
                isMine: false
              };
            }
          }
        }
      }
    }

    // 2. Look for Logical Mine Cells (revealed cell whose surrounding unrevealed cell count matches its value)
    for (let r = 0; r < totalRows; r++) {
      for (let c = 0; c < totalCols; c++) {
        const cell = currentGrid[r][c];
        if (cell.isRevealed && cell.neighborMines > 0) {
          const unrevealedNeighbors: CellState[] = [];
          
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < totalRows && nc >= 0 && nc < totalCols) {
                const neighbor = currentGrid[nr][nc];
                if (!neighbor.isRevealed) {
                  unrevealedNeighbors.push(neighbor);
                }
              }
            }
          }
          
          if (unrevealedNeighbors.length === cell.neighborMines) {
            const mineTarget = unrevealedNeighbors.find(n => !n.isFlagged);
            if (mineTarget) {
              return {
                row: mineTarget.row,
                col: mineTarget.col,
                name: mineTarget.name,
                isMine: true
              };
            }
          }
        }
      }
    }

    // 3. Fallback: Select any random safe tile that is covered and unflagged
    const safeOptions: CellState[] = [];
    const mineOptions: CellState[] = [];
    
    for (let r = 0; r < totalRows; r++) {
      for (let c = 0; c < totalCols; c++) {
        const cell = currentGrid[r][c];
        if (!cell.isRevealed && !cell.isFlagged) {
          if (!cell.isMine) {
            safeOptions.push(cell);
          } else {
            mineOptions.push(cell);
          }
        }
      }
    }

    if (safeOptions.length > 0) {
      const lucky = safeOptions[Math.floor(Math.random() * safeOptions.length)];
      return {
        row: lucky.row,
        col: lucky.col,
        name: lucky.name,
        isMine: false
      };
    }

    if (mineOptions.length > 0) {
      const luckyMine = mineOptions[Math.floor(Math.random() * mineOptions.length)];
      return {
        row: luckyMine.row,
        col: luckyMine.col,
        name: luckyMine.name,
        isMine: true
      };
    }

    return null;
  };

  // Compute and request AI strategic analysis scan (anti-hallucination layout solver)
  const handleAIHintScanRequest = async () => {
    if (aiHintsRemaining <= 0 || phase !== "PLAYING" || isThinking) return;

    setIsThinking(true);
    playSound("click");

    // Deterministically scan safety/hazard coordinate
    const targetHint = getOptimalHintCoordinate(grid);

    if (!targetHint) {
      setAiHintText("My tactical scanner has swept the entire sector matrix but cannot detect any unsolved blocks. You have cleared all solvable coordinates, agent!");
      setIsThinking(false);
      return;
    }

    // Brief delay so the "dilating spectrum" scanning animation is visible
    await delay(650);

    setAiHintText(
      getHintNarration({
        theme: selectedTheme,
        row: targetHint.row,
        col: targetHint.col,
        name: targetHint.name,
        isMine: targetHint.isMine
      })
    );
    setAiHintsRemaining((prev) => prev - 1);

    // Temporarily highlight the suggested cell tile on the board (flash it in gold)
    const cellHighlightKey = `tile-${targetHint.row}-${targetHint.col}`;
    const targetBtn = document.getElementById(cellHighlightKey);
    if (targetBtn) {
      targetBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
      targetBtn.classList.add("animate-ping", "border-amber-400", "shadow-[0_0_15px_rgba(245,158,11,0.5)]");
      setTimeout(() => {
        targetBtn.classList.remove("animate-ping", "border-amber-400", "shadow-[0_0_15px_rgba(245,158,11,0.5)]");
      }, 1200);
    }

    setIsThinking(false);
  };

  // Count remaining mines display
  const totalGridMines = selectedDifficulty === "CUSTOM"
    ? customConfig.mines
    : DIFFICULTY_PRESETS[selectedDifficulty].mines;

  const currentFlagsCount = grid.reduce(
    (count, row) => count + row.filter((cell) => cell.isFlagged).length,
    0
  );
  const displayMinesCount = Math.max(0, totalGridMines - currentFlagsCount);

  // Determine current active colors based on environment theme selection
  const getThemeAestheticColor = () => {
    if (selectedTheme === "ABYSS") return {
      primary: "text-cyan-400 border-cyan-800 bg-cyan-900/10",
      accent: "text-cyan-400",
      buttonActive: "bg-cyan-500 hover:bg-cyan-600 text-[#020d1f]",
      cellRevealText: ["text-cyan-600", "text-cyan-400", "text-teal-400", "text-cyan-200", "text-teal-200", "text-white", "text-white", "text-white"],
      cellCovered: "bg-[#020e26] border-cyan-950/60 text-cyan-500 hover:bg-[#031535]",
      cellHoverGlow: "rgba(6, 182, 212, 0.15)",
      headerGlow: "from-cyan-500 via-teal-500 to-transparent",
      textTheme: "text-cyan-300"
    };
    if (selectedTheme === "PHARAOH") return {
      primary: "text-amber-400 border-amber-800 bg-amber-900/10",
      accent: "text-amber-400",
      buttonActive: "bg-amber-500 hover:bg-amber-600 text-[#150e05]",
      cellRevealText: ["text-amber-600", "text-amber-500", "text-orange-400", "text-yellow-400", "text-yellow-200", "text-white", "text-white", "text-white"],
      cellCovered: "bg-[#160e07] border-amber-950/60 text-amber-500 hover:bg-[#23150b]",
      cellHoverGlow: "rgba(245, 158, 11, 0.15)",
      headerGlow: "from-amber-500 via-orange-500 to-transparent",
      textTheme: "text-amber-300"
    };
    if (selectedTheme === "ARCADE") return {
      primary: "text-rose-400 border-rose-800 bg-rose-900/10",
      accent: "text-rose-400",
      buttonActive: "bg-rose-500 hover:bg-rose-600 text-[#1b0521]",
      cellRevealText: ["text-rose-500", "text-pink-400", "text-purple-400", "text-rose-300", "text-pink-200", "text-white", "text-white", "text-white"],
      cellCovered: "bg-[#180421] border-rose-950/60 text-rose-500 hover:bg-[#2a073a]",
      cellHoverGlow: "rgba(244, 63, 94, 0.15)",
      headerGlow: "from-rose-500 via-pink-500 to-transparent",
      textTheme: "text-rose-300"
    };
    // Default: Cyber Overdrive
    return {
      primary: "text-fuchsia-400 border-indigo-800 bg-indigo-900/10",
      accent: "text-fuchsia-400",
      buttonActive: "bg-linear-to-r from-fuchsia-500 to-purple-600 hover:from-fuchsia-600 hover:to-purple-700 text-white",
      cellRevealText: ["text-fuchsia-500", "text-purple-400", "text-emerald-400", "text-yellow-400", "text-cyan-400", "text-white", "text-white", "text-white"],
      cellCovered: "bg-[#060814] border-indigo-950/60 text-indigo-400 hover:bg-[#0c0f26]",
      cellHoverGlow: "rgba(217, 70, 239, 0.15)",
      headerGlow: "from-fuchsia-500 via-indigo-500 to-transparent",
      textTheme: "text-indigo-300"
    };
  };

  const styleSet = getThemeAestheticColor();

  return (
    <div className="min-h-screen text-slate-100 flex flex-col justify-between selection:bg-fuchsia-500 selection:text-white">
      
      {/* 1. APP NAVBAR HEADER */}
      <header className="border-b border-indigo-950/40 bg-indigo-950/15 py-2.5 px-4 md:py-4 md:px-12 flex justify-between items-center z-10">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="p-1.5 sm:p-2.5 bg-indigo-950/60 border border-indigo-800 rounded-xl sm:rounded-2xl text-fuchsia-400 animate-pulse">
            <Skull className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="space-y-0.5">
            <h1 className="text-xs sm:text-sm font-black uppercase tracking-widest text-white italic">
              MIDNIGHT BREACH: SWEEPER
            </h1>
            <p className="text-[8px] sm:text-[10px] font-black tracking-widest text-indigo-400 text-indigo-400 uppercase italic">
              AI TACTICAL DECIPHER SYSTEM
            </p>
          </div>
        </div>

        {/* MUTE CONTROLLER TOGGLER */}
        <div className="flex items-center gap-3">
          <button
            id="btn-toggle-sound"
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border border-indigo-800 bg-indigo-950/40 text-indigo-300 hover:text-white hover:bg-indigo-900/40 cursor-pointer transition flex items-center justify-center"
            title={isMuted ? "Unmute Audio sfx Synthesizer" : "Mute Sound Synthesizer"}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400 animate-bounce" />}
          </button>
        </div>
      </header>

      {/* Main Content Areas Layout (strictly optimized layout margins/paddings on mobile to prevent scrolling) */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-2 sm:p-4 md:p-8 space-y-3 sm:space-y-6 md:space-y-8 flex flex-col items-center justify-center">

        <AnimatePresence mode="wait">
          
          {/* ================= PHASE 1: CONFIGURATION MENU ================= */}
          {phase === "CONFIG" && (
            <motion.div
              key="config-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-3xl w-full mx-auto space-y-8"
            >
              
              {/* Cover card header */}
              <div className="bg-linear-to-br from-indigo-900/20 to-indigo-950/40 border-2 border-indigo-800 rounded-[36px] p-8 md:p-10 text-center relative overflow-hidden shadow-2xl space-y-6">
                <div className={`absolute top-0 left-0 right-0 h-1 bg-linear-to-r ${styleSet.headerGlow}`} />

                <div className="mx-auto w-16 h-16 rounded-3xl bg-indigo-950 border border-indigo-800 flex items-center justify-center text-amber-400 shadow-xl animate-pulse">
                  <Sparkles className="w-8 h-8" />
                </div>

                <div className="space-y-2">
                  <span className="text-[11px] font-black tracking-widest text-fuchsia-400 uppercase italic block">
                    TACTICAL SCAN INFILTRATION GRID
                  </span>
                  <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-white italic">
                    MIDNIGHT BREACH: SWEEPER
                  </h2>
                  <p className="text-sm text-indigo-300 max-w-md mx-auto leading-relaxed">
                    Avoid critical pressure-triggers. Decipher stable sectors safely under the supervision of state AI Intel Commander logistics.
                  </p>
                </div>

                {/* Setup Inputs Form */}
                <form onSubmit={handleLaunchInfiltration} className="text-left space-y-6 max-w-xl mx-auto pt-4 border-t border-indigo-950">
                  
                  {/* Name field */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-black uppercase tracking-widest text-indigo-300 italic block">
                      Operative ID Title
                    </label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400 text-indigo-400" />
                      <input
                        type="text"
                        required
                        value={playerName}
                        onChange={(e) => setPlayerName(e.target.value.substring(0, 24))}
                        className="w-full pl-11 pr-5 py-3.5 bg-indigo-950/40 border-2 border-indigo-900 rounded-2xl text-white font-sans text-sm outline-none focus:border-indigo-600 transition"
                        placeholder="Enter agent key code..."
                      />
                    </div>
                  </div>

                  {/* 1. Theme sector component */}
                  <ThemeSelector selected={selectedTheme} onChange={(theme) => {
                    setSelectedTheme(theme);
                    playSound("click");
                  }} />

                  {/* 2. Difficulty Toggles */}
                  <div className="space-y-2 pt-2">
                    <label className="text-xs font-black uppercase tracking-widest text-indigo-300 italic block">
                      2. Choose Grids Infiltration Difficulty
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {(["BEGINNER", "INTERMEDIATE", "EXPERT", "CUSTOM"] as Difficulty[]).map((level) => {
                        const isChosen = selectedDifficulty === level;
                        let descText = "";
                        if (level === "BEGINNER") descText = "9x9, 10 Mines";
                        if (level === "INTERMEDIATE") descText = "16x16, 40 Mines";
                        if (level === "EXPERT") descText = "30x16, 99 Mines";
                        if (level === "CUSTOM") descText = "Editable grid";

                        return (
                          <button
                            key={level}
                            type="button"
                            id={`diff-btn-${level}`}
                            onClick={() => {
                              setSelectedDifficulty(level);
                              playSound("click");
                            }}
                            className={`p-3 rounded-2xl text-center cursor-pointer border text-xs transition duration-200 ${
                              isChosen
                                ? `${styleSet.buttonActive} font-black border-none shadow-md`
                                : "border-indigo-900 bg-indigo-950/10 text-indigo-300 hover:text-white"
                            }`}
                          >
                            <span className="block font-black tracking-wide">{level}</span>
                            <span className="text-[9.5px] opacity-80 block font-mono mt-0.5">{descText}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Custom Config Parameters (only displays on CUSTOM mode) */}
                  {selectedDifficulty === "CUSTOM" && (
                    <div className="p-4 bg-indigo-950/30 border border-indigo-900 rounded-2xl grid grid-cols-3 gap-4.5 animate-fadeIn">
                      <div>
                        <label className="text-[10px] font-black text-indigo-400 block uppercase mb-1">Rows: {customConfig.rows}</label>
                        <input
                          type="range"
                          min="8"
                          max="20"
                          value={customConfig.rows}
                          onChange={(e) => setCustomConfig(prev => {
                            const rows = parseInt(e.target.value);
                            const maxMines = Math.min(99, Math.floor((rows * prev.cols) / 3));
                            return { ...prev, rows, mines: Math.min(prev.mines, maxMines) };
                          })}
                          className="w-full accent-fuchsia-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-indigo-400 block uppercase mb-1">Cols: {customConfig.cols}</label>
                        <input
                          type="range"
                          min="8"
                          max="30"
                          value={customConfig.cols}
                          onChange={(e) => setCustomConfig(prev => {
                            const cols = parseInt(e.target.value);
                            const maxMines = Math.min(99, Math.floor((prev.rows * cols) / 3));
                            return { ...prev, cols, mines: Math.min(prev.mines, maxMines) };
                          })}
                          className="w-full accent-fuchsia-500"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-black text-indigo-400 block uppercase mb-1">Mines: {customConfig.mines}</label>
                        <input
                          type="range"
                          min="5"
                          max={Math.min(99, Math.floor((customConfig.rows * customConfig.cols) / 3))}
                          value={customConfig.mines}
                          onChange={(e) => setCustomConfig(prev => ({ ...prev, mines: parseInt(e.target.value) }))}
                          className="w-full accent-fuchsia-500"
                        />
                      </div>
                    </div>
                  )}

                  {/* Submission Launcher */}
                  <div className="pt-6 border-t border-indigo-950/50 flex flex-col sm:flex-row gap-4 items-center justify-between">
                    <button
                      id="btn-open-training-tutorial"
                      type="button"
                      onClick={() => {
                        playSound("click");
                        setManualModalOpen(true);
                      }}
                      className="w-full sm:w-auto px-5 py-3.5 bg-indigo-950/80 hover:bg-indigo-900 border border-indigo-800 text-indigo-200 hover:text-white font-sans font-black text-xs uppercase rounded-2xl cursor-pointer flex items-center justify-center gap-2 transition italic"
                    >
                      <Tv className="w-4 h-4 text-fuchsia-400 animate-pulse" />
                      Study Cadet Training / Video
                    </button>

                    <button
                      id="btn-start-heist"
                      type="submit"
                      disabled={isLoadingMain}
                      className={`w-full sm:w-auto px-8 py-4 ${styleSet.buttonActive} font-sans font-black text-sm uppercase rounded-2xl shadow-xl transition transform active:scale-98 cursor-pointer flex items-center justify-center gap-2 italic`}
                    >
                      {isLoadingMain ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          SYNTHESIZING SECTORS CLUES...
                        </>
                      ) : (
                        <>
                          <Play className="w-4 h-4" />
                          LAUNCH INFILTRATION OPERATION
                        </>
                      )}
                    </button>
                  </div>

                </form>
              </div>

              {/* Leaderboard panel representation */}
              <Leaderboard statsUpdatedTrigger={statsTrigger} />

            </motion.div>
          )}

          {/* ================= PHASE 2: ACTIVE GAME PLAYING MODULE ================= */}
          {phase === "PLAYING" && (
            <motion.div
              key="playing-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="w-full space-y-3 sm:space-y-6"
            >
              
              {/* Dashboard scorecards and remaining mines layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6 items-start">
                
                {/* 1. Primary Left Side: Infiltration Grid panel (7 cols) */}
                <div className="lg:col-span-12 xl:col-span-8 space-y-3 sm:space-y-6">
                  
                  {/* Top quick stats indicators */}
                  <div className="p-3 sm:p-5 bg-indigo-900/10 border-2 border-indigo-800 rounded-2xl sm:rounded-[30px] shadow-xl flex flex-col sm:flex-row gap-3 sm:gap-0 items-center justify-between relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-0.5 bg-linear-to-r from-teal-400 via-indigo-500 to-fuchsia-500" />
                    
                    <div className="space-y-1 text-center sm:text-left">
                      <span className="text-[9px] sm:text-[10px] font-black tracking-widest uppercase text-indigo-300 block italic">
                        ACTIVE FIELD OPERATIVE
                      </span>
                      <div className="flex items-center justify-center sm:justify-start gap-1.5">
                        <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <span className="text-xs sm:text-sm font-black text-white italic uppercase tracking-wide">
                          {playerName}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-around sm:justify-end gap-4 sm:gap-6 w-full sm:w-auto border-t sm:border-none border-indigo-900/40 pt-2 sm:pt-0">
                      
                      {/* Metric: Remaining Mines display */}
                      <div className="text-center sm:text-right space-y-0.5">
                        <span className="text-[8.5px] sm:text-[9.5px] font-black tracking-widest text-indigo-400 text-indigo-400 uppercase italic">
                          Threat Nodes
                        </span>
                        <div className="font-mono text-xl sm:text-2xl font-black text-fuchsia-400 flex items-center justify-center sm:justify-end gap-1.5 italic">
                          <Flag className="w-4 h-4 sm:w-5 sm:h-5 text-fuchsia-400" />
                          {String(displayMinesCount).padStart(2, "0")}
                        </div>
                      </div>

                      <div className="h-6 sm:h-8 w-[1.5px] bg-indigo-900" />

                      {/* Metric: Digital live seconds stopwatch */}
                      <div className="text-center sm:text-right space-y-0.5">
                        <span className="text-[8.5px] sm:text-[9.5px] font-black tracking-widest text-indigo-500 text-indigo-400 uppercase italic">
                          Time Elapsed
                        </span>
                        <div className="font-mono text-xl sm:text-2xl font-black text-amber-400 flex items-center justify-center sm:justify-end gap-1.5 italic">
                          <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
                          {String(timer).padStart(3, "0")}s
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* Grid Controller Interaction Mode Selector (highly optimizes usability on mobile screens) */}
                  <div className="flex flex-col sm:flex-row gap-4 p-4 bg-indigo-950 border border-indigo-800 rounded-2xl shadow-md justify-between items-center">
                    
                    {/* Left: Mode Buttons & Academy */}
                    <div className="flex flex-wrap gap-2 justify-center sm:justify-start w-full sm:w-auto">
                      <button
                        id="interact-mode-reveal"
                        type="button"
                        onClick={() => {
                          setInteractionMode("REVEAL");
                          playSound("click");
                        }}
                        className={`px-3 py-2 rounded-xl cursor-pointer text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition ${
                          interactionMode === "REVEAL"
                            ? `${styleSet.buttonActive} shadow-lg italic`
                            : "text-indigo-300 hover:text-white hover:bg-indigo-900/10"
                        }`}
                      >
                        <MousePointerClick className="w-3.5 h-3.5" />
                        Sweep
                      </button>

                      <button
                        id="interact-mode-flag"
                        type="button"
                        onClick={() => {
                          setInteractionMode("FLAG");
                          playSound("click");
                        }}
                        className={`px-3 py-2 rounded-xl cursor-pointer text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition ${
                          interactionMode === "FLAG"
                            ? "bg-fuchsia-600 text-white shadow-lg italic"
                            : "text-indigo-300 text-indigo-300 hover:text-white hover:bg-indigo-900/20"
                        }`}
                      >
                        <Flag className="w-3.5 h-3.5" />
                        Flag Mode
                      </button>

                      <button
                        id="btn-play-help"
                        type="button"
                        onClick={() => {
                          playSound("click");
                          setManualModalOpen(true);
                        }}
                        className="px-3 py-2 bg-indigo-900/40 hover:bg-indigo-900/80 text-indigo-200 border border-indigo-800 text-xs font-black uppercase tracking-wider rounded-xl cursor-pointer flex items-center gap-1.5 transition italic"
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-amber-400 text-amber-400" />
                        How to Play
                      </button>
                    </div>

                    {/* Right: Scale & Status Tip */}
                    <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto border-t border-indigo-900/60 sm:border-none pt-3 sm:pt-0">
                      
                      {/* Scale range slider */}
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black text-indigo-400 uppercase italic whitespace-nowrap">
                          Grid Size: {Math.round(gridScale * 100)}%
                        </span>
                        <input
                          type="range"
                          min="0.6"
                          max="1.6"
                          step="0.05"
                          value={gridScale}
                          onChange={(e) => setGridScale(parseFloat(e.target.value))}
                          className="w-20 sm:w-28 accent-fuchsia-500 cursor-pointer h-1.5 bg-indigo-900 rounded-lg appearance-none"
                          title="Zoom the board in or out"
                        />
                      </div>

                      <span className="text-[9.5px] font-black text-indigo-400 uppercase italic hidden lg:inline">
                        Right-click tiles on Desktop to flag.
                      </span>

                    </div>

                  </div>

                  {/* Infiltration Minesweeper Grid Board coordinates */}
                  <div ref={boardWrapRef} className="p-2 sm:p-6 bg-indigo-900/10 border-2 border-indigo-900 rounded-2xl md:rounded-[36px] shadow-2xl flex flex-col items-center justify-center relative overflow-auto w-full max-w-full">

                    {/* The Grid layout wrapper */}
                    {(() => {
                      const dynamicCellSize = Math.max(14, Math.round(fitCellSize * gridScale));
                      return (
                        <div className="space-y-1 sm:space-y-1.5 w-full min-w-max flex flex-col items-center justify-center p-1 sm:p-2">
                          
                          {/* Grid header letters labels (A B C D E...) */}
                          <div className="flex items-center gap-1 sm:gap-1.5 pl-[22px] sm:pl-8 w-full">
                            {grid[0]?.map((_, colIdx) => (
                              <div
                                key={colIdx}
                                className="text-center text-[10px] font-black text-indigo-300 text-indigo-400 tracking-wider uppercase italic select-none"
                                style={{
                                  width: `${dynamicCellSize}px`,
                                  fontSize: dynamicCellSize < 24 ? '8px' : dynamicCellSize < 28 ? '9px' : '10px'
                                }}
                              >
                                {String.fromCharCode(65 + colIdx)}
                              </div>
                            ))}
                          </div>

                          {/* Main board rows */}
                          {grid.map((row, rowIdx) => (
                            <div key={rowIdx} className="flex items-center gap-1 sm:gap-1.5 w-full justify-start">
                              {/* Row numeric selector coordinate tags (1, 2, 3...) */}
                              <div className="w-4 sm:w-6 text-right text-[9px] sm:text-[10px] font-black text-indigo-300 select-none mr-1.5 sm:mr-2">
                                {rowIdx + 1}
                              </div>

                              {/* Columns widgets */}
                              <div className="flex gap-1 sm:gap-1.5">
                                {row.map((cell) => {
                                  const isRevealed = cell.isRevealed;
                                  const isFlagged = cell.isFlagged;
                                  
                                  // Determine display attributes
                                  let cellClass = styleSet.cellCovered + " relative shrink-0 cursor-pointer font-black transition-all flex items-center justify-center select-none rounded-[6px] sm:rounded-[10px]";
                                  let cellContents = null;
                                  
                                  if (isRevealed) {
                                    if (cell.isMine) {
                                      cellClass = "bg-rose-950/80 border-2 border-rose-500 text-rose-400 shrink-0 select-none rounded-[6px] sm:rounded-[10px] flex items-center justify-center";
                                      cellContents = <Flame className="w-3 h-3 sm:w-4 sm:h-4 text-rose-500 animate-bounce" />;
                                    } else {
                                      cellClass = "bg-indigo-950/70 border border-indigo-900 " + styleSet.cellRevealText[cell.neighborMines] + " shrink-0 select-none rounded-[6px] sm:rounded-[10px] flex items-center justify-center";
                                      cellContents = cell.neighborMines > 0 ? cell.neighborMines : "";
                                    }
                                  } else {
                                    if (isFlagged) {
                                      cellContents = <Flag className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-fuchsia-400 animate-pulse" />;
                                    }
                                  }

                                  return (
                                    <button
                                      key={cell.col}
                                      id={`tile-${cell.row}-${cell.col}`}
                                      type="button"
                                      onClick={() => handleCellLeftClick(cell.row, cell.col)}
                                      onContextMenu={(e) => handleCellRightClick(cell.row, cell.col, e)}
                                      title={`Coordinate Node ${String.fromCharCode(65 + cell.col)}${cell.row + 1}: ${cell.name}`}
                                      className={cellClass}
                                      style={{
                                        width: `${dynamicCellSize}px`,
                                        height: `${dynamicCellSize}px`,
                                        fontSize: dynamicCellSize < 24 ? '8.5px' : dynamicCellSize < 34 ? '11px' : '13px',
                                        boxShadow: !isRevealed && !isFlagged ? `inset 0 1px 0 rgba(255,255,255,0.03)` : undefined
                                      }}
                                    >
                                      {cellContents}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}

                  </div>

                  {/* Underfoot tactical exit controller bar */}
                  <div className="flex justify-between items-center bg-indigo-900/10 p-4 border border-indigo-800 rounded-2xl shadow-md">
                    <span className="text-xs text-indigo-300 font-sans italic font-bold">
                      Stuck? Let AI Intel Strategist decipher proven coordinates.
                    </span>
                    <button
                      id="btn-quit-playing"
                      type="button"
                      onClick={() => {
                        if (confirm("Abort critical sweep? Current score statistics log for this active deployment run will be marked as DEFEATED!")) {
                          handleGameOverLoss(-1, -1, grid);
                        }
                      }}
                      className="px-5 py-2.5 bg-indigo-950/60 hover:bg-rose-950/20 text-indigo-300 hover:text-rose-400 border border-indigo-800 hover:border-rose-500/30 text-xs font-black uppercase rounded-xl transition duration-200 cursor-pointer italic"
                    >
                      Abort Active Mission
                    </button>
                  </div>

                </div>

                {/* 2. Secondary Right Side: Interactive AI Assistant logs module (5 cols) */}
                <div className="lg:col-span-12 xl:col-span-4 space-y-6">
                  
                  {/* Incorporate AI Assist logs */}
                  <InteractiveHelp
                    boardBrief={boardBrief}
                    aiHintsRemaining={aiHintsRemaining}
                    aiHintText={aiHintText}
                    isThinking={isThinking}
                    onRequestHint={handleAIHintScanRequest}
                    gameActive={phase === "PLAYING"}
                  />

                  {/* Simple guidelines assistance card */}
                  <div className="bg-indigo-950/15 border-2 border-indigo-800 rounded-3xl p-5.5 space-y-3.5">
                    <div className="flex items-center gap-2">
                      <Info className="w-4 h-4 text-indigo-400" />
                      <span className="text-xs font-black text-indigo-200 uppercase tracking-wider italic">
                        MISSION MANUAL LOGIC
                      </span>
                    </div>
                    <ul className="space-y-2 text-[11px] text-indigo-300 leading-snug">
                      <li>• Left-click any unrevealed tile to sweep. Numbers represent the total mines buried in the 8 neighbors immediately adjacent.</li>
                      <li>• Right-click (or toggle Flagging Mode) to place security flags on suspected threat nodes.</li>
                      <li>• Chording Action: Clicking an uncovered number block that already has valid surrounding flags automatically clears the remaining unflagged spaces safely.</li>
                    </ul>
                  </div>

                </div>

              </div>

            </motion.div>
          )}

          {/* ================= PHASE 3: OPERATION COMPLETE VICTORY OR LOSS DISPLAY ================= */}
          {(phase === "VICTORY" || phase === "DEFEAT") && (
            <motion.div
              key="completion-view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-6 max-w-4xl w-full mx-auto"
            >
              
              {/* Giant victory showcase */}
              <div className="bg-linear-to-br from-indigo-950/40 via-indigo-900/10 to-indigo-950/60 border-2 border-indigo-800 rounded-[36px] p-8 md:p-10 text-center relative overflow-hidden shadow-2xl space-y-6">
                <div className={`absolute top-0 left-0 right-0 h-1 bg-linear-to-r ${
                  phase === "VICTORY" ? "from-emerald-400 via-teal-500 to-transparent" : "from-rose-500 via-rose-500 to-transparent"
                }`} />

                <div className="flex justify-center">
                  {phase === "VICTORY" ? (
                    <div className="p-4 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 animate-bounce shadow-xl shadow-emerald-500/10">
                      <Award className="w-12 h-12" />
                    </div>
                  ) : (
                    <div className="p-4 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-400 animate-bounce shadow-xl shadow-rose-500/10">
                      <Skull className="w-12 h-12" />
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <span className={`text-[11px] font-black tracking-widest uppercase italic block ${
                    phase === "VICTORY" ? "text-emerald-400" : "text-rose-400"
                  }`}>
                    {phase === "VICTORY" ? "OPERATION SUCCESS: GRID FULLY OVERRIDDEN" : "SYSTEM MELTDOWN: CRITICAL BREACH EXPLOSION"}
                  </span>
                  
                  <h2 className="text-3xl font-black uppercase tracking-tight text-white italic">
                    {phase === "VICTORY" ? "MISSION COMPLETED SUCCESSFULLY" : "SIGNAL COLLAPTIAL DE-AUTHORIZATION"}
                  </h2>
                </div>

                {/* Score panel / metrics widgets */}
                <div className="flex justify-center items-center gap-4.5 max-w-sm mx-auto text-center font-sans italic pt-2">
                  <div className="p-4 bg-indigo-950/60 rounded-2xl border border-indigo-800 flex-1">
                    <span className="text-[9.5px] text-indigo-400 font-black block uppercase tracking-wide">TIME TICKED</span>
                    <strong className="text-2xl font-black text-amber-400 leading-none block mt-1">{timer}s</strong>
                  </div>
                  <div className="p-4 bg-indigo-950/60 rounded-2xl border border-indigo-800 flex-1">
                    <span className="text-[9.5px] text-indigo-400 font-black block uppercase tracking-wide">OPS COMMANDS</span>
                    <strong className="text-2xl font-black text-fuchsia-400 leading-none block mt-1">{clickCount}</strong>
                  </div>
                  <div className="p-4 bg-indigo-950/60 rounded-2xl border border-indigo-800 flex-1">
                    <span className="text-[9.5px] text-indigo-400 font-black block uppercase tracking-wide">LEVEL STATS</span>
                    <strong className="text-2xl font-black text-cyan-400 leading-none block mt-1 uppercase">{selectedDifficulty}</strong>
                  </div>
                </div>

                {/* Commander review log block */}
                <div className="p-6 bg-indigo-950/60 rounded-2xl border-2 border-indigo-800 text-left relative max-w-2xl mx-auto space-y-2">
                  <span className="absolute top-2.5 right-4 font-mono text-[8px] text-indigo-400 font-bold uppercase tracking-widest">
                    DEBRIEFING_STREAM: ACTIVE
                  </span>
                  
                  <span className="text-[10px] text-amber-500 font-black italic block uppercase tracking-wider">
                    📝 COMMANDER FIELD METADATA REPORT:
                  </span>
                  
                  {debriefText ? (
                    <p className="text-indigo-200 text-xs md:text-sm font-sans font-medium leading-relaxed whitespace-pre-wrap select-text">
                      {debriefText}
                    </p>
                  ) : (
                    <div className="flex items-center gap-2 py-4">
                      <RefreshCw className="w-4 h-4 text-indigo-500 animate-spin" />
                      <p className="text-xs text-indigo-400 italic animate-pulse">
                        Connecting commander logistics link... formulator analyzing grid metrics logs...
                      </p>
                    </div>
                  )}
                </div>

                {/* Controls back button */}
                <div className="pt-6 border-t border-indigo-950 flex justify-center gap-4">
                  <button
                    id="btn-return-config"
                    type="button"
                    onClick={() => setPhase("CONFIG")}
                    className="px-6 py-3 bg-indigo-950 hover:bg-indigo-900 text-indigo-200 font-sans font-black text-xs uppercase rounded-xl border border-indigo-800 tracking-wider cursor-pointer transition italic"
                  >
                    Adjust Operational Settings
                  </button>

                  <button
                    id="btn-restart-mines"
                    type="button"
                    onClick={() => handleLaunchInfiltration()}
                    className={`px-7 py-3.5 ${styleSet.buttonActive} font-sans font-black text-xs uppercase rounded-xl shadow-lg transition transform hover:scale-102 flex items-center gap-2 cursor-pointer italic border-none`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry Sweeper Mission Grid
                  </button>
                </div>

              </div>
              
              {/* Score statistics scorecard */}
              <Leaderboard statsUpdatedTrigger={statsTrigger} />

            </motion.div>
          )}

        </AnimatePresence>

      </main>

      {/* 3. HUMBLE LITERAL MARGIN FOOTER */}
      <footer className="border-t border-indigo-950/40 bg-indigo-950/10 py-5 text-center text-[10px] font-mono text-indigo-400 tracking-widest italic uppercase z-10">
        <span>SECURITY SWEEP PLATFORM V4 || INFILTRATION LEVEL ARCHIVES REPORTING</span>
      </footer>

      {/* Dynamic Instruction Codex / Help Tutorial Academy Modal */}
      <InstructionCodex
        isOpen={manualModalOpen}
        onClose={() => setManualModalOpen(false)}
        selectedTheme={selectedTheme}
      />

    </div>
  );
}
