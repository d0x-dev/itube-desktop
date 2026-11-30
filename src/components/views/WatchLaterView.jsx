import React, { useState, useEffect } from "react";
import { Clock, Play, Shuffle, MoreVertical } from "lucide-react";

export default function WatchLaterView({ onSelectVideo, onSelectChannel, userProfile }) {
  const [watchLater, setWatchLater] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadWatchLater();
  }, [userProfile?.isLoggedIn]);

  const loadWatchLater = async () => {
    setIsLoading(true);
    try {
      const res = await window.api?.library?.getWatchLater();
      if (res?.ok && Array.isArray(res.watchLater)) {
        setWatchLater(res.watchLater);
      }
    } catch (e) {
      console.error("Error loading watch later:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayAll = () => {
    if (watchLater.length > 0) {
      onSelectVideo(watchLater[0].id);
    }
  };

  const handleShuffle = () => {
    if (watchLater.length > 0) {
      const randomIdx = Math.floor(Math.random() * watchLater.length);
      onSelectVideo(watchLater[randomIdx].id);
    }
  };

  const heroThumb =
    watchLater[0]?.thumbnail ||
    (watchLater[0]?.id ? `https://i.ytimg.com/vi/${watchLater[0].id}/hqdefault.jpg` : null);

  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden custom-scrollbar">
      {/* Left Hero Card (YouTube Desktop Style) */}
      <div className="w-full md:w-80 lg:w-96 p-6 flex flex-col gap-6 bg-gradient-to-b from-teal-900/20 via-[#0a0a0d] to-[#0a0a0d] border-r border-white/5 flex-shrink-0">
        <div className="w-full aspect-video md:aspect-square rounded-2xl overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl relative group">
          {heroThumb ? (
            <img
              src={heroThumb}
              alt="Watch Later"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-teal-600/20 text-teal-400">
              <Clock size={64} />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-4">
            <span className="text-xs font-semibold text-white/80">Auto-saved playlist</span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold text-white tracking-tight">Watch Later</h1>
          <p className="text-xs text-white/70 font-medium">
            {userProfile?.name || "Your Account"}
          </p>
          <p className="text-xs text-white/40">
            {watchLater.length} videos • Updated today
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePlayAll}
            disabled={watchLater.length === 0}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-white/90 text-black text-xs font-bold transition-all disabled:opacity-40"
          >
            <Play size={14} className="fill-black" />
            <span>Play all</span>
          </button>
          <button
            onClick={handleShuffle}
            disabled={watchLater.length === 0}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-all border border-white/10 disabled:opacity-40"
          >
            <Shuffle size={14} />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      {/* Right Tracks / Videos List */}
      <div className="flex-1 overflow-y-auto px-6 py-6 custom-scrollbar flex flex-col gap-2">
        {isLoading ? (
          <div className="flex flex-col gap-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex gap-4 p-2 animate-pulse">
                <div className="w-40 aspect-video bg-white/5 rounded-xl flex-shrink-0" />
                <div className="flex-1 flex flex-col gap-2 justify-center">
                  <div className="h-4 bg-white/5 rounded w-1/2" />
                  <div className="h-3 bg-white/5 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : watchLater.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-white/40">
            <Clock size={48} className="text-white/20 mb-3" />
            <p className="text-sm font-semibold">No videos in Watch Later</p>
            <p className="text-xs text-white/30 mt-1">
              Save videos to watch later and they will appear here
            </p>
          </div>
        ) : (
          watchLater.map((video, idx) => (
            <div
              key={video.id + "-" + idx}
              onClick={() => onSelectVideo(video.id)}
              className="group flex items-center gap-4 p-2.5 rounded-2xl hover:bg-white/5 transition-all cursor-pointer"
            >
              <span className="text-xs font-semibold text-white/40 w-5 text-center flex-shrink-0">
                {idx + 1}
              </span>

              <div className="w-36 aspect-video rounded-xl overflow-hidden bg-neutral-900 border border-white/5 relative flex-shrink-0">
                <img
                  src={video.thumbnail || `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
                  alt={video.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                {(video.duration > 0 || video.durationText) && (
                  <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 font-mono text-[9px] font-semibold text-white/95">
                    {video.durationText ||
                      `${Math.floor(video.duration / 60)}:${
                        (video.duration % 60 < 10 ? "0" : "") + (video.duration % 60)
                      }`}
                  </span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-xs md:text-sm font-semibold text-white/95 truncate group-hover:text-red-400 transition-colors">
                  {video.title}
                </h3>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onSelectChannel) onSelectChannel(video.channelId || video.channel);
                  }}
                  className="text-xs text-white/60 hover:text-white truncate mt-1 font-medium block text-left"
                >
                  {video.channel}
                </button>
              </div>

              <div className="text-xs text-white/40 font-mono hidden sm:block">
                {video.durationText ||
                  (video.duration > 0
                    ? `${Math.floor(video.duration / 60)}:${
                        (video.duration % 60 < 10 ? "0" : "") + (video.duration % 60)
                      }`
                    : "")}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
