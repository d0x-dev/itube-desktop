import React, { useEffect, useState, useRef } from "react";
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
  Compass,
  Library,
  Zap,
  Menu,
  X,
} from "lucide-react";

// YouTube-style Shorts icon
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

// Channel avatar with initial fallback
function ChannelAvatar({ thumbnail, title, size = 24 }) {
  const initial = title?.charAt(0)?.toUpperCase() || "C";
  const colorIndex = title ? title.charCodeAt(0) % 8 : 0;
  const colors = [
    "bg-red-500",
    "bg-orange-500",
    "bg-amber-500",
    "bg-emerald-500",
    "bg-cyan-500",
    "bg-blue-500",
    "bg-indigo-500",
    "bg-violet-500",
  ];

  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center font-bold text-white border border-white/10 bg-neutral-800"
    >
      {thumbnail ? (
        <img
          src={thumbnail}
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        <div
          style={{ fontSize: Math.round(size * 0.42) }}
          className={`${colors[colorIndex]} w-full h-full flex items-center justify-center`}
        >
          {initial}
        </div>
      )}
    </div>
  );
}

// Live badge indicator
function LiveBadge({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-red-600 text-[10px] font-bold text-white animate-pulse ${className}`}>
      <Zap size={8} className="flex-shrink-0" />
      <span>LIVE</span>
    </span>
  );
}

// Navigation item with active pill indicator
function NavItem({ icon: Icon, label, isActive, onClick, badge, className = "", iconClassName = "" }) {
  return (
    <button
      onClick={onClick}
      className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all w-full text-left ${
        isActive
          ? "bg-white/15 text-white font-semibold before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-1 before:h-8 before:bg-red-500 before:rounded-r-full"
          : "text-white/80 hover:text-white hover:bg-white/5"
      } ${className}`}
    >
      <Icon
        size={20}
        className={`flex-shrink-0 ${isActive ? "text-white" : "text-white/70 group-hover:text-white"} ${iconClassName}`}
      />
      <span className="truncate flex-1">{label}</span>
      {badge && (
        <span className="flex-shrink-0 ml-auto">{badge}</span>
      )}
    </button>
  );
}

