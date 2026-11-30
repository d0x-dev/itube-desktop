import React from "react";
import {
  Compass,
  PlaySquare,
  Search,
  Library,
  Music2,
  Settings,
} from "lucide-react";

export default function SidebarNav({ activeView, onViewChange }) {
  const NAV_ITEMS = [
    { id: "videos", label: "Videos", icon: Compass },
    { id: "shorts", label: "iShorts", icon: PlaySquare, badge: "New" },
    { id: "search", label: "Search", icon: Search },
    { id: "library", label: "Library", icon: Library },
    { id: "music", label: "iMusic", icon: Music2, highlight: true },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="w-56 h-full bg-[#0b0b0e]/90 backdrop-blur-2xl border-r border-white/5 flex flex-col justify-between p-3 select-none flex-shrink-0">
      {/* Navigation Links */}
      <div className="flex flex-col gap-1">
        <div className="px-3 py-2 text-[10px] font-bold tracking-wider text-white/35 uppercase">
          Explore
        </div>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all group ${
                isActive
                  ? "bg-white/15 text-white shadow-sm border border-white/10"
                  : "text-white/65 hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon
                size={16}
                className={`transition-colors ${
                  isActive
                    ? item.highlight
                      ? "text-red-400"
                      : "text-red-500"
                    : item.highlight
                    ? "text-red-400/80 group-hover:text-red-400"
                    : "text-white/50 group-hover:text-white"
                }`}
              />
              <span className="truncate">{item.label}</span>
              {item.badge && (
                <span className="ml-auto px-1.5 py-0.5 rounded-full bg-red-600/30 text-red-400 text-[9px] font-bold uppercase tracking-wider">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="px-3 py-3 border-t border-white/5 flex flex-col gap-1 text-[11px] text-white/30">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-white/50">iTube Desktop</span>
          <span>v1.0.0</span>
        </div>
        <p className="text-[10px] text-white/25 leading-tight">Unified Videos, Shorts & Music</p>
      </div>
    </div>
  );
}
