import React, { useState, useEffect } from "react";
import { History, Search, Trash2, Play, MoreVertical, X } from "lucide-react";

export default function HistoryView({ onSelectVideo, onSelectChannel }) {
  const [history, setHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const res = await window.api?.library?.getHistory();
      if (res?.ok && Array.isArray(res.history)) {
        setHistory(res.history);
      }
    } catch (e) {
      console.error("Error loading history:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (window.confirm("Are you sure you want to clear your entire watch history?")) {
      await window.api?.library?.clearHistory();
      setHistory([]);
    }
  };

  const filteredHistory = searchQuery.trim()
    ? history.filter(
        (v) =>
          v.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          v.channel?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : history;

  return (
    <div className="flex-1 flex overflow-hidden custom-scrollbar">
      {/* Main Content: History List */}
      <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar flex flex-col gap-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600/20 text-red-500 flex items-center justify-center">
              <History size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">Watch History</h1>
              <p className="text-xs text-white/50">{history.length} videos</p>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex gap-4 animate-pulse">
                <div className="w-56 aspect-video bg-white/5 rounded-xl flex-shrink-0" />
                <div className="flex-1 flex flex-col gap-2">
                  <div className="h-4 bg-white/5 rounded w-1/2" />
                  <div className="h-3 bg-white/5 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-white/40">
            <History size={48} className="text-white/20 mb-3" />
            <p className="text-sm font-semibold">No watch history found</p>
            <p className="text-xs text-white/30 mt-1">
              Videos you watch will appear here
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredHistory.map((video, idx) => (
              <div
                key={video.id + "-" + idx}
                onClick={() => onSelectVideo(video.id)}
                className="group flex gap-4 p-2 rounded-2xl hover:bg-white/5 transition-all cursor-pointer relative"
              >
                {/* Thumbnail */}
                <div className="w-52 sm:w-60 aspect-video rounded-xl overflow-hidden bg-neutral-900 border border-white/5 relative flex-shrink-0">
                  <img
                    src={video.thumbnail || `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
                    alt={video.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {(video.duration > 0 || video.durationText) && (
                    <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 font-mono text-[10px] font-semibold text-white/95">
                      {video.durationText ||
                        `${Math.floor(video.duration / 60)}:${
                          (video.duration % 60 < 10 ? "0" : "") + (video.duration % 60)
                        }`}
                    </span>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <h3 className="text-sm md:text-base font-semibold text-white/95 line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
                    {video.title}
                  </h3>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onSelectChannel) onSelectChannel(video.channelId || video.channel);
                    }}
                    className="text-xs text-white/60 hover:text-white mt-1.5 font-medium truncate text-left"
                  >
                    {video.channel}
                  </button>
                  <p className="text-[11px] text-white/40 mt-1">
                    {video.views && `${video.views}`} {video.uploaded && `• ${video.uploaded}`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right Action Sidebar (YouTube Desktop Style) */}
      <div className="w-80 border-l border-white/5 bg-[#0b0b0e] p-6 flex flex-col gap-6 select-none flex-shrink-0 hidden lg:flex">
        {/* Search in History */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs">
          <Search size={16} className="text-white/40" />
          <input
            type="text"
            placeholder="Search watch history"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-none outline-none text-white text-xs w-full placeholder-white/30"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="text-white/40 hover:text-white">
              <X size={14} />
            </button>
          )}
        </div>

        {/* Clear History Button */}
        <button
          onClick={handleClearHistory}
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-red-500/10 text-white/80 hover:text-red-400 text-xs font-semibold transition-all group text-left border border-white/5 hover:border-red-500/20"
        >
          <Trash2 size={16} className="text-white/40 group-hover:text-red-400" />
          <span>Clear all watch history</span>
        </button>

        <div className="border-b border-white/10" />

        <div className="text-[11px] text-white/40 leading-relaxed">
          Watch history is synced directly with your signed-in YouTube account when active, along with local playback logging.
        </div>
      </div>
    </div>
  );
}
