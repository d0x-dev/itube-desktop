import React, { useEffect, useState, useRef } from "react";
import {
  ChevronUp,
  ChevronDown,
  Play,
  Music2,
} from "lucide-react";
import {
  LikeIcon,
  DislikeIcon,
  ShareIcon,
  CommentIcon,
  VolumeUpIcon,
  VolumeOffIcon,
} from "../video/PlayerActionIcons";

export default function ShortsView({ initialShortId, initialShorts = [] }) {
  const [shorts, setShorts] = useState(() => {
    if (initialShortId) {
      const found = initialShorts.find((s) => s.id === initialShortId);
      if (found) return initialShorts;
      return [{ id: initialShortId, title: "Shorts Video" }, ...initialShorts];
    }
    return initialShorts;
  });
  const [currentIndex, setCurrentIndex] = useState(() => {
    if (initialShortId && initialShorts.length) {
      const idx = initialShorts.findIndex((s) => s.id === initialShortId);
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });
  const [isMuted, setIsMuted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [streamUrl, setStreamUrl] = useState(null);
  const [isLiked, setIsLiked] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const videoRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    window.api?.shorts?.getFeed().then((res) => {
      if (isMounted && res?.ok && res.shorts?.length) {
        setShorts((prev) => {
          if (initialShortId) {
            const activeItem = prev.find((s) => s.id === initialShortId) || { id: initialShortId, title: "Shorts Video" };
            return [activeItem, ...res.shorts.filter((s) => s.id !== initialShortId)];
          }
          return res.shorts;
        });
      }
    });
    return () => {
      isMounted = false;
    };
  }, [initialShortId]);

  useEffect(() => {
    if (initialShortId) {
      setShorts((prev) => {
        const idx = prev.findIndex((s) => s.id === initialShortId);
        if (idx >= 0) {
          setCurrentIndex(idx);
          return prev;
        } else {
          setCurrentIndex(0);
          return [{ id: initialShortId, title: "Shorts Video" }, ...prev];
        }
      });
    }
  }, [initialShortId]);

  const currentShort = shorts[currentIndex] || null;

  // Load stream for active short
  useEffect(() => {
    if (!currentShort) return;
    setIsLoading(true);
    setStreamUrl(null);
    setIsPlaying(true);

    let isMounted = true;
    window.api?.video?.getStream({ videoId: currentShort.id }).then((res) => {
      if (!isMounted) return;
      const url = res?.bestDirectStream || res?.muxedStreams?.[0]?.url || res?.videoStreams?.[0]?.url;
      setStreamUrl(url);
      setIsLoading(false);
    }).catch(() => {
      if (isMounted) setIsLoading(false);
    });

    // Check liked state
    window.api?.library?.get().then((lib) => {
      const liked = lib?.likedVideos?.some((v) => v.id === currentShort.id);
      if (isMounted) setIsLiked(Boolean(liked));
    });

    // Fetch comments
    window.api?.video?.getComments(currentShort.id).then((res) => {
      if (isMounted && res?.ok) setComments(res.comments || []);
    });

    return () => {
      isMounted = false;
    };
  }, [currentIndex, currentShort]);

  const handleNext = () => {
    if (currentIndex < shorts.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  // Keyboard navigation: Up/Down arrows
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === " ") {
        e.preventDefault();
        if (videoRef.current) {
          if (videoRef.current.paused) videoRef.current.play().catch(() => {});
          else videoRef.current.pause();
        }
      } else if (e.key === "m") {
        e.preventDefault();
        setIsMuted(!isMuted);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex, shorts.length, isMuted]);

  // Scroll wheel navigation
  const wheelLockRef = useRef(false);
  const handleWheel = (e) => {
    if (wheelLockRef.current) return;
    if (e.deltaY > 40) {
      wheelLockRef.current = true;
      handleNext();
      setTimeout(() => (wheelLockRef.current = false), 600);
    } else if (e.deltaY < -40) {
      wheelLockRef.current = true;
      handlePrev();
      setTimeout(() => (wheelLockRef.current = false), 600);
    }
  };

  const toggleLike = async () => {
    if (!currentShort) return;
    const nextState = await window.api?.library?.toggleLike({
      id: currentShort.id,
      title: currentShort.title,
      channel: currentShort.channel,
      thumbnail: currentShort.thumbnail,
      isShort: true,
    });
    setIsLiked(nextState);
  };

  return (
    <div
      onWheel={handleWheel}
      className="flex-1 flex items-center justify-center relative overflow-hidden bg-black/95 p-4 select-none"
    >
      {/* Navigation Arrows (Desktop overlay) */}
      <div className="absolute right-8 top-1/2 -translate-y-1/2 flex flex-col gap-4 z-40">
        <button
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-white backdrop-blur-md transition-all shadow-xl"
        >
          <ChevronUp size={24} />
        </button>
        <button
          onClick={handleNext}
          disabled={currentIndex >= shorts.length - 1}
          className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-white backdrop-blur-md transition-all shadow-xl"
        >
          <ChevronDown size={24} />
        </button>
      </div>

      {/* Main 9:16 Vertical Video Frame */}
      <div className="relative h-[86vh] aspect-[9/16] rounded-3xl overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl flex items-center justify-center">
        {streamUrl ? (
          <video
            ref={videoRef}
            src={streamUrl}
            autoPlay
            loop
            muted={isMuted}
            className="w-full h-full object-cover cursor-pointer"
            onClick={() => {
              if (videoRef.current) {
                if (videoRef.current.paused) {
                  videoRef.current.play().catch(() => {});
                  setIsPlaying(true);
                } else {
                  videoRef.current.pause();
                  setIsPlaying(false);
                }
              }
            }}
          />
        ) : (
          <img
            src={currentShort?.thumbnail || `https://i.ytimg.com/vi/${currentShort?.id}/hqdefault.jpg`}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover blur-sm brightness-75"
          />
        )}

        {/* Loading Spinner */}
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm z-20 pointer-events-none">
            <div className="w-10 h-10 border-4 border-red-500/30 border-t-red-500 rounded-full animate-spin" />
          </div>
        )}

        {/* Play/Pause state flash overlay */}
        {!isPlaying && !isLoading && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20 bg-black/20">
            <div className="w-16 h-16 rounded-full bg-black/60 backdrop-blur-md flex items-center justify-center text-white">
              <Play size={28} className="translate-x-0.5" />
            </div>
          </div>
        )}

        {/* Top Sound and Volume Controls */}
        <div className="absolute top-4 inset-x-4 flex items-center justify-between z-30">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/50 backdrop-blur-md text-white text-xs font-semibold">
            <Music2 size={13} className="text-red-400" />
            <span className="truncate max-w-[140px]">{currentShort?.title || "Original Audio"}</span>
          </div>

          <button
            onClick={() => setIsMuted(!isMuted)}
            className="w-9 h-9 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center text-white hover:bg-black/70 transition-colors"
          >
            {isMuted ? <VolumeOffIcon size={18} /> : <VolumeUpIcon size={18} />}
          </button>
        </div>

        {/* Bottom Details Overlay */}
        <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/90 via-black/40 to-transparent z-30 flex flex-col gap-3">
          {/* Channel info */}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-neutral-800 border border-white/20 overflow-hidden flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
              {currentShort?.channelAvatar ? (
                <img
                  src={currentShort.channelAvatar}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                currentShort?.channel?.charAt(0) || "U"
              )}
            </div>
            <span className="text-sm font-semibold text-white drop-shadow truncate">
              @{currentShort?.channel || "creator"}
            </span>
            <button className="ml-auto px-3 py-1 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-md flex-shrink-0">
              Subscribe
            </button>
          </div>

          {/* Short Title */}
          <p className="text-xs md:text-sm text-white/95 line-clamp-2 leading-relaxed drop-shadow">
            {currentShort?.title}
          </p>
        </div>

        {/* Right Floating Actions Column */}
        <div className="absolute right-3 bottom-24 flex flex-col items-center gap-4 z-30">
          {/* Like */}
          <button
            onClick={toggleLike}
            className="flex flex-col items-center gap-1 text-white group"
          >
            <div
              className={`w-11 h-11 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${
                isLiked ? "bg-red-600 text-white" : "bg-black/50 group-hover:bg-black/70 text-white/90"
              }`}
            >
              <LikeIcon filled={isLiked} size={20} />
            </div>
            <span className="text-[11px] font-medium drop-shadow">Like</span>
          </button>

          {/* Dislike */}
          <button
            onClick={() => {
              if (isLiked) setIsLiked(false);
            }}
            className="flex flex-col items-center gap-1 text-white group"
          >
            <div className="w-11 h-11 rounded-full bg-black/50 group-hover:bg-black/70 backdrop-blur-md flex items-center justify-center text-white/90 transition-all">
              <DislikeIcon size={20} />
            </div>
            <span className="text-[11px] font-medium drop-shadow">Dislike</span>
          </button>

          {/* Comments */}
          <button
            onClick={() => setShowComments(!showComments)}
            className="flex flex-col items-center gap-1 text-white group"
          >
            <div className="w-11 h-11 rounded-full bg-black/50 group-hover:bg-black/70 backdrop-blur-md flex items-center justify-center text-white/90 transition-all">
              <CommentIcon size={20} />
            </div>
            <span className="text-[11px] font-medium drop-shadow">{comments.length || "Comments"}</span>
          </button>

          {/* Share */}
          <button
            onClick={() => {
              if (currentShort) {
                navigator.clipboard?.writeText(`https://youtube.com/shorts/${currentShort.id}`);
                alert("Short link copied!");
              }
            }}
            className="flex flex-col items-center gap-1 text-white group"
          >
            <div className="w-11 h-11 rounded-full bg-black/50 group-hover:bg-black/70 backdrop-blur-md flex items-center justify-center text-white/90 transition-all">
              <ShareIcon size={20} />
            </div>
            <span className="text-[11px] font-medium drop-shadow">Share</span>
          </button>
        </div>
      </div>

      {/* Slide-out Comments Drawer */}
      {showComments && (
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-neutral-900/95 backdrop-blur-xl border-l border-white/10 z-50 p-4 flex flex-col gap-4 shadow-2xl">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <h3 className="text-sm font-bold text-white">Comments ({comments.length})</h3>
            <button
              onClick={() => setShowComments(false)}
              className="text-white/60 hover:text-white text-xs px-2 py-1 rounded bg-white/10"
            >
              Close
            </button>
          </div>
          <div className="flex-1 overflow-y-auto flex flex-col gap-3 custom-scrollbar pr-1">
            {comments.map((c) => (
              <div key={c.id} className="text-xs flex flex-col gap-1">
                <span className="font-semibold text-white/90">{c.author}</span>
                <p className="text-white/75 leading-relaxed">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
