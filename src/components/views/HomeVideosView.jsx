import React, { useEffect, useRef, useState } from "react";
import {
  Flame,
  Compass,
  Music,
  Gamepad2,
  Radio,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
} from "lucide-react";

function ShortsBadgeIcon({ className = "w-5 h-5" }) {
  return (
    <svg viewBox="0 0 24 24" fill="#ef4444" className={className}>
      <path d="M17.77 10.32l-1.2-.5a3.16 3.16 0 00-4.08-1.57l-.37.16a3.18 3.18 0 00-1.89-2.07 3.17 3.17 0 00-3.66 1.4L4.8 11.23a3.18 3.18 0 001.52 4.22l1.2.5a3.16 3.16 0 004.08 1.57l.37-.16a3.18 3.18 0 001.89 2.07 3.17 3.17 0 003.66-1.4l1.77-3.49a3.18 3.18 0 00-1.52-4.22zM10 14.5v-5l4.5 2.5-4.5 2.5z" />
    </svg>
  );
}

export default function HomeVideosView({ onSelectVideo, onSelectShort, onSelectChannel, onNavigateToShorts }) {
  const [videos, setVideos] = useState([]);
  const [shorts, setShorts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeChip, setActiveChip] = useState("All");

  const chipsSliderRef = useRef(null);
  const shortsSliderRef = useRef(null);

  const CHIPS = [
    "All",
    "Music",
    "Live",
    "The Avengers",
    "Mixes",
    "Spider-Man",
    "Gaming",
    "8K resolution",
    "The Weeknd",
    "Indian soap operas",
    "Indian pop music",
    "Electropop",
    "Satire",
    "Data Structures",
    "Theatre",
    "Tamil Cinema",
  ];

  useEffect(() => {
    setIsLoading(true);
    let isMounted = true;

    async function loadFeed() {
      try {
        let regular = [];
        let shortItems = [];

        if (activeChip === "All") {
          const res = await window.api?.feed?.getHome();
          if (res?.ok) {
            regular = res.videos || [];
            shortItems = res.shorts || [];
            if (shortItems.length === 0) {
              shortItems = regular.filter((v) => v.isShort);
              regular = regular.filter((v) => !v.isShort);
            }
          }
        } else {
          const res = await window.api?.search?.query({
            query: activeChip,
            filter: "video",
          });
          if (res?.ok && Array.isArray(res.results)) {
            regular = res.results.filter((v) => !v.isShort);
            shortItems = res.results.filter((v) => v.isShort);
          }
        }

        if (isMounted) {
          setVideos(regular);
          setShorts(shortItems);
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

  const slideChips = (direction) => {
    if (chipsSliderRef.current) {
      const scrollAmount = direction === "left" ? -350 : 350;
      chipsSliderRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  const slideShorts = (direction) => {
    if (shortsSliderRef.current) {
      const scrollAmount = direction === "left" ? -500 : 500;
      shortsSliderRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  const topVideos = videos.slice(0, 4);
  const remainingVideos = videos.slice(4);

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4 custom-scrollbar flex flex-col gap-6">
      {/* Category Chips Bar with Scroll Controls */}
      <div className="relative flex items-center group/chips">
        <div
          ref={chipsSliderRef}
          className="flex items-center gap-2.5 overflow-x-auto pb-1 no-scrollbar scroll-smooth w-full pr-10"
        >
          {CHIPS.map((chip) => {
            const isActive = activeChip === chip;
            return (
              <button
                key={chip}
                onClick={() => setActiveChip(chip)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold backdrop-blur-md transition-all whitespace-nowrap flex-shrink-0 ${
                  isActive
                    ? "bg-white text-black shadow-md font-bold"
                    : "bg-white/10 hover:bg-white/15 text-white/90 border border-white/5"
                }`}
              >
                <span>{chip}</span>
              </button>
            );
          })}
        </div>

        {/* Right Arrow Chevron for Chips */}
        <button
          onClick={() => slideChips("right")}
          className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/80 hover:bg-neutral-800 border border-white/10 shadow-lg flex items-center justify-center text-white/80 hover:text-white transition-all z-10"
          title="Scroll right"
        >
          <ChevronRight size={16} />
        </button>
      </div>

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
      ) : videos.length === 0 && shorts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-white/40">
          <p className="text-sm">No videos found. Check connection or reload.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-8">
          {/* Top Regular Videos Grid */}
          {topVideos.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {topVideos.map((v) => (
                <VideoCard
                  key={v.id}
                  video={v}
                  onSelectVideo={onSelectVideo}
                  onSelectChannel={onSelectChannel}
                />
              ))}
            </div>
          )}

          {/* YouTube-Style Shorts Shelf & Slider */}
          {shorts.length > 0 && (
            <div className="flex flex-col gap-4 py-2 border-y border-white/10 my-1">
              {/* Shorts Shelf Header */}
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2.5">
                  <ShortsBadgeIcon className="w-6 h-6" />
                  <h2 className="text-lg md:text-xl font-bold text-white tracking-tight">Shorts</h2>
                </div>

                {/* Left/Right Slider Controls */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => slideShorts("left")}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
                    title="Previous shorts"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    onClick={() => slideShorts("right")}
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
                    title="Next shorts"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>

              {/* Horizontal Shorts Slide Carousel */}
              <div
                ref={shortsSliderRef}
                className="flex gap-4 overflow-x-auto no-scrollbar scroll-smooth py-1"
              >
                {shorts.map((s) => (
                  <div
                    key={s.id}
                    onClick={() => {
                      if (onSelectShort) onSelectShort(s.id, shorts);
                      else onSelectVideo(s.id);
                    }}
                    className="w-48 sm:w-52 flex-shrink-0 aspect-[9/16] rounded-2xl overflow-hidden bg-neutral-900 border border-white/5 relative group cursor-pointer shadow-md hover:shadow-2xl transition-all"
                  >
                    {/* Vertical Thumbnail */}
                    <img
                      src={s.thumbnail || `https://i.ytimg.com/vi/${s.id}/hqdefault.jpg`}
                      alt={s.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = `https://i.ytimg.com/vi/${s.id}/hqdefault.jpg`;
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />

                    {/* Gradient Overlay & Information */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent flex flex-col justify-end p-3.5">
                      <div className="flex items-start justify-between gap-1.5">
                        <h4 className="text-xs md:text-sm font-semibold text-white line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
                          {s.title}
                        </h4>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/20 rounded-full transition-opacity text-white/80"
                        >
                          <MoreVertical size={14} />
                        </button>
                      </div>
                      {s.views && (
                        <p className="text-[11px] text-white/60 mt-1 font-medium">{s.views}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Remaining Regular Videos Grid */}
          {remainingVideos.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {remainingVideos.map((v) => (
                <VideoCard
                  key={v.id}
                  video={v}
                  onSelectVideo={onSelectVideo}
                  onSelectChannel={onSelectChannel}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function VideoCard({ video, onSelectVideo, onSelectChannel }) {
  const isLive = video.isLive || (video.views && video.views.toLowerCase().includes("watching"));

  return (
    <div
      onClick={() => onSelectVideo(video.id)}
      className="group flex flex-col gap-3 cursor-pointer"
    >
      {/* Thumbnail Container */}
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-neutral-900 border border-white/5 group-hover:border-white/15 transition-all shadow-md group-hover:shadow-2xl flex items-center justify-center">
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
        {isLive ? (
          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-red-600 font-bold text-[10px] text-white flex items-center gap-1 shadow-md">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </span>
        ) : (video.duration > 0 || video.durationText) ? (
          <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 font-mono text-[11px] font-semibold text-white/95 backdrop-blur-sm">
            {video.durationText ||
              `${Math.floor(video.duration / 60)}:${
                (video.duration % 60 < 10 ? "0" : "") + (video.duration % 60)
              }`}
          </span>
        ) : null}
      </div>

      {/* Video Info */}
      <div className="flex gap-3 px-0.5">
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (onSelectChannel) onSelectChannel(video.channelId || video.channel);
          }}
          className="w-9 h-9 rounded-full bg-neutral-800 border border-white/10 overflow-hidden flex items-center justify-center text-xs font-bold text-white flex-shrink-0 hover:opacity-80 transition-opacity"
          title={video.channel}
        >
          {video.avatar ? (
            <img
              src={video.avatar}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            video.channel?.charAt(0) || "Y"
          )}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-1">
            <h3 className="text-sm font-semibold text-white/95 line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
              {video.title}
            </h3>
            <button
              onClick={(e) => {
                e.stopPropagation();
              }}
              className="opacity-0 group-hover:opacity-100 p-1 hover:bg-white/10 rounded-full text-white/60 hover:text-white transition-opacity"
            >
              <MoreVertical size={14} />
            </button>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (onSelectChannel) onSelectChannel(video.channelId || video.channel);
            }}
            className="text-xs text-white/60 truncate mt-1 font-medium hover:text-white transition-colors block text-left"
          >
            {video.channel}
          </button>
          <p className="text-[11px] text-white/40 mt-0.5">
            {video.views && `${video.views}`} {video.uploaded && `• ${video.uploaded}`}
          </p>
        </div>
      </div>
    </div>
  );
}
