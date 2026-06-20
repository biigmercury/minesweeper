/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Difficulty = "BEGINNER" | "INTERMEDIATE" | "EXPERT" | "CUSTOM";

export type Theme = "CYBER" | "ABYSS" | "PHARAOH" | "ARCADE";

export interface CellState {
  row: number;
  col: number;
  isMine: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  neighborMines: number;
  name: string; // Thematic node name
}

export type GamePhase = "CONFIG" | "PLAYING" | "VICTORY" | "DEFEAT";

export interface CustomConfig {
  rows: number;
  cols: number;
  mines: number;
}

export interface LeaderboardEntry {
  playerName: string;
  difficulty: string;
  time: number;
  date: string;
}

export interface MinesweeperStats {
  gamesPlayed: number;
  gamesWon: number;
  winStreak: number;
  bestTimes: {
    BEGINNER: number | null;
    INTERMEDIATE: number | null;
    EXPERT: number | null;
  };
}

export interface GameState {
  playerName: string;
  difficulty: Difficulty;
  theme: Theme;
  customConfig: CustomConfig;
  grid: CellState[][];
  isFirstClick: boolean;
  timer: number;
  phase: GamePhase;
  aiHintsRemaining: number;
  aiHintText: string | null;
  debriefText: string | null;
  isThinking: boolean;
  boardBrief: string; // Background setting brief
}