// Section header with optional chevron
function SectionHeader({ label, onClick, showChevron = false, isExpanded = true, className = "" }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center justify-between px-3 py-2 text-sm font-bold transition-colors w-full text-left group ${className}`}
    >
      <div className="flex items-center gap-1.5">
        <span>{label}</span>
        {showChevron && (
          <ChevronRight
            size={15}
            className={`text-white/60 transition-transform ${isExpanded ? "rotate-90" : ""}`}
          />
        )}
      </div>
    </button>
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
  const [isYouExpanded, setIsYouExpanded] = useState(true);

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

  // Helper to check if activeView is in "You" section
  const isYouView = ["history", "playlists", "watchlater", "liked", "downloads"].includes(activeView);

  if (isCollapsed) {
    return (
      <div className="w-[72px] h-full bg-[#0b0b0e] border-r border-white/5 flex flex-col items-center py-3 select-none flex-shrink-0 text-white z-20 gap-3">
        <NavItem
          icon={Home}
          label="Home"
          isActive={activeView === "videos"}
          onClick={() => onViewChange("videos")}
          className="flex flex-col gap-1.5 w-16 px-1 py-3 justify-center text-[10px]"
          iconClassName="w-5 h-5"
        />

        <NavItem
          icon={ShortsSvgIcon}
          label="Shorts"
          isActive={activeView === "shorts"}
          onClick={() => onViewChange("shorts")}
          className="flex flex-col gap-1.5 w-16 px-1 py-3 justify-center text-[10px]"
          iconClassName="w-5 h-5"
        />

        <NavItem
          icon={Library}
          label="Subs"
          isActive={activeView === "subscriptions"}
          onClick={() => onViewChange("subscriptions")}
          className="flex flex-col gap-1.5 w-16 px-1 py-3 justify-center text-[10px]"
          iconClassName="w-5 h-5"
        />

        <NavItem
          icon={UserSquare}
          label="You"
          isActive={isYouView}
          onClick={() => onViewChange("history")}
          className="flex flex-col gap-1.5 w-16 px-1 py-3 justify-center text-[10px]"
          iconClassName="w-5 h-5"
        />
      </div>
    );
  }

  return (
    <div className="w-60 h-full bg-[#0b0b0e] border-r border-white/5 flex flex-col justify-between select-none flex-shrink-0 text-white z-20 transition-all duration-300">
      {/* Scrollable Navigation List */}
      <div className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-1 custom-scrollbar">
        {/* Top Navigation: Home, Shorts, Explore, Search */}
        <div className="flex flex-col gap-0.5">
          <NavItem
            icon={Home}
            label="Home"
            isActive={activeView === "videos"}
            onClick={() => onViewChange("videos")}
          />
          <NavItem
            icon={ShortsSvgIcon}
            label="Shorts"
            isActive={activeView === "shorts"}
            onClick={() => onViewChange("shorts")}
            iconClassName="w-5 h-5"
          />
          <NavItem
            icon={Compass}
            label="Explore"
            isActive={activeView === "explore"}
            onClick={() => onViewChange("explore")}
          />
          <NavItem
            icon={Search}
            label="Search"
            isActive={activeView === "search"}
            onClick={() => onViewChange("search")}
          />
        </div>

        {/* Divider */}
        <div className="border-b border-white/10 my-2 mx-1" />

        {/* Subscriptions Section */}
        <div className="flex flex-col gap-0.5">
          <SectionHeader
            label="Subscriptions"
            onClick={() => onViewChange("subscriptions")}
            showChevron={true}
            isExpanded={showAllSubs}
            className="text-white/90 hover:text-white"
          />

          {channels.length === 0 ? (
            <div className="px-3 py-2 text-xs text-white/40 italic">
              {userProfile?.isLoggedIn ? "Loading channels..." : "Sign in to view subscriptions"}
            </div>
          ) : (
            <>
              {displayedChannels.map((ch) => {
                const isLive = ch.isLive === true; // Assuming channel data might have isLive
                return (
                  <button
                    key={ch.id || ch.title}
                    onClick={() => onViewChange("channel", { channelId: ch.id, channelTitle: ch.title })}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-white/80 hover:text-white hover:bg-white/5 transition-all group w-full text-left"
                  >
                    <ChannelAvatar thumbnail={ch.thumbnail} title={ch.title} size={24} />
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <span className="truncate text-white/90 group-hover:text-white">{ch.title}</span>
                      {isLive && <LiveBadge className="mt-0.5" />}
                    </div>
                  </button>
                );
              })}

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

        {/* You Section - Collapsible */}
        <div className="flex flex-col gap-0.5">
          <SectionHeader
            label="You"
            onClick={() => setIsYouExpanded(!isYouExpanded)}
            showChevron={true}
            isExpanded={isYouExpanded}
            className="text-white/90 hover:text-white"
          />

          {isYouExpanded && (
            <>
              <NavItem
                icon={UserSquare}
                label={userProfile?.name || "Your channel"}
                isActive={activeView === "settings" || activeView === "channel"}
                onClick={() => onViewChange("settings")}
                iconClassName="w-5 h-5"
              />
              <NavItem
                icon={History}
                label="History"
                isActive={activeView === "history"}
                onClick={() => onViewChange("history")}
              />
              <NavItem
                icon={ListVideo}
                label="Playlists"
                isActive={activeView === "playlists"}
                onClick={() => onViewChange("playlists")}
              />
              <NavItem
                icon={Clock}
                label="Watch Later"
                isActive={activeView === "watchlater"}
                onClick={() => onViewChange("watchlater")}
              />
              <NavItem
                icon={ThumbsUp}
                label="Liked videos"
                isActive={activeView === "liked"}
                onClick={() => onViewChange("liked")}
              />
              <NavItem
                icon={Download}
                label="Downloads"
                isActive={activeView === "downloads"}
                onClick={() => onViewChange("downloads")}
              />
            </>
          )}
        </div>

        {/* Divider */}
        <div className="border-b border-white/10 my-2 mx-1" />

        {/* More from iTube */}
        <div className="flex flex-col gap-0.5">
          <div className="px-3 py-1.5 text-xs font-bold text-white/45 tracking-wide">
            More from iTube
          </div>

          <NavItem
            icon={Music2}
            label="iMusic"
            isActive={activeView === "music"}
            onClick={() => onViewChange("music")}
            badge={
              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-red-600/30 text-red-400 font-bold uppercase tracking-wider">
                Music
              </span>
            }
            iconClassName="text-red-400"
          />
          <NavItem
            icon={Settings}
            label="Settings"
            isActive={activeView === "settings"}
            onClick={() => onViewChange("settings")}
          />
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
