import React, { useState, useEffect } from "react";
import TitleBar from "./components/layout/TitleBar";
import SidebarNav from "./components/layout/SidebarNav";
import HomeVideosView from "./components/views/HomeVideosView";
import WatchView from "./components/video/WatchView";
import ShortsView from "./components/shorts/ShortsView";
import SearchVideosView from "./components/views/SearchVideosView";
import HistoryView from "./components/views/HistoryView";
import SubscriptionsView from "./components/views/SubscriptionsView";
import LikedVideosView from "./components/views/LikedVideosView";
import WatchLaterView from "./components/views/WatchLaterView";
import ChannelView from "./components/views/ChannelView";
import PlaylistDetailView from "./components/views/PlaylistDetailView";
import AlbumDetailView from "./components/views/AlbumDetailView";
import SettingsVideosView from "./components/views/SettingsVideosView";
import MusicVideosView from "./components/views/MusicVideosView";
import ErrorBoundary from "./components/ErrorBoundary";
import { Maximize2, X, Play } from "lucide-react";

export default function App() {
  const [activeView, setActiveView] = useState("videos");
  const [activeVideoId, setActiveVideoId] = useState(null);
  const [initialShortId, setInitialShortId] = useState(null);
  const [selectedChannelId, setSelectedChannelId] = useState(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null);
  const [selectedAlbumId, setSelectedAlbumId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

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

  const [isWatchDrawerOpen, setIsWatchDrawerOpen] = useState(false);

  const handleSelectVideo = (videoId) => {
    setActiveVideoId(videoId);
    setActiveView("watch");
    setMiniPlayerId(null);
    setIsWatchDrawerOpen(false);
  };

  const handleSelectShort = (shortId) => {
    setInitialShortId(shortId);
    setActiveView("shorts");
    setMiniPlayerId(null);
  };

  const handleSelectChannel = (channelId) => {
    setSelectedChannelId(channelId);
    setActiveView("channel");
  };

  const handleSelectPlaylist = (playlistId) => {
    setSelectedPlaylistId(playlistId);
    setActiveView("playlists");
  };

  const handleSelectAlbum = (albumId) => {
    setSelectedAlbumId(albumId);
    setActiveView("album");
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    setActiveView("search");
  };

  const handleViewChange = (viewId, extraData) => {
    // If user was watching a video and leaves watch view, activate mini-player
    if (activeView === "watch" && activeVideoId && viewId !== "watch") {
      setMiniPlayerId(activeVideoId);
    }

    if (viewId === "channel" && extraData?.channelId) {
      setSelectedChannelId(extraData.channelId);
    }
    if (viewId === "playlists" && extraData?.playlistId) {
      setSelectedPlaylistId(extraData.playlistId);
    }
    if (viewId === "album" && extraData?.albumId) {
      setSelectedAlbumId(extraData.albumId);
    }
    if (viewId === "search" && extraData?.searchQuery) {
      setSearchQuery(extraData.searchQuery);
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
      {/* Top Titlebar with YouTube-styled Search, Controls & Profile */}
      <TitleBar
        userProfile={userProfile}
        onLogin={handleLogin}
        onLogout={handleLogout}
        onSearch={handleSearch}
        onToggleSidebar={() => {
          if (activeView === "watch") {
            setIsWatchDrawerOpen(!isWatchDrawerOpen);
          } else {
            setIsSidebarCollapsed(!isSidebarCollapsed);
          }
        }}
      />

      {/* Slide-out Drawer Overlay on Watch View (Matches Image 2) */}
      {activeView === "watch" && isWatchDrawerOpen && (
        <>
          <div
            onClick={() => setIsWatchDrawerOpen(false)}
            className="fixed inset-0 top-14 bg-black/60 backdrop-blur-xs z-40 transition-opacity"
          />
          <div className="fixed top-14 bottom-0 left-0 w-60 z-50 bg-[#0b0b0e] border-r border-white/10 shadow-2xl animate-in slide-in-from-left duration-200">
            <SidebarNav
              activeView={activeView}
              onViewChange={(v, d) => {
                setIsWatchDrawerOpen(false);
                handleViewChange(v, d);
              }}
              userProfile={userProfile}
              isCollapsed={false}
            />
          </div>
        </>
      )}

      {/* Main Body: Sidebar + Active View */}
      <div className="flex-1 flex overflow-hidden relative">
        {activeView !== "watch" && (
          <SidebarNav
            activeView={activeView}
            onViewChange={handleViewChange}
            userProfile={userProfile}
            isCollapsed={isSidebarCollapsed}
          />
        )}

        <div className="flex-1 flex flex-col overflow-hidden bg-[#0a0a0d] relative">
          <ErrorBoundary onReset={() => setActiveView("videos")}>
            {activeView === "videos" && (
              <HomeVideosView
                onSelectVideo={handleSelectVideo}
                onSelectShort={handleSelectShort}
                onSelectChannel={handleSelectChannel}
                onNavigateToShorts={() => setActiveView("shorts")}
              />
            )}

            {activeView === "watch" && activeVideoId && (
              <WatchView
                videoId={activeVideoId}
                onSelectVideo={handleSelectVideo}
                onSelectShort={handleSelectShort}
                onSelectChannel={handleSelectChannel}
              />
            )}

            {activeView === "shorts" && (
              <ShortsView
                initialShortId={initialShortId}
                onSelectChannel={handleSelectChannel}
              />
            )}

            {activeView === "history" && (
              <HistoryView
                onSelectVideo={handleSelectVideo}
                onSelectChannel={handleSelectChannel}
              />
            )}

            {activeView === "subscriptions" && (
              <SubscriptionsView
                onSelectVideo={handleSelectVideo}
                onSelectChannel={handleSelectChannel}
                userProfile={userProfile}
              />
            )}

            {activeView === "liked" && (
              <LikedVideosView
                onSelectVideo={handleSelectVideo}
                onSelectChannel={handleSelectChannel}
                userProfile={userProfile}
              />
            )}

            {activeView === "watchlater" && (
              <WatchLaterView
                onSelectVideo={handleSelectVideo}
                onSelectChannel={handleSelectChannel}
                userProfile={userProfile}
              />
            )}

            {activeView === "channel" && (
              <ChannelView
                channelId={selectedChannelId || "UCvC4D8onUfXzvjTOM-dBfEA"}
                onSelectVideo={handleSelectVideo}
                onSelectShort={handleSelectShort}
                onSelectPlaylist={handleSelectPlaylist}
              />
            )}

            {activeView === "playlists" && (
              <PlaylistDetailView
                playlistId={selectedPlaylistId || "PLMC9KNkIncKtPzgY-5rmhvj7fax8fdxoj"}
                onSelectVideo={handleSelectVideo}
                onSelectChannel={handleSelectChannel}
              />
            )}

            {activeView === "album" && (
              <AlbumDetailView
                albumId={selectedAlbumId}
                onSelectVideo={handleSelectVideo}
                onSelectChannel={handleSelectChannel}
              />
            )}

            {activeView === "search" && (
              <SearchVideosView
                initialQuery={searchQuery}
                onSelectVideo={handleSelectVideo}
                onSelectChannel={handleSelectChannel}
              />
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
          </ErrorBoundary>

          {/* Floating MiniPlayer when browsing away from Watch View */}
          {miniPlayerId && activeView !== "watch" && (
            <div className="absolute bottom-6 right-6 w-80 aspect-video rounded-2xl overflow-hidden bg-black/95 backdrop-blur-xl border border-white/20 shadow-2xl z-50 flex items-center justify-center group animate-fade-in">
              <img
                src={`https://i.ytimg.com/vi/${miniPlayerId}/hqdefault.jpg`}
                alt="Mini Player"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40 flex items-center justify-center">
                <button
                  onClick={() => {
                    setActiveView("watch");
                    setMiniPlayerId(null);
                  }}
                  className="w-12 h-12 rounded-full bg-red-600 hover:bg-red-500 flex items-center justify-center text-white shadow-xl hover:scale-110 transition-all"
                  title="Resume in Watch View"
                >
                  <Play size={20} className="fill-white ml-0.5" />
                </button>
              </div>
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
