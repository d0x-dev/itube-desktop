import React, { useState, useEffect, useRef } from "react";
import { History, Search, Trash2, Play, MoreVertical, X, Clock, Calendar, Filter, MoreHorizontal, Check, Minus } from "lucide-react";

export default function HistoryView({ onSelectVideo, onSelectChannel }) {
  const [history, setHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [selectionMode, setSelectionMode] = useState(false);
  const [groupByDate, setGroupByDate] = useState(true);
  const [dateFilter, setDateFilter] = useState("all"); // all, today, week, month
  const sidebarRef = useRef(null);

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
    if (window.confirm("Are you sure you want to clear your entire watch history? This cannot be undone.")) {
      await window.api?.library?.clearHistory();
      setHistory([]);
      setShowClearConfirm(false);
    }
  };

  const handleRemoveFromHistory = async (videoId) => {
    try {
      await window.api?.library?.removeFromHistory(videoId);
      setHistory((prev) => prev.filter((v) => v.id !== videoId));
    } catch (e) {
      console.error("Error removing from history:", e);
    }
  };

  const handleSelectToggle = (videoId) => {
    setSelectedItems((prev) => {
      const next = new Set(prev);
      if (next.has(videoId)) next.delete(videoId);
      else next.add(videoId);
      return next;
    });
  };

  const handleSelectAll = () => {
    const visibleIds = filteredHistory.map((v) => v.id);
    if (selectedItems.size === visibleIds.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(visibleIds));
    }
  };

  const handleBulkRemove = async () => {
    if (selectedItems.size === 0) return;
    if (window.confirm(`Remove ${selectedItems.size} video(s) from watch history?`)) {
      for (const id of selectedItems) {
        try {
          await window.api?.library?.removeFromHistory(id);
        } catch (e) {
          console.error("Error removing:", e);
        }
      }
      setHistory((prev) => prev.filter((v) => !selectedItems.has(v.id)));
      setSelectedItems(new Set());
      setSelectionMode(false);
    }
  };

  const getDateGroup = (dateStr) => {
    if (!dateStr) return "Earlier";
    const date = new Date(dateStr);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const videoDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    if (videoDate.getTime() === today.getTime()) return "Today";
    if (videoDate.getTime() === yesterday.getTime()) return "Yesterday";

    const diffDays = Math.floor((today - videoDate) / (1000 * 60 * 60 * 24));
    if (diffDays < 7) {
      return date.toLocaleDateString("en-US", { weekday: "long" });
    }
    if (diffDays < 30) {
      const weekStart = new Date(videoDate);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      return `Week of ${weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
    }
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  const filteredHistory = history.filter((v) => {
    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (
        !v.title?.toLowerCase().includes(q) &&
        !v.channel?.toLowerCase().includes(q)
      ) return false;
    }
    // Date filter
    if (dateFilter !== "all" && v.watchedAt) {
      const date = new Date(v.watchedAt);
      const now = new Date();
      if (dateFilter === "today") {
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        if (date < today) return false;
      } else if (dateFilter === "week") {
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        if (date < weekAgo) return false;
      } else if (dateFilter === "month") {
        const monthAgo = new Date(now);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        if (date < monthAgo) return false;
      }
    }
    return true;
  });

  const groupedHistory = groupByDate
    ? filteredHistory.reduce((acc, video) => {
        const group = getDateGroup(video.watchedAt || video.uploaded);
        if (!acc[group]) acc[group] = [];
        acc[group].push(video);
        return acc;
      }, {})
    : { All: filteredHistory };

  const formatTimeAgo = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <div className="flex-1 flex overflow-hidden custom-scrollbar">
      {/* Main Content: History List */}
      <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar flex flex-col gap-6 min-w-0">
        {/* Header with Actions */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600/20 text-red-500 flex items-center justify-center">
              <History size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">Watch History</h1>
              <p className="text-xs text-white/50">
                {history.length} videos {selectionMode && ` • ${selectedItems.size} selected`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {selectionMode ? (
              <>
                <button
                  onClick={handleSelectAll}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-medium transition-all"
                >
                  {selectedItems.size === filteredHistory.length ? "Deselect all" : "Select all"}
                </button>
                <button
                  onClick={handleBulkRemove}
                  disabled={selectedItems.size === 0}
                  className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-400 hover:text-red-300 text-xs font-medium transition-all disabled:opacity-50"
                >
                  Remove ({selectedItems.size})
                </button>
                <button
                  onClick={() => {
                    setSelectionMode(false);
                    setSelectedItems(new Set());
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white text-xs font-medium transition-all"
                >
                  Done
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setSelectionMode(true)}
                  className="p-2 rounded-lg hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                  aria-label="Select videos"
                >
                  <Check size={18} />
                </button>
                <button
                  onClick={() => setShowClearConfirm(true)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-red-500/10 text-white/70 hover:text-red-400 text-xs font-medium transition-all border border-white/5 hover:border-red-500/20"
                >
                  <Trash2 size={14} />
                  <span>Clear all</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-white text-xs flex-1">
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
          <div className="flex items-center gap-2">
            <button
              onClick={() => setGroupByDate(!groupByDate)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                groupByDate
                  ? "bg-white/10 text-white"
                  : "bg-white/5 text-white/70 hover:bg-white/10"
              }`}
            >
              <Calendar size={14} />
              <span>{groupByDate ? "Grouped" : "List"}</span>
            </button>
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white text-xs font-medium hover:bg-white/10 focus:outline-none focus:border-red-500/60 appearance-none bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMiIgaGVpZ2h0PSIxMiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IndoaXRlIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBvbHlsaW5lIHBvaW50cz0iNiA5IDEyIDE1IDE4IDkiPjwvcG9seWxpbmU+PC9zdmc+')] bg-no-repeat bg-[right_8px_center] pr-8"
            >
              <option value="all">All time</option>
              <option value="today">Today</option>
              <option value="week">This week</option>
              <option value="month">This month</option>
            </select>
          </div>
        </div>

        {/* History Content */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex flex-col gap-3 animate-pulse">
                <div className="w-full aspect-video rounded-2xl bg-white/5" />
                <div className="flex gap-3">
                  <div className="w-9 h-9 rounded-full bg-white/5 flex-shrink-0" />
                  <div className="flex-1 flex flex-col gap-2">
                    <div className="h-4 bg-white/5 rounded w-3/4" />
                    <div className="h-3 bg-white/5 rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-white/40">
            <History size={48} className="text-white/20 mb-3" />
            <p className="text-sm font-semibold">No watch history found</p>
            <p className="text-xs text-white/30 mt-1">
              {searchQuery ? "No videos match your search" : "Videos you watch will appear here"}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {Object.entries(groupedHistory).map(([groupName, videos]) => (
              <div key={groupName} className="flex flex-col gap-3">
                {groupByDate && (
                  <div className="flex items-center gap-3 px-0.5">
                    <div className="flex-1 h-px bg-white/10" />
                    <span className="text-xs font-semibold text-white/50 uppercase tracking-wider whitespace-nowrap">{groupName}</span>
                    <div className="flex-1 h-px bg-white/10" />
                  </div>
                )}
                {videos.map((video, idx) => (
                  <div
                    key={video.id + "-" + idx}
                    onClick={() => selectionMode ? handleSelectToggle(video.id) : onSelectVideo(video.id)}
                    className={`group flex gap-4 p-2 rounded-2xl transition-all cursor-pointer relative ${
                      selectionMode ? "hover:bg-white/5" : "hover:bg-white/5"
                    } ${selectedItems.has(video.id) ? "bg-red-500/5 border border-red-500/20" : ""}`}
                  >
                    {selectionMode && (
                      <div className="flex items-center justify-center w-8 h-8 flex-shrink-0 mt-2">
                        <div
                          className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                            selectedItems.has(video.id)
                              ? "bg-red-500 border-red-500"
                              : "border-white/30"
                          }`}
                        >
                          {selectedItems.has(video.id) && <Check size={10} className="text-white" />}
                        </div>
                      </div>
                    )}

                    {/* Thumbnail */}
                    <div className="w-48 sm:w-56 aspect-video rounded-xl overflow-hidden bg-neutral-900 border border-white/5 relative flex-shrink-0">
                      <img
                        src={video.thumbnail || `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
                        alt={video.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
                        }}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        loading="lazy"
                      />
                      {(video.duration > 0 || video.durationText) && (
                        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/80 font-mono text-[10px] font-semibold text-white/95">
                          {video.durationText ||
                            `${Math.floor(video.duration / 60)}:${
                              (video.duration % 60 < 10 ? "0" : "") + (video.duration % 60)
                            }`}
                        </span>
                      )}
                      {selectionMode && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                            <Check size={20} className="text-white" />
                          </div>
                        </div>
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
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-white/40">
                        {video.views && <span>{video.views}</span>}
                        {video.views && video.uploaded && <span>•</span>}
                        {video.uploaded && <span>{video.uploaded}</span>}
                        {video.watchedAt && !video.uploaded && (
                          <>
                            <Clock size={11} className="text-white/30" />
                            <span>Watched {formatTimeAgo(video.watchedAt)}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Action Menu */}
                    <button
                      onClick={(e) => e.stopPropagation()}
                      className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition-colors flex-shrink-0 mt-2 sm:mt-0"
                      aria-label="More options"
                    >
                      <MoreHorizontal size={18} />
                    </button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right Action Sidebar (YouTube Desktop Style) */}
      <div
        ref={sidebarRef}
        className="w-80 border-l border-white/5 bg-[#0b0b0e] p-6 flex flex-col gap-6 select-none flex-shrink-0 hidden lg:flex"
      >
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

        {/* Quick Filters */}
        <div className="border-b border-white/10 pb-4">
          <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">Filter by date</h3>
          <div className="flex flex-col gap-1.5">
            {[
              { id: "all", label: "All time", icon: Calendar },
              { id: "today", label: "Today", icon: Clock },
              { id: "week", label: "This week", icon: Calendar },
              { id: "month", label: "This month", icon: Calendar },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setDateFilter(f.id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  dateFilter === f.id
                    ? "bg-red-500/10 text-red-400 border border-red-500/20"
                    : "text-white/70 hover:text-white hover:bg-white/5"
                }`}
              >
                <f.icon size={14} />
                <span>{f.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Bulk Actions */}
        <div className="border-b border-white/10 pb-4">
          <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">Bulk actions</h3>
          <button
            onClick={() => setSelectionMode(true)}
            className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-white/5 text-white/80 hover:text-white text-xs font-semibold transition-all text-left"
          >
            <Minus size={16} className="text-white/40" />
            <span>Select multiple</span>
          </button>
        </div>

        {/* Clear History */}
        <button
          onClick={() => setShowClearConfirm(true)}
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-red-500/10 text-white/80 hover:text-red-400 text-xs font-semibold transition-all group text-left border border-white/5 hover:border-red-500/20"
        >
          <Trash2 size={16} className="text-white/40 group-hover:text-red-400" />
          <span>Clear all watch history</span>
        </button>

        <div className="border-b border-white/10" />

        <div className="text-[11px] text-white/40 leading-relaxed">
          Watch history is synced directly with your signed-in YouTube account when active, along with local playback logging.
        </div>

        <div className="text-[11px] text-white/30 leading-relaxed mt-4">
          <strong className="text-white/60">Tip:</strong> Use the search bar above to find specific videos in your history.
        </div>
      </div>

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-2">Clear watch history?</h3>
            <p className="text-sm text-white/70 mb-6">
              This will remove all {history.length} videos from your watch history. This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleClearHistory}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-bold transition-all"
              >
                Clear history
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}