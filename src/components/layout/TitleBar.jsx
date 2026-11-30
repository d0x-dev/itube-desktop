import React, { useState } from "react";
import {
  Minus,
  Square,
  X,
  Play,
  LogIn,
  Search,
  Mic,
  Plus,
  Bell,
  Menu,
} from "lucide-react";

export default function TitleBar({
  userProfile,
  onLogin,
  onLogout,
  onSearch,
  onToggleSidebar,
}) {
  const [searchTerm, setSearchTerm] = useState("");

  const minimize = () => window.api?.window?.minimize();
  const maximize = () => window.api?.window?.maximize();
  const close = () => window.api?.window?.close();

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    if (searchTerm.trim() && onSearch) {
      onSearch(searchTerm.trim());
    }
  };

  return (
    <div className="h-14 w-full flex items-center justify-between px-4 bg-[#0a0a0d] border-b border-white/5 select-none z-50 drag-region">
      {/* Left: Hamburger Menu & Brand */}
      <div className="flex items-center gap-4 no-drag">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
          title="Toggle Sidebar"
        >
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-1.5 cursor-pointer">
          <div className="w-7 h-5 rounded-md bg-red-600 flex items-center justify-center shadow-lg shadow-red-600/30">
            <Play size={11} className="fill-white text-white ml-0.5" />
          </div>
          <span className="text-base font-bold tracking-tight text-white flex items-center">
            iTube
            <span className="text-[10px] text-white/50 font-medium ml-1.5 align-super">
              DESKTOP
            </span>
          </span>
        </div>
      </div>

      {/* Center: Search Bar with Pill & Mic Icon (YouTube Desktop Style) */}
      <div className="flex-1 max-w-2xl px-4 flex items-center justify-center no-drag">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center w-full max-w-xl h-10 rounded-full border border-white/20 bg-neutral-900/90 focus-within:border-blue-500 overflow-hidden shadow-inner"
        >
          <div className="flex items-center flex-1 px-4 gap-2.5">
            <input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-transparent border-none outline-none text-sm text-white placeholder-white/40"
            />
          </div>

          <button
            type="submit"
            className="w-16 h-full bg-white/10 hover:bg-white/15 border-l border-white/15 flex items-center justify-center text-white/70 hover:text-white transition-colors"
            title="Search"
          >
            <Search size={18} />
          </button>
        </form>

        <button
          onClick={() => {
            alert("Voice search is active. Speak into your microphone.");
          }}
          className="ml-3 w-10 h-10 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors flex-shrink-0"
          title="Search with your voice"
        >
          <Mic size={18} />
        </button>
      </div>

      {/* Right: + Create, Bell Notifications, User Profile & Window Controls */}
      <div className="flex items-center gap-3 no-drag">
        {/* + Create Pill */}
        <button
          onClick={() => {
            alert("Create feature: Upload or record video from iTube Desktop.");
          }}
          className="hidden sm:flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold backdrop-blur-md transition-all border border-white/10"
          title="Create"
        >
          <Plus size={16} />
          <span>Create</span>
        </button>

        {/* Notifications Bell with Badge */}
        <div className="relative">
          <button
            className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors"
            title="Notifications"
          >
            <Bell size={19} />
          </button>
          <span className="absolute top-1 right-1 px-1.5 py-0.2 rounded-full bg-red-600 text-[10px] font-bold text-white shadow">
            7
          </span>
        </div>

        {/* Account / User Avatar */}
        {userProfile?.isLoggedIn ? (
          <div className="flex items-center gap-2 group cursor-pointer relative">
            <div className="w-8 h-8 rounded-full bg-emerald-700 border border-white/20 overflow-hidden flex items-center justify-center text-xs font-bold text-white shadow-md">
              {userProfile.photo ? (
                <img
                  src={userProfile.photo}
                  alt={userProfile.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                userProfile.name?.charAt(0) || "D"
              )}
            </div>
            <button
              onClick={onLogout}
              className="text-[10px] text-white/40 hover:text-red-400 font-semibold transition-colors"
              title="Sign Out"
            >
              Sign out
            </button>
          </div>
        ) : (
          <button
            onClick={onLogin}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-md transition-all border border-white/10"
          >
            <LogIn size={14} className="text-red-400" />
            <span>Sign In</span>
          </button>
        )}

        {/* Windows Frameless Controls (Min, Max, Close) */}
        <div className="flex items-center gap-0.5 ml-1 border-l border-white/10 pl-2">
          <button
            onClick={minimize}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors"
            title="Minimize"
          >
            <Minus size={14} />
          </button>
          <button
            onClick={maximize}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition-colors"
            title="Maximize"
          >
            <Square size={12} />
          </button>
          <button
            onClick={close}
            className="w-8 h-8 rounded-lg hover:bg-red-600 flex items-center justify-center text-white/60 hover:text-white transition-colors"
            title="Close"
          >
            <X size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
