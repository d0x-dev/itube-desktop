import React, { useState, useRef, useEffect } from "react";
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
  Settings,
  User,
  History,
  ListMusic,
  Crown,
  ShoppingBag,
  Moon,
  Sun,
  Monitor,
  ChevronDown,
} from "lucide-react";

export default function TitleBar({
  userProfile,
  onLogin,
  onLogout,
  onSearch,
  onToggleSidebar,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showVoiceSearch, setShowVoiceSearch] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const searchInputRef = useRef(null);
  const suggestionsRef = useRef(null);
  const notificationsRef = useRef(null);
  const userMenuRef = useRef(null);

  const minimize = () => window.api?.window?.minimize();
  const maximize = () => window.api?.window?.maximize();
  const close = () => window.api?.window?.close();

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    if (searchTerm.trim() && onSearch) {
      onSearch(searchTerm.trim());
      setShowSuggestions(false);
    }
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setShowSuggestions(value.trim().length > 0);

    // Fetch autocomplete suggestions
    if (value.trim().length >= 2) {
      const timeout = setTimeout(() => {
        window.api?.search?.getSuggestions(value).then((sug) => {
          if (Array.isArray(sug)) setSuggestions(sug.slice(0, 8));
        });
      }, 200);
      return () => clearTimeout(timeout);
    } else {
      setSuggestions([]);
    }
  };

  const handleSuggestionClick = (suggestion) => {
    setSearchTerm(suggestion);
    handleSearchSubmit({ preventDefault: () => {} });
    searchInputRef.current?.blur();
  };

  const handleFocus = () => {
    if (searchTerm.trim().length > 0) {
      setShowSuggestions(true);
    }
  };

  const handleBlur = () => {
    setTimeout(() => setShowSuggestions(false), 150);
  };

  // Click outside handlers
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target) && e.target !== searchInputRef.current) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Voice search simulation
  const startVoiceSearch = () => {
    setShowVoiceSearch(true);
    setIsListening(true);
    setTimeout(() => {
      setIsListening(false);
    }, 3000);
  };

  const stopVoiceSearch = () => {
    setShowVoiceSearch(false);
    setIsListening(false);
  };

  return (
    <>
      {/* Top Titlebar with YouTube-styled Search, Controls & Profile */}
      <div className="h-14 w-full flex items-center justify-between px-4 bg-[#0a0a0d] border-b border-white/5 select-none z-50 drag-region">
        {/* Left: Hamburger Menu & Brand */}
        <div className="flex items-center gap-4 no-drag">
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
            title="Toggle Sidebar"
            aria-label="Toggle Sidebar"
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
        <div className="flex-1 max-w-2xl px-4 flex items-center justify-center no-drag relative">
          <div ref={suggestionsRef} className="w-full max-w-xl flex items-center gap-2.5 relative">
            <form onSubmit={handleSearchSubmit} className="relative flex-1 flex items-center">
              <div className="relative flex-1">
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search"
                  value={searchTerm}
                  onChange={handleSearchChange}
                  onFocus={handleFocus}
                  onBlur={handleBlur}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setShowSuggestions(false);
                      e.target.blur();
                    }
                  }}
                  className="w-full h-10 rounded-full border border-white/20 bg-neutral-900/90 focus-within:border-blue-500 pl-10 pr-14 py-2 text-sm text-white placeholder-white/40 outline-none transition-all shadow-inner bg-clip-padding"
                  autoComplete="off"
                  spellCheck={false}
                />
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40 pointer-events-none" />
              </div>

              {/* Submit/Search Button */}
              <button
                type="submit"
                className="absolute right-0 top-0 bottom-0 w-12 rounded-r-full bg-white/10 hover:bg-white/15 border-l border-white/15 flex items-center justify-center text-white/70 hover:text-white transition-colors"
                title="Search"
                aria-label="Search"
              >
                <Search size={17} />
              </button>
            </form>

            {/* Voice Search Button */}
            <button
              type="button"
              onClick={startVoiceSearch}
              onMouseDown={(e) => e.preventDefault()}
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors flex-shrink-0"
              title="Search with your voice"
              aria-label="Voice search"
            >
              <Mic size={18} className={isListening ? "text-red-400 animate-pulse" : "text-white/80"} />
            </button>

            {/* Autocomplete Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1.5 bg-neutral-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-150">
                {suggestions.map((s, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSuggestionClick(s)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors border-b border-white/5 last:border-0"
                  >
                    <Search size={14} className="text-white/40 flex-shrink-0" />
                    <span className="truncate">{s}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Voice Search Modal Overlay */}
          {showVoiceSearch && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200" onClick={stopVoiceSearch}>
              <div className="bg-neutral-900/95 backdrop-blur-xl border border-white/10 rounded-3xl p-10 text-center shadow-2xl animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
                <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 transition-all ${isListening ? "bg-red-500/20 animate-pulse ring-4 ring-red-500/30" : "bg-white/10"}`}>
                  <Mic size={48} className={isListening ? "text-red-400" : "text-white/80"} />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{isListening ? "Listening..." : "Tap to speak"}</h3>
                <p className="text-white/60 text-sm">{isListening ? "Speak now..." : "Click the microphone to start voice search"}</p>
                <button
                  onClick={stopVoiceSearch}
                  className="mt-6 px-6 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-semibold transition-colors"
                >
                  {isListening ? "Cancel" : "Close"}
                </button>
              </div>
            </div>
          )}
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

          {/* Notifications Bell with Dropdown */}
          <div ref={notificationsRef} className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white/80 hover:text-white transition-colors relative"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell size={19} />
              <span className="absolute top-1 right-1 px-1.5 py-0.2 rounded-full bg-red-600 text-[10px] font-bold text-white shadow">
                7
              </span>
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-neutral-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-150">
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
                  <h3 className="text-sm font-bold text-white">Notifications</h3>
                  <button
                    onClick={() => setShowNotifications(false)}
                    className="text-white/50 hover:text-white text-xs px-2 py-1 rounded bg-white/10 hover:bg-white/20"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-96 overflow-y-auto custom-scrollbar">
                  {[
                    { title: "New video from TechChannel", time: "2 min ago", type: "video" },
                    { title: "Your comment got a reply", time: "15 min ago", type: "comment" },
                    { title: "Live now: Music Stream", time: "1 hour ago", type: "live" },
                    { title: "New Shorts from CreatorX", time: "3 hours ago", type: "shorts" },
                    { title: "You got a new subscriber!", time: "5 hours ago", type: "subscriber" },
                  ].map((notif, i) => (
                    <button key={i} className="w-full flex items-start gap-3 px-4 py-3 hover:bg-white/5 transition-colors border-b border-white/5 last:border-0">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${notif.type === "live" ? "bg-red-500/20 text-red-400" : notif.type === "shorts" ? "bg-red-500/20 text-red-400" : "bg-white/10 text-white/70"}`}>
                        {notif.type === "video" && <Play size={14} />}
                        {notif.type === "comment" && <MessageSquare size={14} />}
                        {notif.type === "live" && <Radio size={14} />}
                        {notif.type === "shorts" && <ShortsIcon size={14} />}
                        {notif.type === "subscriber" && <UserPlus size={14} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white/90">{notif.title}</p>
                        <p className="text-[11px] text-white/50 mt-0.5">{notif.time}</p>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="px-4 py-3 border-t border-white/10">
                  <button className="w-full text-center text-xs text-blue-400 hover:text-blue-300 font-medium">
                    View all notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Account / User Avatar with Dropdown Menu */}
          <div ref={userMenuRef} className="relative">
            {userProfile?.isLoggedIn ? (
              <div className="flex items-center gap-2 group cursor-pointer relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="w-8 h-8 rounded-full bg-emerald-700 border border-white/20 overflow-hidden flex items-center justify-center text-xs font-bold text-white shadow-md hover:scale-105 transition-transform"
                  aria-label="Account menu"
                >
                  {userProfile.photo ? (
                    <img src={userProfile.photo} alt={userProfile.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    userProfile.name?.charAt(0) || "D"
                  )}
                </button>
              </div>
            ) : (
              <button
                onClick={onLogin}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold backdrop-blur-md transition-all border border-white/10"
              >
                <LogIn size={14} className="text-red-400" />
                <span>Sign in</span>
              </button>
            )}

            {showUserMenu && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-neutral-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-150">
                {userProfile?.isLoggedIn ? (
                  <>
                    <div className="px-4 py-3 border-b border-white/10">
                      <p className="text-sm font-bold text-white truncate">{userProfile.name}</p>
                      <p className="text-[11px] text-white/50 truncate mt-0.5">{userProfile.email || "@username"}</p>
                    </div>
                    <nav className="py-1.5">
                      <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                        <User size={16} /> Your channel
                      </button>
                      <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                        <Crown size={16} /> Paid memberships
                      </button>
                      <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                        <ShoppingBag size={16} /> Purchases
                      </button>
                      <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                        <History size={16} /> Your data in YouTube
                      </button>
                      <hr className="border-white/10 mx-2 my-1.5" />
                      <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                        <Settings size={16} /> Settings
                      </button>
                      <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                        <Monitor size={16} /> Appearance
                      </button>
                      <hr className="border-white/10 mx-2 my-1.5" />
                      <button
                        onClick={onLogout}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                      >
                        <LogIn size={16} /> Sign out
                      </button>
                    </nav>
                  </>
                ) : (
                  <div className="py-1.5">
                    <button onClick={onLogin} className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-white/80 hover:bg-white/10 hover:text-white transition-colors">
                      <LogIn size={16} className="text-red-400" /> Sign in
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Window Controls (Native OS Style) */}
          <div className="flex items-center gap-1 ml-2 no-drag">
            <button onClick={minimize} className="w-9 h-9 flex items-center justify-center hover:bg-white/10 rounded transition-colors" title="Minimize" aria-label="Minimize">
              <Minus size={16} className="text-white/70" />
            </button>
            <button onClick={maximize} className="w-9 h-9 flex items-center justify-center hover:bg-white/10 rounded transition-colors" title="Maximize" aria-label="Maximize">
              <Square size={16} className="text-white/70" />
            </button>
            <button onClick={close} className="w-9 h-9 flex items-center justify-center hover:bg-red-500/20 hover:text-red-400 rounded transition-colors" title="Close" aria-label="Close">
              <X size={16} className="text-white/70" />
            </button>
          </div>
        </div>
      </div>

      {/* Import missing icons */}
      <style jsx>{`
        @keyframes fade-in {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes zoom-in-95 {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-in { animation: fade-in 0.15s ease-out forwards; }
        .animate-fade-in-0 { opacity: 0; animation: fade-in 0.15s ease-out forwards; }
        .animate-zoom-in-95 { animation: zoom-in-95 0.15s ease-out forwards; }
      `}</style>
    </>
  );
}

// Inline icons for notifications
function MessageSquare({ size = 14, className = "" }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} width={size} height={size}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>;
}
function ShortsIcon({ size = 14, className = "" }) {
  return <svg viewBox="0 0 24 24" fill="#ef4444" className={className} width={size} height={size}><path d="M17.77 10.32l-1.2-.5a3.16 3.16 0 00-4.08-1.57l-.37.16a3.18 3.18 0 00-1.89-2.07 3.17 3.17 0 00-3.66 1.4L4.8 11.23a3.18 3.18 0 001.52 4.22l1.2.5a3.16 3.16 0 004.08 1.57l.37-.16a3.18 3.18 0 001.89 2.07 3.17 3.17 0 003.66-1.4l1.77-3.49a3.18 3.18 0 00-1.52-4.22zM10 14.5v-5l4.5 2.5-4.5 2.5z" /></svg>;
}
function UserPlus({ size = 14, className = "" }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} width={size} height={size}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><line x1="19" y1="8" x2="19" y2="14"></line><line x1="22" y1="11" x2="16" y2="11"></line></svg>;
}