import React, { useEffect, useState } from "react";
import { Flame, Compass, Music, Gamepad2, Radio } from "lucide-react";

export default function HomeVideosView({ onSelectVideo }) {
  const [videos, setVideos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeChip, setActiveChip] = useState("All");

  const CHIPS = [
    { label: "All", icon: Compass },
    { label: "Trending", icon: Flame },
    { label: "Music", icon: Music },
    { label: "Gaming", icon: Gamepad2 },
    { label: "Live", icon: Radio },
  ];

  useEffect(() => {
    setIsLoading(true);
    let isMounted = true;

    async function loadFeed() {
      try {
        let res;
        if (activeChip === "Trending") {
          res = await window.api?.feed?.getTrending();
        } else if (activeChip === "Music") {
          res = await window.api?.search?.query({ query: "Top music videos", filter: "video" });
          if (res?.ok) res = { ok: true, videos: res.results };
        } else if (activeChip === "Gaming") {
          res = await window.api?.search?.query({ query: "Trending gaming", filter: "video" });
          if (res?.ok) res = { ok: true, videos: res.results };
        } else if (activeChip === "Live") {
          res = await window.api?.search?.query({ query: "Live streams", filter: "video" });
          if (res?.ok) res = { ok: true, videos: res.results };
        } else {
          res = await window.api?.feed?.getHome();
        }

        if (isMounted && res?.ok) {
          setVideos(res.videos || []);
        }
      } catch (e) {
        console.error("Failed to load feed:", e);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadFeed();
    return () => {
      isMounted = false;
    };
  }, [activeChip]);

  return (
    <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar flex flex-col gap-6">
      {/* Category Chips Bar */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-2 no-scrollbar">
        {CHIPS.map((chip) => {
          const Icon = chip.icon;
          const isActive = activeChip === chip.label;
          return (
            <button
              key={chip.label}
              onClick={() => setActiveChip(chip.label)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold backdrop-blur-md transition-all whitespace-nowrap ${
                isActive
                  ? "bg-white text-black shadow-lg shadow-white/10"
                  : "bg-white/5 hover:bg-white/10 text-white/80 border border-white/5"
              }`}
            >
              <Icon size={14} className={isActive ? "text-red-600" : "text-white/60"} />
              <span>{chip.label}</span>
            </button>
          );
        })}
      </div>

      {/* Videos Grid */}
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
      ) : videos.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-white/40">
          <p className="text-sm">No videos found. Check connection or reload.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {videos.map((v) => (
            <div
              key={v.id}
              onClick={() => onSelectVideo(v.id)}
              className="group flex flex-col gap-3 cursor-pointer"
            >
              {/* Thumbnail Container */}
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
                  loading="lazy"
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

              {/* Video Info */}
              <div className="flex gap-3 px-0.5">
                <div className="w-9 h-9 rounded-full bg-neutral-800 border border-white/10 overflow-hidden flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
                  {v.avatar ? (
                    <img
                      src={v.avatar}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    v.channel?.charAt(0) || "Y"
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-white/95 line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
                    {v.title}
                  </h3>
                  <p className="text-xs text-white/60 truncate mt-1 font-medium">{v.channel}</p>
                  <p className="text-[11px] text-white/40 mt-0.5">
                    {v.views && `${v.views}`} {v.uploaded && `• ${v.uploaded}`}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
