import React, { useEffect, useState } from "react";
import {
  Home,
  ChevronRight,
  History,
  ListVideo,
  Clock,
  ThumbsUp,
  Download,
  Music2,
  Settings,
  UserSquare,
  Radio,
  Search,
} from "lucide-react";

function ShortsSvgIcon({ active, className = "w-5 h-5" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={active ? "#ef4444" : "currentColor"}
      className={className}
    >
      <path d="M17.77 10.32l-1.2-.5a3.16 3.16 0 00-4.08-1.57l-.37.16a3.18 3.18 0 00-1.89-2.07 3.17 3.17 0 00-3.66 1.4L4.8 11.23a3.18 3.18 0 001.52 4.22l1.2.5a3.16 3.16 0 004.08 1.57l.37-.16a3.18 3.18 0 001.89 2.07 3.17 3.17 0 003.66-1.4l1.77-3.49a3.18 3.18 0 00-1.52-4.22zM10 14.5v-5l4.5 2.5-4.5 2.5z" />
    </svg>
  );
}

export default function SidebarNav({
  activeView,
  onViewChange,
  userProfile,
  isCollapsed = false,
}) {
  const [channels, setChannels] = useState([]);
  const [showAllSubs, setShowAllSubs] = useState(false);

  useEffect(() => {
    let isMounted = true;
    window.api?.library?.getSubscribedChannels().then((res) => {
      if (isMounted && res?.ok && Array.isArray(res.channels)) {
        setChannels(res.channels);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [userProfile?.isLoggedIn]);

  const displayedChannels = showAllSubs ? channels : channels.slice(0, 7);

  if (isCollapsed) {
    return (
      <div className="w-18 h-full bg-[#0b0b0e] border-r border-white/5 flex flex-col items-center py-3 select-none flex-shrink-0 text-white z-20 gap-3">
        <button
          onClick={() => onViewChange("videos")}
          className={`flex flex-col items-center justify-center gap-1.5 w-16 py-3 rounded-xl transition-all ${
            activeView === "videos"
              ? "bg-white/15 text-white font-semibold"
              : "text-white/70 hover:text-white hover:bg-white/5"
          }`}
          title="Home"
        >
          <Home size={22} />
          <span className="text-[10px] tracking-tight">Home</span>
        </button>

        <button
          onClick={() => onViewChange("shorts")}
          className={`flex flex-col items-center justify-center gap-1.5 w-16 py-3 rounded-xl transition-all ${
            activeView === "shorts"
              ? "bg-white/15 text-white font-semibold"
              : "text-white/70 hover:text-white hover:bg-white/5"
          }`}
          title="Shorts"
        >
          <ShortsSvgIcon active={activeView === "shorts"} className="w-5 h-5" />
          <span className="text-[10px] tracking-tight">Shorts</span>
        </button>

        <button
          onClick={() => onViewChange("subscriptions")}
          className={`flex flex-col items-center justify-center gap-1.5 w-16 py-3 rounded-xl transition-all ${
            activeView === "subscriptions"
              ? "bg-white/15 text-white font-semibold"
              : "text-white/70 hover:text-white hover:bg-white/5"
          }`}
          title="Subscriptions"
        >
          <History size={20} />
          <span className="text-[10px] tracking-tight">Subs</span>
        </button>

        <button
          onClick={() => onViewChange("history")}
          className={`flex flex-col items-center justify-center gap-1.5 w-16 py-3 rounded-xl transition-all ${
            activeView === "history" || activeView === "liked" || activeView === "watchlater"
              ? "bg-white/15 text-white font-semibold"
              : "text-white/70 hover:text-white hover:bg-white/5"
          }`}
          title="You"
        >
          <UserSquare size={20} />
          <span className="text-[10px] tracking-tight">You</span>
        </button>
      </div>
    );
  }

  return (
    <div className="w-60 h-full bg-[#0b0b0e] border-r border-white/5 flex flex-col justify-between select-none flex-shrink-0 text-white z-20">
      {/* Scrollable Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-1 custom-scrollbar">
        {/* Top: Home & Shorts */}
        <div className="flex flex-col gap-0.5">
          <button
            onClick={() => onViewChange("videos")}
            className={`flex items-center gap-4 px-3 py-2.5 rounded-xl text-sm transition-all group ${
              activeView === "videos"
                ? "bg-white/15 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/5 font-medium"
            }`}
          >
            <Home
              size={20}
              className={activeView === "videos" ? "text-white" : "text-white/70 group-hover:text-white"}
            />
            <span className="truncate">Home</span>
          </button>

          <button
            onClick={() => onViewChange("shorts")}
            className={`flex items-center gap-4 px-3 py-2.5 rounded-xl text-sm transition-all group ${
              activeView === "shorts"
                ? "bg-white/15 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/5 font-medium"
            }`}
          >
            <ShortsSvgIcon
              active={activeView === "shorts"}
              className={`w-5 h-5 ${activeView === "shorts" ? "text-red-500" : "text-white/70 group-hover:text-white"}`}
            />
            <span className="truncate">Shorts</span>
          </button>

          <button
            onClick={() => onViewChange("search")}
            className={`flex items-center gap-4 px-3 py-2.5 rounded-xl text-sm transition-all group ${
              activeView === "search"
                ? "bg-white/15 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/5 font-medium"
            }`}
          >
            <Search
              size={20}
              className={activeView === "search" ? "text-white" : "text-white/70 group-hover:text-white"}
            />
            <span className="truncate">Search</span>
          </button>
        </div>

        {/* Divider */}
        <div className="border-b border-white/10 my-2 mx-1" />

        {/* Subscriptions Section */}
        <div className="flex flex-col gap-0.5">
          <button
            onClick={() => onViewChange("subscriptions")}
            className={`flex items-center justify-between px-3 py-2 text-sm font-bold transition-colors w-full text-left group ${
              activeView === "subscriptions" ? "text-white" : "text-white/90 hover:text-white"
            }`}
          >
            <div className="flex items-center gap-1.5">
              <span>Subscriptions</span>
              <ChevronRight size={15} className="text-white/60 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          {channels.length === 0 ? (
            <div className="px-3 py-2 text-xs text-white/40 italic">
              {userProfile?.isLoggedIn ? "Loading channels..." : "Sign in to view subscriptions"}
            </div>
          ) : (
            <>
              {displayedChannels.map((ch) => (
                <button
                  key={ch.id || ch.title}
                  onClick={() => onViewChange("channel", { channelId: ch.id, channelTitle: ch.title })}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-white/80 hover:text-white hover:bg-white/5 transition-all group w-full text-left"
                >
                  <div className="w-6 h-6 rounded-full overflow-hidden bg-neutral-800 flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white border border-white/10">
                    {ch.thumbnail ? (
                      <img
                        src={ch.thumbnail}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      ch.title?.charAt(0) || "C"
                    )}
                  </div>
                  <span className="truncate flex-1 text-white/90 group-hover:text-white">{ch.title}</span>
                  {ch.title.toLowerCase().includes("marvel") ? (
                    <Radio size={12} className="text-red-500 animate-pulse flex-shrink-0" />
                  ) : ch.title.toLowerCase().includes("armaan") ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0" />
                  ) : null}
                </button>
              ))}

              {channels.length > 7 && (
                <button
                  onClick={() => setShowAllSubs(!showAllSubs)}
                  className="px-3 py-1.5 text-xs font-semibold text-white/50 hover:text-white text-left transition-colors"
                >
                  {showAllSubs ? "Show fewer" : `Show ${channels.length - 7} more`}
                </button>
              )}
            </>
          )}
        </div>

        {/* Divider */}
        <div className="border-b border-white/10 my-2 mx-1" />

        {/* You Section */}
        <div className="flex flex-col gap-0.5">
          <button
            onClick={() => onViewChange("history")}
            className="flex items-center justify-between px-3 py-2 text-sm font-bold text-white hover:text-white/80 transition-colors w-full text-left group"
          >
            <div className="flex items-center gap-1.5">
              <span>You</span>
              <ChevronRight size={15} className="text-white/60 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </button>

          <button
            onClick={() => onViewChange("settings")}
            className="flex items-center gap-4 px-3 py-2 rounded-xl text-xs font-medium text-white/80 hover:text-white hover:bg-white/5 transition-all group w-full text-left"
          >
            <UserSquare size={18} className="text-white/70 group-hover:text-white" />
            <span className="truncate">{userProfile?.name || "Your channel"}</span>
          </button>

          <button
            onClick={() => onViewChange("history")}
            className={`flex items-center gap-4 px-3 py-2 rounded-xl text-xs font-medium transition-all group w-full text-left ${
              activeView === "history"
                ? "bg-white/15 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <History size={18} className={activeView === "history" ? "text-white" : "text-white/70 group-hover:text-white"} />
            <span className="truncate">History</span>
          </button>

          <button
            onClick={() => onViewChange("playlists")}
            className={`flex items-center gap-4 px-3 py-2 rounded-xl text-xs font-medium transition-all group w-full text-left ${
              activeView === "playlists"
                ? "bg-white/15 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <ListVideo size={18} className={activeView === "playlists" ? "text-white" : "text-white/70 group-hover:text-white"} />
            <span className="truncate">Playlists</span>
          </button>

          <button
            onClick={() => onViewChange("watchlater")}
            className={`flex items-center gap-4 px-3 py-2 rounded-xl text-xs font-medium transition-all group w-full text-left ${
              activeView === "watchlater"
                ? "bg-white/15 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <Clock size={18} className={activeView === "watchlater" ? "text-white" : "text-white/70 group-hover:text-white"} />
            <span className="truncate">Watch Later</span>
          </button>

          <button
            onClick={() => onViewChange("liked")}
            className={`flex items-center gap-4 px-3 py-2 rounded-xl text-xs font-medium transition-all group w-full text-left ${
              activeView === "liked"
                ? "bg-white/15 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <ThumbsUp size={18} className={activeView === "liked" ? "text-white" : "text-white/70 group-hover:text-white"} />
            <span className="truncate">Liked videos</span>
          </button>

          <button
            onClick={() => onViewChange("history")}
            className="flex items-center gap-4 px-3 py-2 rounded-xl text-xs font-medium text-white/80 hover:text-white hover:bg-white/5 transition-all group w-full text-left"
          >
            <Download size={18} className="text-white/70 group-hover:text-white" />
            <span className="truncate">Downloads</span>
          </button>
        </div>

        {/* Divider */}
        <div className="border-b border-white/10 my-2 mx-1" />

        {/* More from iTube */}
        <div className="flex flex-col gap-0.5">
          <div className="px-3 py-1.5 text-xs font-bold text-white/45 tracking-wide">
            More from iTube
          </div>

          <button
            onClick={() => onViewChange("music")}
            className={`flex items-center gap-4 px-3 py-2 rounded-xl text-xs font-medium transition-all group w-full text-left ${
              activeView === "music"
                ? "bg-white/15 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <Music2 size={18} className="text-red-400 group-hover:text-red-300" />
            <span className="truncate font-semibold text-white/95">iMusic</span>
            <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded-full bg-red-600/30 text-red-400 font-bold uppercase tracking-wider">
              Music
            </span>
          </button>

          <button
            onClick={() => onViewChange("settings")}
            className={`flex items-center gap-4 px-3 py-2 rounded-xl text-xs font-medium transition-all group w-full text-left ${
              activeView === "settings"
                ? "bg-white/15 text-white font-semibold"
                : "text-white/80 hover:text-white hover:bg-white/5"
            }`}
          >
            <Settings size={18} className="text-white/70 group-hover:text-white" />
            <span className="truncate">Settings</span>
          </button>
        </div>
      </div>

      {/* Footer Branding */}
      <div className="px-4 py-3 border-t border-white/5 flex flex-col gap-0.5 text-[11px] text-white/30 bg-black/20">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-white/50">iTube Desktop</span>
          <span className="text-[10px]">v1.0.0</span>
        </div>
        <p className="text-[10px] text-white/20">Unified Videos, Shorts & Music</p>
      </div>
    </div>
  );
}
