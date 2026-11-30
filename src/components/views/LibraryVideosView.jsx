import React, { useState, useEffect } from "react";
import { History, ThumbsUp, Clock, Bell, Users, Trash2 } from "lucide-react";

export default function LibraryVideosView({ onSelectVideo, initialTab = "history" }) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [history, setHistory] = useState([]);
  const [liked, setLiked] = useState([]);
  const [watchLater, setWatchLater] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [channels, setChannels] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    loadTabContent();
  }, [activeTab]);

  // Initial load of counts
  useEffect(() => {
    window.api?.library?.getHistory().then((res) => {
      if (res?.ok && res.history) setHistory(res.history);
    });
    window.api?.library?.getLiked().then((res) => {
      if (res?.ok && res.liked) setLiked(res.liked);
    });
    window.api?.library?.getWatchLater().then((res) => {
      if (res?.ok && res.watchLater) setWatchLater(res.watchLater);
    });
    window.api?.library?.getSubscribedChannels().then((res) => {
      if (res?.ok && res.channels) setChannels(res.channels);
    });
  }, []);

  const loadTabContent = async () => {
    setIsLoading(true);
    try {
      if (activeTab === "history") {
        const res = await window.api?.library?.getHistory();
        if (res?.ok) setHistory(res.history || []);
      } else if (activeTab === "liked") {
        const res = await window.api?.library?.getLiked();
        if (res?.ok) setLiked(res.liked || []);
      } else if (activeTab === "watchlater") {
        const res = await window.api?.library?.getWatchLater();
        if (res?.ok) setWatchLater(res.watchLater || []);
      } else if (activeTab === "subscriptions") {
        const subs = await window.api?.feed?.getSubscriptions();
        if (subs?.ok) setSubscriptions(subs.videos || []);
      } else if (activeTab === "channels") {
        const ch = await window.api?.library?.getSubscribedChannels();
        if (ch?.ok) setChannels(ch.channels || []);
      }
    } catch (e) {
      console.error("Library tab load error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = async () => {
    if (confirm("Are you sure you want to clear your local watch history?")) {
      await window.api?.library?.clearHistory();
      setHistory([]);
    }
  };

  const TABS = [
    { id: "history", label: "History", icon: History, count: history.length },
    { id: "liked", label: "Liked Videos", icon: ThumbsUp, count: liked.length },
    { id: "watchlater", label: "Watch Later", icon: Clock, count: watchLater.length },
    { id: "subscriptions", label: "Subscriptions", icon: Bell, count: subscriptions.length },
    { id: "channels", label: "Channels", icon: Users, count: channels.length },
  ];

  const currentList =
    activeTab === "history"
      ? history
      : activeTab === "liked"
      ? liked
      : activeTab === "watchlater"
      ? watchLater
      : activeTab === "subscriptions"
      ? subscriptions
      : channels;

  return (
    <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar flex flex-col gap-6">
      {/* Library Navigation & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-2.5">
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
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive ? "bg-black/10 text-black" : "bg-white/10 text-white/60"
                    }`}
                  >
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
        <div className="text-center py-16 text-white/40 text-sm">Loading {activeTab}...</div>
      ) : currentList.length === 0 ? (
        <div className="text-center py-16 text-white/40 text-sm">
          {activeTab === "history"
            ? "No watch history recorded yet."
            : activeTab === "liked"
            ? "No liked videos yet."
            : activeTab === "watchlater"
            ? "No videos saved to Watch Later."
            : activeTab === "subscriptions"
            ? "No recent subscription uploads."
            : "No subscribed channels found."}
        </div>
      ) : activeTab === "channels" ? (
        /* Subscribed Channels Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {channels.map((c) => (
            <div
              key={c.id}
              className="flex items-center gap-4 p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all group"
            >
              <div className="w-14 h-14 rounded-full bg-neutral-800 border border-white/10 overflow-hidden flex items-center justify-center font-bold text-lg text-white flex-shrink-0">
                {c.thumbnail ? (
                  <img
                    src={c.thumbnail}
                    alt={c.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  c.title.charAt(0)
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-white truncate group-hover:text-red-400 transition-colors">
                  {c.title}
                </h4>
                <p className="text-xs text-white/50 truncate mt-0.5">{c.subscribers || "Subscribed"}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Video Grid for History, Liked, Watch Later, Subscriptions */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {currentList.map((v) => (
            <div
              key={v.id}
              onClick={() => onSelectVideo(v.id)}
              className="group flex flex-col gap-3 cursor-pointer"
            >
              <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-neutral-900 border border-white/5 group-hover:border-white/15 transition-all shadow-md group-hover:shadow-2xl flex items-center justify-center">
                <img
                  src={v.thumbnail || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`}
                  alt={v.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {(v.duration > 0 || v.durationText) && (
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 font-mono text-[11px] font-semibold text-white/95 backdrop-blur-sm">
                    {v.durationText ||
                      `${Math.floor(v.duration / 60)}:${
                        (v.duration % 60 < 10 ? "0" : "") + (v.duration % 60)
                      }`}
                  </span>
                )}
                {v.isShort && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-red-600 font-bold text-[10px] text-white uppercase tracking-wider">
                    Short
                  </span>
                )}
              </div>
              <div className="flex flex-col gap-1 px-0.5">
                <h3 className="text-sm font-semibold text-white/95 line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
                  {v.title}
                </h3>
                <p className="text-xs text-white/60 truncate font-medium">{v.channel}</p>
                {(v.views || v.uploaded) && (
                  <p className="text-[11px] text-white/40">
                    {v.views && `${v.views}`} {v.uploaded && `• ${v.uploaded}`}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
