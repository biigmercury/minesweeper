/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Terminal, Shield, HelpCircle, RefreshCw, Cpu } from "lucide-react";

interface InteractiveHelpProps {
  boardBrief: string;
  aiHintsRemaining: number;
  aiHintText: string | null;
  isThinking: boolean;
  onRequestHint: () => void;
  gameActive: boolean;
}

export const InteractiveHelp: React.FC<InteractiveHelpProps> = ({
  boardBrief,
  aiHintsRemaining,
  aiHintText,
  isThinking,
  onRequestHint,
  gameActive
}) => {
  return (
    <div className="bg-indigo-900/10 border-2 border-indigo-800 rounded-[32px] p-6 shadow-2xl relative overflow-hidden space-y-6">
      {/* Decorative vertical gradient glow bar */}
      <div className="absolute top-0 right-0 bottom-0 w-1 bg-linear-to-b from-amber-500/80 via-yellow-500/60 to-transparent" />
      
      <div className="flex items-center gap-2">
        <Terminal className="w-5 h-5 text-amber-500 animate-pulse" />
        <h3 className="text-sm font-black uppercase tracking-wider text-indigo-200 italic">
          CLASS-4 AI INTEL STRATEGIST
        </h3>
      </div>

      {/* Narrative Brief */}
      <div className="p-4 bg-indigo-950/40 border border-indigo-900/60 rounded-2xl relative overflow-hidden">
        <div className="absolute top-1 right-2 uppercase font-mono text-[8.5px] text-indigo-400 font-bold">
          SATELLITE_LINK: ONLINE
        </div>
        <span className="text-[10px] font-black text-amber-500 tracking-wider block uppercase mb-1 italic">
          📻 ACTIVE OPERATION DIRECTIVE:
        </span>
        <p className="text-xs font-sans text-indigo-200 leading-relaxed font-semibold">
          {boardBrief || "Analyzing local sector coordinates..."}
        </p>
      </div>

      {/* Strategic AI Scanning Hub */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-[10.5px] font-black tracking-widest text-indigo-300 uppercase italic">
              AI INTEL SATELLITE SCANS
            </span>
            <span className="text-[9.5px] font-mono text-indigo-400">
              Scans available: <strong className="text-amber-400 font-bold">{aiHintsRemaining}</strong> remaining
            </span>
          </div>
          
          <button
            id="btn-trigger-ai-scan"
            type="button"
            onClick={onRequestHint}
            disabled={!gameActive || aiHintsRemaining <= 0 || isThinking}
            className={`px-4 py-2 bg-linear-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-indigo-950 text-[11px] font-black uppercase rounded-xl transition duration-300 flex items-center gap-2 cursor-pointer shadow-lg active:scale-95 disabled:opacity-30 disabled:pointer-events-none italic`}
          >
            {isThinking ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                DILATING SPECTRUM...
              </>
            ) : (
              <>
                <Shield className="w-3.5 h-3.5 animate-pulse" />
                REQUEST AI STRATEGIC SCAN
              </>
            )}
          </button>
        </div>

        {/* Scan Outputs Log */}
        {aiHintText && (
          <div className="p-4.5 bg-amber-500/5 border-2 border-amber-500/30 rounded-2xl relative">
            <span className="absolute top-1.5 right-3 flex items-center gap-1 font-mono text-[8px] text-amber-500 font-bold uppercase tracking-widest">
              <Cpu className="w-3 h-3 text-amber-400 animate-pulse" />
              ANALYSIS_STREAM
            </span>
            <span className="text-[10px] text-amber-500 font-black block uppercase tracking-wider italic mb-1.5">
              ⚡ LIVE INTEL REPORT CO-PILOT:
            </span>
            <p className="text-xs font-sans text-amber-100 font-medium leading-relaxed italic select-text">
              {aiHintText}
            </p>
          </div>
        )}

        {!aiHintText && !isThinking && (
          <div className="p-4 bg-indigo-950/20 border border-indigo-900/40 border-dashed rounded-xl text-center">
            <span className="text-[10.5px] text-indigo-400 italic">
              Scan logs inactive. Request an AI Strategic scan if you get stuck on a 50/50 block.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
