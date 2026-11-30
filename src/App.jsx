import React, { useState, useEffect } from "react";
import TitleBar from "./components/layout/TitleBar";
import SidebarNav from "./components/layout/SidebarNav";
import HomeVideosView from "./components/views/HomeVideosView";
import WatchView from "./components/video/WatchView";
import ShortsView from "./components/shorts/ShortsView";
import SearchVideosView from "./components/views/SearchVideosView";
import LibraryVideosView from "./components/views/LibraryVideosView";
import SettingsVideosView from "./components/views/SettingsVideosView";
import MusicVideosView from "./components/views/MusicVideosView";
import { Maximize2, X } from "lucide-react";

export default function App() {
  const [activeView, setActiveView] = useState("videos");
  const [activeVideoId, setActiveVideoId] = useState(null);
  const [userProfile, setUserProfile] = useState({
    isLoggedIn: false,
    name: null,
    photo: null,
  });

  // Docked mini player state when user browses away from watch view
  const [miniPlayerId, setMiniPlayerId] = useState(null);

  useEffect(() => {
    // Check auth status
    window.api?.auth?.getStatus().then((profile) => {
      if (profile) setUserProfile(profile);
    });

    const unsub = window.api?.auth?.onAuthChanged((profile) => {
      if (profile) setUserProfile(profile);
    });

    return () => {
      if (unsub) unsub();
    };
  }, []);

  const handleSelectVideo = (videoId) => {
    setActiveVideoId(videoId);
    setActiveView("watch");
    setMiniPlayerId(null);
  };

  const handleViewChange = (viewId) => {
    // If user was watching a video and leaves watch view, activate mini-player
    if (activeView === "watch" && activeVideoId && viewId !== "watch") {
      setMiniPlayerId(activeVideoId);
    }
    setActiveView(viewId);
  };

  const handleLogin = () => {
    window.api?.auth?.login();
  };

  const handleLogout = () => {
    window.api?.auth?.logout();
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-[#08080a] text-white overflow-hidden font-sans select-none">
      {/* Top Titlebar with Frameless Window Controls */}
      <TitleBar
        userProfile={userProfile}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />

      {/* Main Body: Sidebar + Active View */}
      <div className="flex-1 flex overflow-hidden relative">
        <SidebarNav activeView={activeView} onViewChange={handleViewChange} />

        <div className="flex-1 flex flex-col overflow-hidden bg-[#0a0a0d] relative">
          {activeView === "videos" && (
            <HomeVideosView onSelectVideo={handleSelectVideo} />
          )}

          {activeView === "watch" && activeVideoId && (
            <WatchView
              videoId={activeVideoId}
              onSelectVideo={handleSelectVideo}
            />
          )}

          {activeView === "shorts" && <ShortsView />}

          {activeView === "search" && (
            <SearchVideosView onSelectVideo={handleSelectVideo} />
          )}

          {activeView === "library" && (
            <LibraryVideosView onSelectVideo={handleSelectVideo} />
          )}

          {activeView === "music" && (
            <MusicVideosView onOpenCompanionVideo={handleSelectVideo} />
          )}

          {activeView === "settings" && (
            <SettingsVideosView
              userProfile={userProfile}
              onLogin={handleLogin}
              onLogout={handleLogout}
            />
          )}

          {/* Floating MiniPlayer when browsing away from Watch View */}
          {miniPlayerId && activeView !== "watch" && (
            <div className="absolute bottom-6 right-6 w-80 aspect-video rounded-2xl overflow-hidden bg-black/90 backdrop-blur-xl border border-white/20 shadow-2xl z-50 flex items-center justify-center group animate-fade-in">
              <iframe
                src={`https://www.youtube.com/embed/${miniPlayerId}?autoplay=1&mute=0`}
                title="Mini Player"
                className="w-full h-full object-cover pointer-events-auto"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              />
              <div className="absolute top-2 right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                <button
                  onClick={() => {
                    setActiveView("watch");
                    setMiniPlayerId(null);
                  }}
                  className="p-1.5 rounded-lg bg-black/70 hover:bg-black text-white"
                  title="Expand to Watch View"
                >
                  <Maximize2 size={13} />
                </button>
                <button
                  onClick={() => setMiniPlayerId(null)}
                  className="p-1.5 rounded-lg bg-black/70 hover:bg-red-600 text-white"
                  title="Close Mini Player"
                >
                  <X size={13} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
