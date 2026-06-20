/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Client-side narrative / flavor engine.
 *
 * This replaces the old Gemini-backed Express endpoints. All in-game "AI Intel
 * Strategist" text (mission briefings, tactical hints, post-game debriefs) is
 * generated locally from themed templates with a few variations for variety.
 * No network calls, no API key, no server required.
 *
 * Note: the actual hint *solving* still happens deterministically in App.tsx
 * (getOptimalHintCoordinate). These functions only narrate the result.
 */

import { Theme, Difficulty } from "./types";

interface ThemeNarrative {
  title: string;
  briefs: string[];
}

export const THEMES_CONFIG: Record<Theme, ThemeNarrative> = {
  CYBER: {
    title: "Cyber Overdrive",
    briefs: [
      "The mainframe network of Megacorp is locked down by a quantum-level threat matrix. Sweep the local servers to neutralize proxy decoys and bypass dangerous firewalls.",
      "Intrusion detected on the central data fortress. Trace the corrupted nodes, isolate the live tripwires, and decrypt every clean sector before the lockdown timer cascades.",
      "You are jacked into hostile architecture. Somewhere in this grid, self-arming ICE waits to fry your deck. Map the safe routes and burn the decoys before they burn you.",
    ],
  },
  ABYSS: {
    title: "Abyssal Trench",
    briefs: [
      "Your deep-sea infiltration pod is caught in an acoustic seismic grid on the ocean floor. Disarm the high-octane pressure-mines and secure propulsion vents before water integrity fails.",
      "Hull groaning at crush depth. The trench floor is seeded with pressure triggers tuned to your sonar. Read the echoes, mark the hot nodes, and surface every safe sector.",
      "Bioluminescent contacts surround the pod. Each one could be a vent or a payload. Sweep methodically, agent — at this depth, a single mistake implodes everything.",
    ],
  },
  PHARAOH: {
    title: "Pharaoh's Sands",
    briefs: [
      "You have crossed into the buried mechanical labyrinth of the Solar Pharaoh. Every floor block is weight-loaded with ancient heavy mercury triggers. Step carefully to decompress the tomb locks.",
      "The seals of the inner sanctum yield only to the patient. Beneath the dust, mercury-counterweighted slabs wait for a careless step. Chart the safe stones and claim the chamber.",
      "Torchlight reveals a grid of carved tiles, each humming with old machinery. The tomb remembers thieves. Decode the warnings etched in the walls before the floor gives way.",
    ],
  },
  ARCADE: {
    title: "Retro Arcade",
    briefs: [
      "Welcome to Horizon 1984's virtual sandbox. A rogue glitch has fragmented the pixel memory cache. Demine the corrupted data nodes to restore the vintage synth-wave grid.",
      "INSERT COIN. The cabinet's memory banks are scrambled with logic bombs disguised as sprites. Clear the board, rack the high score, and don't let a bad byte zero your lives.",
      "Neon static crackles across the playfield. Hidden in the raster lines are corrupted cells primed to crash the system. Sweep clean and the synth-wave grid boots back to life.",
    ],
  },
};

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

// Convert a (row, col) into a display coordinate like "C4".
const coordOf = (row: number, col: number) => `${String.fromCharCode(65 + col)}${row + 1}`;

/** Mission briefing shown when an operation launches. */
export function getBriefing(theme: Theme): string {
  const config = THEMES_CONFIG[theme] || THEMES_CONFIG.CYBER;
  return pick(config.briefs);
}

interface HintInput {
  theme: Theme;
  row: number;
  col: number;
  name: string;
  isMine: boolean;
}

/** Narrated tactical hint for a single deterministically-solved cell. */
export function getHintNarration({ theme, row, col, name, isMine }: HintInput): string {
  const coord = coordOf(row, col);

  const safeLines = [
    `[TACTICAL ANALYSIS] Node ${coord} ("${name}") reads cold and stable. Cleared for an immediate sweep, agent.`,
    `Scan complete. ${coord} ("${name}") carries zero threat signatures — reveal it with full confidence.`,
    `Diagnostics confirm ${coord} ("${name}") is structurally clean. Move in and uncover it now.`,
  ];

  const mineLines = [
    `[THREAT ALERT] Node ${coord} ("${name}") is hot — an active payload sits beneath it. Flag it, do not touch it.`,
    `Danger close: ${coord} ("${name}") returns a live mine signature. Mark it down and route around it.`,
    `Diagnostics confirm ${coord} ("${name}") is armed. Drop a security flag and keep your hands clear.`,
  ];

  return pick(isMine ? mineLines : safeLines);
}

interface DebriefInput {
  theme: Theme;
  outcome: "VICTORY" | "DEFEAT";
  difficulty: Difficulty;
  time: number;
  clicks: number;
  cellsTotal: number;
  minesTotal: number;
}

/** Two-paragraph post-game commander debrief. */
export function getDebrief({ outcome, difficulty, time, clicks, cellsTotal, minesTotal }: DebriefInput): string {
  const rate = time > 0 ? (clicks / time).toFixed(1) : String(clicks);

  if (outcome === "VICTORY") {
    const openers = [
      `OPERATION SUCCESSFUL. The ${difficulty} grid is fully overridden — all ${minesTotal} threat cores neutralized across ${cellsTotal} sectors with not a single detonation.`,
      `GRID SECURED. You walked a ${difficulty} field of ${cellsTotal} sectors and disarmed every one of its ${minesTotal} payloads. Flawless containment, agent.`,
    ];
    const closers = [
      `Logged at ${time}s over ${clicks} commands (${rate} cmd/s). Crisp pacing and clean reads — the brass will want you on the next deployment.`,
      `Final telemetry: ${time}s, ${clicks} commands, ${rate} cmd/s. Decisive and efficient. Keep that tempo and the leaderboard is yours.`,
    ];
    return `${pick(openers)}\n\n${pick(closers)}`;
  }

  const openers = [
    `CRITICAL MELTDOWN. A live core detonated and the ${difficulty} grid went into lockdown before the sweep could complete.`,
    `OPERATION FAILED. The ${difficulty} field claimed the pod — one wrong tile, and the chain reaction did the rest.`,
  ];
  const closers = [
    `You issued ${clicks} commands in ${time}s (${rate} cmd/s). When the math runs out, flag the danger and chord the certainties before you gamble. Re-deploy when ready.`,
    `Run ended after ${clicks} commands and ${time}s (${rate} cmd/s). Slow down on the 50/50s, lean on the AI scan, and let logic — not luck — clear the board next time.`,
  ];
  return `${pick(openers)}\n\n${pick(closers)}`;
}
