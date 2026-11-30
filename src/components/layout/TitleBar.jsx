import React from "react";
import { Minus, Square, X, Play, LogIn, User } from "lucide-react";

export default function TitleBar({ userProfile, onLogin, onLogout }) {
  const minimize = () => window.api?.window?.minimize();
  const maximize = () => window.api?.window?.maximize();
  const close = () => window.api?.window?.close();

  return (
    <div className="h-10 w-full flex items-center justify-between px-3 bg-[#0a0a0d]/80 backdrop-blur-xl border-b border-white/5 select-none z-50 drag-region">
      {/* Brand Icon & Name */}
      <div className="flex items-center gap-2.5 no-drag">
        <div className="w-5 h-5 rounded-lg bg-red-600 flex items-center justify-center shadow-lg shadow-red-600/40">
          <Play size={11} className="fill-white text-white ml-0.5" />
        </div>
        <span className="text-xs font-bold tracking-tight text-white/90">
          iTube <span className="text-red-500 font-semibold text-[10px] ml-0.5 uppercase tracking-wider">Desktop</span>
        </span>
      </div>

      {/* Account / Sign-In & Window Controls */}
      <div className="flex items-center gap-3 no-drag">
        {userProfile?.isLoggedIn ? (
          <div className="flex items-center gap-2 group cursor-pointer relative">
            <div className="w-6 h-6 rounded-full bg-neutral-800 border border-white/20 overflow-hidden flex items-center justify-center text-[10px] font-bold text-white">
              {userProfile.photo ? (
                <img src={userProfile.photo} alt="" className="w-full h-full object-cover" />
              ) : (
                userProfile.name?.charAt(0) || "U"
              )}
            </div>
            <span className="text-xs text-white/80 font-medium truncate max-w-[120px]">
              {userProfile.name || "Signed In"}
            </span>
            <button
              onClick={onLogout}
              className="text-[10px] text-white/40 hover:text-red-400 font-semibold ml-1 transition-colors"
            >
              Sign out
            </button>
          </div>
        ) : (
          <button
            onClick={onLogin}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-md transition-all border border-white/10"
          >
            <LogIn size={12} className="text-red-400" />
            <span>Sign In</span>
          </button>
        )}

        {/* Windows Controls (Min, Max, Close) */}
        <div className="flex items-center gap-1 ml-2">
          <button
            onClick={minimize}
            className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors"
          >
            <Minus size={13} />
          </button>
          <button
            onClick={maximize}
            className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors"
          >
            <Square size={11} />
          </button>
          <button
            onClick={close}
            className="w-7 h-7 rounded-lg hover:bg-red-600 flex items-center justify-center text-white/60 hover:text-white transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
