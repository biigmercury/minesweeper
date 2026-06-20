/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Cpu, Compass, Landmark, Tv, Flame } from "lucide-react";
import { Theme } from "../types";

interface ThemeSelectorProps {
  selected: Theme;
  onChange: (theme: Theme) => void;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({ selected, onChange }) => {
  const themesList = [
    {
      id: "CYBER" as Theme,
      name: "Cyber Overdrive",
      tagline: "Uncover firewall nodes inside a corporate mainframe grid.",
      colors: "border-fuchsia-500/40 hover:border-fuchsia-400 bg-indigo-950/40 text-fuchsia-400 font-black",
      activeStyle: "border-fuchsia-500 bg-linear-to-br from-fuchsia-500/10 to-indigo-900/50 outline-2 outline-fuchsia-500/50 shadow-fuchsia-500/20",
      icon: Cpu,
      accentText: "text-fuchsia-400",
      badgeColor: "bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30"
    },
    {
      id: "ABYSS" as Theme,
      name: "Abyssal Trench",
      tagline: "Sweep deep-sea pressure containment sectors for triggers.",
      colors: "border-cyan-500/40 hover:border-cyan-400 bg-cyan-950/30 text-cyan-400 font-black",
      activeStyle: "border-cyan-500 bg-linear-to-br from-cyan-500/10 to-teal-900/50 outline-2 outline-cyan-500/50 shadow-cyan-500/20",
      icon: Compass,
      accentText: "text-cyan-400",
      badgeColor: "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
    },
    {
      id: "PHARAOH" as Theme,
      name: "Pharaoh's Sands",
      tagline: "Navigate weight-sensitive mercury blocks in a lost tomb.",
      colors: "border-amber-500/40 hover:border-amber-400 bg-amber-950/20 text-amber-400 font-black",
      activeStyle: "border-amber-500 bg-linear-to-br from-amber-500/10 to-amber-950/60 outline-2 outline-amber-500/50 shadow-amber-500/20",
      icon: Landmark,
      accentText: "text-amber-400",
      badgeColor: "bg-amber-500/20 text-amber-300 border border-amber-500/30"
    },
    {
      id: "ARCADE" as Theme,
      name: "Retro Arcade",
      tagline: "Demine pixel memory stacks in a corrupted virtual cabinet.",
      colors: "border-rose-500/40 hover:border-rose-400 bg-rose-950/20 text-rose-400 font-black",
      activeStyle: "border-rose-500 bg-linear-to-br from-rose-500/10 to-purple-900/50 outline-2 outline-rose-500/50 shadow-rose-500/20",
      icon: Tv,
      accentText: "text-rose-400",
      badgeColor: "bg-rose-500/20 text-rose-300 border border-rose-500/30"
    }
  ];

  return (
    <div className="space-y-3.5">
      <label className="text-xs font-black uppercase tracking-widest text-indigo-300 italic block">
        1. Select Operations Environment Theme
      </label>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {themesList.map((item) => {
          const IconComponent = item.icon;
          const isActive = selected === item.id;
          
          return (
            <button
              key={item.id}
              type="button"
              id={`theme-btn-${item.id}`}
              onClick={() => onChange(item.id)}
              className={`p-4 rounded-3xl border text-left cursor-pointer transition-all duration-300 flex items-start gap-4 ${
                isActive ? item.activeStyle : "border-indigo-900/60 bg-indigo-950/15 text-indigo-200"
              }`}
            >
              <div className={`p-3 rounded-2xl ${isActive ? "bg-indigo-950 border border-current/30" : "bg-indigo-950/40 border border-indigo-900/50"} shrink-0 ${item.accentText}`}>
                <IconComponent className="w-6 h-6" />
              </div>
              
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`text-base font-black truncate uppercase tracking-tight italic ${isActive ? "text-white" : "text-indigo-100"}`}>
                    {item.name}
                  </span>
                  {isActive && (
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${item.badgeColor}`}>
                      ACTIVE
                    </span>
                  )}
                </div>
                <p className="text-xs text-indigo-300 leading-snug">
                  {item.tagline}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
