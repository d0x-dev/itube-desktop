import React, { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  Tv,
  PictureInPicture,
} from "lucide-react";

export default function VideoPlayer({
  videoId,
  title,
  onEnded,
  isTheatre = false,
  onToggleTheatre,
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const hlsRef = useRef(null);
  const fallbackToDirectRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [qualities, setQualities] = useState([]);
  const [currentQuality, setCurrentQuality] = useState("auto");
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [chapters, setChapters] = useState([]);
  const [segments, setSegments] = useState([]);
  const [skipNotice, setSkipNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [playbackError, setPlaybackError] = useState(null);

  const controlsTimeoutRef = useRef(null);

  useEffect(() => {
    if (!videoId) return;
    setIsLoading(true);
    setPlaybackError(null);
    setCurrentTime(0);

    let isMounted = true;

    async function loadMedia() {
      try {
        // Fetch SponsorBlock segments
        window.api?.sponsorblock?.getSegments(videoId).then((segs) => {
          if (isMounted && Array.isArray(segs)) setSegments(segs);
        });

        // Fetch video details for chapters
        window.api?.video?.getDetails(videoId).then((res) => {
          if (isMounted && res?.ok && res.details) {
            setChapters(res.details.chapters || []);
          }
        });

        // Fetch stream
        const streamData = await window.api?.video?.getStream({ videoId });
        if (!isMounted) return;

        if (!streamData?.ok && !streamData?.bestDirectStream && !streamData?.hlsUrl) {
          throw new Error(streamData?.error || "Stream unavailable");
        }

        const video = videoRef.current;
        if (!video) return;

        if (hlsRef.current) {
          hlsRef.current.destroy();
          hlsRef.current = null;
        }

        const fallbackToDirect = () => {
          const allOptions = [
            ...(streamData.muxedStreams || []),
            ...(streamData.videoStreams || []),
          ];
          allOptions.sort((a, b) => (b.height || 0) - (a.height || 0));
          const direct = streamData.bestDirectStream || allOptions[0]?.url;

          if (direct && video) {
            video.src = direct;
            video.load();
            video.play().catch(() => {
              video.muted = true;
              video.play().catch(() => {});
            });

            const qList = [];
            const seen = new Set();
            for (let i = 0; i < allOptions.length; i++) {
              const s = allOptions[i];
              const label = s.quality || `${s.height}p`;
              if (!seen.has(label)) {
                seen.add(label);
                qList.push({
                  index: i,
                  label,
                  url: s.url,
                });
              }
            }
            setQualities(qList);
            if (qList[0]) setCurrentQuality(qList[0].label);
          } else {
            setPlaybackError("Unable to play stream format.");
          }
        };
        fallbackToDirectRef.current = fallbackToDirect;

        if (streamData?.hlsUrl && Hls.isSupported()) {
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: false,
            backBufferLength: 90,
          });
          hlsRef.current = hls;
          hls.loadSource(streamData.hlsUrl);
          hls.attachMedia(video);

          hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
            const seen = new Set();
            const qList = [];
            const sorted = [...(data.levels || [])]
              .map((l, i) => ({ ...l, originalIndex: i }))
              .sort((a, b) => b.height - a.height);

            for (const l of sorted) {
              const label = `${l.height}p`;
              if (!seen.has(label)) {
                seen.add(label);
                qList.push({
                  index: l.originalIndex,
                  label,
                  height: l.height,
                });
              }
            }
            setQualities(qList);
            setCurrentQuality("auto");
            video.play().catch(() => {
              video.muted = true;
              video.play().catch(() => {});
            });
          });

          hls.on(Hls.Events.ERROR, (_, errData) => {
            if (errData.fatal) {
              console.warn("HLS error encountered, attempting recovery:", errData.type, errData.details);
              switch (errData.type) {
                case Hls.ErrorTypes.NETWORK_ERROR:
                  hls.startLoad();
                  break;
                case Hls.ErrorTypes.MEDIA_ERROR:
                  hls.recoverMediaError();
                  break;
                default:
                  hls.destroy();
                  hlsRef.current = null;
                  fallbackToDirect();
                  break;
              }
            }
          });
        } else {
          fallbackToDirect();
        }
      } catch (err) {
        console.error("Failed to load video stream:", err);
        if (isMounted) setPlaybackError(err.message || "Failed to load video");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadMedia();

    return () => {
      isMounted = false;
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [videoId]);

  // Ambient lighting canvas animation
  useEffect(() => {
    let animId = null;
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    function drawAmbient() {
      if (video && !video.paused && !video.ended && video.readyState >= 2) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      }
      animId = requestAnimationFrame(drawAmbient);
    }

    animId = requestAnimationFrame(drawAmbient);
    return () => cancelAnimationFrame(animId);
  }, []);

  // SponsorBlock auto-skipping
  useEffect(() => {
    if (!segments.length || !videoRef.current) return;
    const currentMs = currentTime * 1000;

    for (const seg of segments) {
      if (currentMs >= seg.startMs && currentMs < seg.endMs - 500) {
        videoRef.current.currentTime = seg.endSec;
        setSkipNotice({
          category: seg.category,
          from: seg.startSec,
          to: seg.endSec,
        });
        setTimeout(() => setSkipNotice(null), 4000);
        break;
      }
    }
  }, [currentTime, segments]);

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
    } else {
      videoRef.current.pause();
    }
  };

  const handleSeek = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const newTime = pos * duration;
    if (videoRef.current) {
      videoRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    videoRef.current.muted = nextMuted;
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const togglePiP = async () => {
    if (!videoRef.current) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await videoRef.current.requestPictureInPicture();
      }
    } catch (e) {
      console.warn("PiP error:", e);
    }
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 2800);
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (["INPUT", "TEXTAREA"].includes(e.target.tagName)) return;
      if (e.key === " " || e.key === "k") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "j" || e.key === "ArrowLeft") {
        e.preventDefault();
        if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - (e.key === "j" ? 10 : 5));
      } else if (e.key === "l" || e.key === "ArrowRight") {
        e.preventDefault();
        if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + (e.key === "l" ? 10 : 5));
      } else if (e.key === "f") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === "m") {
        e.preventDefault();
        toggleMute();
      } else if (e.key === "t" && onToggleTheatre) {
        e.preventDefault();
        onToggleTheatre();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [duration, isPlaying, isMuted, onToggleTheatre]);

  const formatTime = (sec) => {
    if (isNaN(sec) || sec < 0) return "0:00";
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    if (h > 0) {
      return `${h}:${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
    }
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className={`relative group bg-black overflow-hidden select-none transition-all duration-300 ${
        isFullscreen
          ? "w-screen h-screen"
          : isTheatre
          ? "w-full aspect-[21/9] max-h-[72vh] rounded-none shadow-2xl"
          : "w-full aspect-video rounded-2xl shadow-2xl border border-white/5"
      }`}
    >
      {/* Dynamic Ambient Glow Canvas */}
      <canvas
        ref={canvasRef}
        width={32}
        height={18}
        className="absolute inset-0 w-full h-full object-cover blur-3xl opacity-35 scale-110 pointer-events-none -z-0"
      />

      {/* HTML5 Video Element */}
      <video
        ref={videoRef}
        className="w-full h-full object-contain relative z-10 cursor-pointer"
        onClick={togglePlay}
        onTimeUpdate={() => {
          setIsLoading(false);
          handleTimeUpdate();
        }}
        onLoadedMetadata={handleLoadedMetadata}
        onPlay={() => {
          setIsLoading(false);
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onPlaying={() => {
          setIsLoading(false);
          setIsPlaying(true);
        }}
        onCanPlay={() => setIsLoading(false)}
        onError={() => {
          console.warn("Video element error, attempting direct stream fallback");
          fallbackToDirectRef.current?.();
        }}
        onEnded={onEnded}
      />

      {/* Playback Error overlay */}
      {playbackError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md p-6 text-center">
          <p className="text-red-400 text-sm font-semibold mb-2">{playbackError}</p>
          <button
            onClick={() => {
              setPlaybackError(null);
              setIsLoading(true);
              if (videoRef.current) {
                videoRef.current.load();
                videoRef.current.play().catch(() => {});
              }
            }}
            className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white"
          >
            Retry Playback
          </button>
        </div>
      )}

      {/* Loading Spinner */}
      {isLoading && !playbackError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-none">
          <div className="w-12 h-12 border-4 border-red-500/30 border-t-red-500 rounded-full animate-spin" />
        </div>
      )}

      {/* SponsorBlock Skip Notification Toast */}
      {skipNotice && (
        <div className="absolute top-6 left-6 z-30 flex items-center gap-3 bg-black/80 backdrop-blur-md px-4 py-2.5 rounded-xl border border-green-500/40 text-white text-xs shadow-lg animate-fade-in">
          <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
          <span>Skipped {skipNotice.category}</span>
          <button
            onClick={() => {
              if (videoRef.current) videoRef.current.currentTime = skipNotice.from;
              setSkipNotice(null);
            }}
            className="ml-2 px-2 py-0.5 rounded bg-white/20 hover:bg-white/30 font-medium"
          >
            Undo
          </button>
        </div>
      )}

      {/* Glass Player Controls Overlay */}
      <div
        className={`absolute inset-x-0 bottom-0 z-30 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-4 transition-opacity duration-300 ${
          showControls ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Interactive Seekbar with Chapter Markers */}
        <div
          className="relative w-full h-2 group/seek hover:h-3.5 bg-white/20 rounded-full cursor-pointer mb-3 transition-all"
          onClick={handleSeek}
        >
          {/* Progress fill */}
          <div
            className="absolute left-0 top-0 bottom-0 bg-red-600 rounded-full group-hover/seek:bg-red-500 transition-all"
            style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
          />
          {/* Scrubber thumb */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 bg-red-600 rounded-full shadow-md scale-0 group-hover/seek:scale-100 transition-transform"
            style={{ left: `calc(${(currentTime / (duration || 1)) * 100}% - 7px)` }}
          />

          {/* Chapter break marks */}
          {chapters.map((ch, idx) => (
            <div
              key={idx}
              title={ch.title}
              className="absolute top-0 bottom-0 w-0.5 bg-black/60 pointer-events-none"
              style={{ left: `${(ch.startSec / (duration || 1)) * 100}%` }}
            />
          ))}
        </div>

        {/* Controls Toolbar */}
        <div className="flex items-center justify-between text-white/90">
          {/* Left: Play, Volume, Time */}
          <div className="flex items-center gap-3">
            <button
              onClick={togglePlay}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
              title={isPlaying ? "Pause (k)" : "Play (k)"}
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            </button>

            <div className="flex items-center gap-2 group/vol">
              <button
                onClick={toggleMute}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
                title={isMuted ? "Unmute (m)" : "Mute (m)"}
              >
                {isMuted || volume === 0 ? <VolumeX size={20} /> : <Volume2 size={20} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-0 group-hover/vol:w-20 transition-all duration-200 h-1 accent-red-600 cursor-pointer"
              />
            </div>

            <div className="text-xs font-mono tracking-tight text-white/70 ml-1">
              <span>{formatTime(currentTime)}</span>
              <span className="mx-1">/</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Right: Quality, Speed, Theatre, PiP, Fullscreen */}
          <div className="flex items-center gap-1">
            {/* Speed Selector */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowSpeedMenu(!showSpeedMenu);
                  setShowQualityMenu(false);
                }}
                className="px-2 py-1 text-xs font-semibold hover:bg-white/10 rounded-md transition-colors"
                title="Playback speed"
              >
                {playbackSpeed}x
              </button>
              {showSpeedMenu && (
                <div className="absolute bottom-10 right-0 bg-neutral-900/95 backdrop-blur-md rounded-xl p-1.5 border border-white/10 shadow-2xl flex flex-col gap-0.5 min-w-[90px] z-50">
                  {[0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setPlaybackSpeed(s);
                        if (videoRef.current) videoRef.current.playbackRate = s;
                        setShowSpeedMenu(false);
                      }}
                      className={`text-xs text-left px-2.5 py-1 rounded-md transition-colors ${
                        playbackSpeed === s ? "bg-red-600 text-white font-bold" : "hover:bg-white/10 text-white/80"
                      }`}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quality Selector */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowQualityMenu(!showQualityMenu);
                  setShowSpeedMenu(false);
                }}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
                title="Resolution"
              >
                <Settings size={18} />
              </button>
              {showQualityMenu && (
                <div className="absolute bottom-10 right-0 bg-neutral-900/95 backdrop-blur-md rounded-xl p-1.5 border border-white/10 shadow-2xl flex flex-col gap-0.5 min-w-[110px] z-50 max-h-56 overflow-y-auto">
                  <button
                    onClick={() => {
                      if (hlsRef.current) hlsRef.current.currentLevel = -1;
                      setCurrentQuality("auto");
                      setShowQualityMenu(false);
                    }}
                    className={`text-xs text-left px-3 py-1.5 rounded-md ${
                      currentQuality === "auto" ? "bg-red-600 text-white font-bold" : "hover:bg-white/10 text-white/80"
                    }`}
                  >
                    Auto
                  </button>
                  {qualities.map((q) => (
                    <button
                      key={q.label}
                      onClick={() => {
                        if (hlsRef.current) {
                          hlsRef.current.currentLevel = q.index;
                        } else if (q.url && videoRef.current) {
                          const curr = videoRef.current.currentTime;
                          videoRef.current.src = q.url;
                          videoRef.current.load();
                          videoRef.current.currentTime = curr;
                          videoRef.current.play().catch(() => {});
                        }
                        setCurrentQuality(q.label);
                        setShowQualityMenu(false);
                      }}
                      className={`text-xs text-left px-3 py-1.5 rounded-md ${
                        currentQuality === q.label ? "bg-red-600 text-white font-bold" : "hover:bg-white/10 text-white/80"
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Theatre Mode Toggle */}
            {onToggleTheatre && (
              <button
                onClick={onToggleTheatre}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
                title="Theatre mode (t)"
              >
                <Tv size={18} />
              </button>
            )}

            {/* Picture-in-Picture */}
            <button
              onClick={togglePiP}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
              title="Picture-in-Picture"
            >
              <PictureInPicture size={18} />
            </button>

            {/* Fullscreen Toggle */}
            <button
              onClick={toggleFullscreen}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
              title="Fullscreen (f)"
            >
              {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
