import React, { useState, useEffect } from "react";
import { History, ThumbsUp, Bell, Download, Trash2 } from "lucide-react";

export default function LibraryVideosView({ onSelectVideo }) {
  const [activeTab, setActiveTab] = useState("history");
  const [history, setHistory] = useState([]);
  const [liked, setLiked] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadLibrary();
  }, [activeTab]);

  const loadLibrary = async () => {
    setIsLoading(true);
    const lib = await window.api?.library?.get();
    if (lib) {
      setHistory(lib.history || []);
      setLiked(lib.likedVideos || []);
    }

    if (activeTab === "subscriptions") {
      const subs = await window.api?.feed?.getSubscriptions();
      if (subs?.ok) {
        setSubscriptions(subs.videos || []);
      }
    }
    setIsLoading(false);
  };

  const clearHistory = async () => {
    if (confirm("Are you sure you want to clear your entire watch history?")) {
      await window.api?.library?.clearHistory();
      setHistory([]);
    }
  };

  const TABS = [
    { id: "history", label: "History", icon: History, count: history.length },
    { id: "liked", label: "Liked Videos", icon: ThumbsUp, count: liked.length },
    { id: "subscriptions", label: "Subscriptions", icon: Bell },
  ];

  const currentList = activeTab === "history" ? history : activeTab === "liked" ? liked : subscriptions;

  return (
    <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar flex flex-col gap-6">
      {/* Library Navigation & Actions */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold backdrop-blur-md transition-all ${
                  isActive
                    ? "bg-white text-black shadow-md"
                    : "bg-white/5 hover:bg-white/10 text-white/70 border border-white/5"
                }`}
              >
                <Icon size={14} className={isActive ? "text-red-600" : "text-white/60"} />
                <span>{tab.label}</span>
                {tab.count != null && tab.count > 0 && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isActive ? "bg-black/10 text-black" : "bg-white/10 text-white/60"}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === "history" && history.length > 0 && (
          <button
            onClick={clearHistory}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/10 hover:bg-red-600/20 text-red-400 text-xs font-semibold border border-red-500/20 transition-all"
          >
            <Trash2 size={13} />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Content Grid / List */}
      {isLoading ? (
        <div className="text-center py-16 text-white/40 text-sm">Loading library...</div>
      ) : currentList.length === 0 ? (
        <div className="text-center py-16 text-white/40 text-sm">
          {activeTab === "history"
            ? "No watch history recorded yet. Watch videos to build your history."
            : activeTab === "liked"
            ? "No liked videos yet. Tap the Like button on any video."
            : "Sign in to view your subscriptions feed."}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {currentList.map((v) => (
            <div
              key={v.id}
              onClick={() => onSelectVideo(v.id)}
              className="group flex flex-col gap-3 cursor-pointer"
            >
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-neutral-900 border border-white/5 group-hover:border-white/15 transition-all shadow-md group-hover:shadow-2xl">
                <img
                  src={v.thumbnail}
                  alt={v.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {v.duration > 0 && (
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 font-mono text-[11px] font-semibold text-white/95 backdrop-blur-sm">
                    {Math.floor(v.duration / 60)}:
                    {(v.duration % 60 < 10 ? "0" : "") + (v.duration % 60)}
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1 px-0.5">
                <h3 className="text-sm font-semibold text-white/95 line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
                  {v.title}
                </h3>
                <p className="text-xs text-white/60 truncate">{v.channel}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
