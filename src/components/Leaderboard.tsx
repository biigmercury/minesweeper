/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from "react";
import { Trophy, Clock, Zap, RefreshCw, BarChart2 } from "lucide-react";
import { MinesweeperStats } from "../types";

const STATS_KEY = "midnight_minesweeper_stats_v1";

const initialStats: MinesweeperStats = {
  gamesPlayed: 0,
  gamesWon: 0,
  winStreak: 0,
  bestTimes: {
    BEGINNER: null,
    INTERMEDIATE: null,
    EXPERT: null,
  }
};

export const loadStats = (): MinesweeperStats => {
  if (typeof window === "undefined") return initialStats;
  try {
    const saved = localStorage.getItem(STATS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Ensure backward compatibility of stats structure
      return {
        gamesPlayed: parsed.gamesPlayed ?? 0,
        gamesWon: parsed.gamesWon ?? 0,
        winStreak: parsed.winStreak ?? 0,
        bestTimes: {
          BEGINNER: parsed.bestTimes?.BEGINNER ?? null,
          INTERMEDIATE: parsed.bestTimes?.INTERMEDIATE ?? null,
          EXPERT: parsed.bestTimes?.EXPERT ?? null,
        }
      };
    }
  } catch (e) {
    console.error("Failed to load local stats", e);
  }
  return initialStats;
};

export const saveStats = (stats: MinesweeperStats) => {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch (e) {
    console.error("Failed to save stats", e);
  }
};

interface LeaderboardProps {
  statsUpdatedTrigger: number;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({ statsUpdatedTrigger }) => {
  const [stats, setStats] = useState<MinesweeperStats>(initialStats);

  useEffect(() => {
    setStats(loadStats());
  }, [statsUpdatedTrigger]);

  const handleReset = () => {
    if (confirm("Are you sure you want to completely wipe all historical operation scorecards? This cannot be undone.")) {
      saveStats(initialStats);
      setStats(initialStats);
    }
  };

  const winRatio = stats.gamesPlayed > 0 
    ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) 
    : 0;

  const displayTime = (time: number | null) => {
    if (time === null) return "N/A";
    const mins = Math.floor(time / 60);
    const secs = time % 60;
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  };

  return (
    <div className="bg-indigo-900/10 border-2 border-indigo-800 rounded-[32px] p-6 shadow-2xl relative overflow-hidden space-y-6">
      {/* Decorative gradient header bar */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-teal-400 via-indigo-500 to-fuchsia-500" />
      
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-indigo-400" />
          <h3 className="text-sm font-black uppercase tracking-wider text-indigo-200 italic">
            OPERATIONAL ARCHIVES & STATISTICS
          </h3>
        </div>
        
        {stats.gamesPlayed > 0 && (
          <button
            id="btn-reset-stats"
            type="button"
            onClick={handleReset}
            className="text-[10px] font-black text-indigo-400 hover:text-rose-400 uppercase tracking-widest flex items-center gap-1 cursor-pointer transition italic hover:scale-105"
          >
            <RefreshCw className="w-3 h-3" />
            WIPE LOGS
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="bg-indigo-950/40 border border-indigo-900/50 p-4 rounded-2xl flex flex-col items-center justify-center text-center space-y-1">
          <span className="text-[10px] font-black tracking-widest text-indigo-400 uppercase italic">
            MISSIONS DEPLOYED
          </span>
          <strong className="text-2xl font-black text-white italic">
            {stats.gamesPlayed}
          </strong>
        </div>

        {/* Metric 2 */}
        <div className="bg-indigo-950/40 border border-indigo-900/50 p-4 rounded-2xl flex flex-col items-center justify-center text-center space-y-1">
          <span className="text-[10px] font-black tracking-widest text-emerald-400 uppercase italic">
            SECURED VISITS
          </span>
          <strong className="text-2xl font-black text-emerald-400 italic">
            {stats.gamesWon}
          </strong>
        </div>

        {/* Metric 3 */}
        <div className="bg-indigo-950/40 border border-indigo-900/50 p-4 rounded-2xl flex flex-col items-center justify-center text-center space-y-1">
          <span className="text-[10px] font-black tracking-widest text-fuchsia-400 uppercase italic">
            DECRYPTION RATIO
          </span>
          <strong className="text-2xl font-black text-fuchsia-400 italic">
            {winRatio}%
          </strong>
        </div>

        {/* Metric 4 */}
        <div className="bg-indigo-950/40 border border-indigo-900/50 p-4 rounded-2xl flex flex-col items-center justify-center text-center space-y-1">
          <span className="text-[10px] font-black tracking-widest text-amber-400 uppercase italic">
            ACTIVE STREAK
          </span>
          <strong className="text-2xl font-black text-amber-400 italic">
            {stats.winStreak} <span className="text-xs uppercase font-bold text-amber-500">🔥</span>
          </strong>
        </div>
      </div>

      {/* Best Times Segment */}
      <div className="space-y-3 pt-2">
        <span className="text-[10px] font-black tracking-widest text-indigo-300 block italic uppercase">
          ⚡ SECTOR RECORD SPEEDS (PERSONAL BESTS)
        </span>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-indigo-950/60 p-3.5 border border-indigo-900 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-fuchsia-500 rounded-full animate-pulse" />
              <span className="text-xs font-black text-indigo-200 uppercase tracking-wide">
                BEGINNER
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-black text-fuchsia-400 italic">
              <Clock className="w-3.5 h-3.5" />
              {displayTime(stats.bestTimes.BEGINNER)}
            </div>
          </div>

          <div className="bg-indigo-950/60 p-3.5 border border-indigo-900 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-cyan-500 rounded-full animate-pulse" />
              <span className="text-xs font-black text-indigo-200 uppercase tracking-wide">
                INTERMEDIATE
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-black text-cyan-400 italic">
              <Clock className="w-3.5 h-3.5" />
              {displayTime(stats.bestTimes.INTERMEDIATE)}
            </div>
          </div>

          <div className="bg-indigo-950/60 p-3.5 border border-indigo-900 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-amber-500 rounded-full animate-pulse" />
              <span className="text-xs font-black text-indigo-200 uppercase tracking-wide">
                EXPERT
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-400 italic">
              <Clock className="w-3.5 h-3.5" />
              {displayTime(stats.bestTimes.EXPERT)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
