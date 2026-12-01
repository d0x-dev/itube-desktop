import React, { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import dashjs from "dashjs";
import {
  Maximize,
  Minimize,
  Tv,
  PictureInPicture,
  HelpCircle,
  Forward,
  Rewind,
  Volume2,
  VolumeX,
  Zap,
  Menu,
  X,
} from "lucide-react";
import {
  AndroidPlay as PlayIcon,
  AndroidPause as PauseIcon,
  AndroidVolumeUp as VolumeUpIcon,
  AndroidVolumeOff as VolumeOffIcon,
  SettingsPlayerIcon,
} from "./PlayerActionIcons";

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

const KEYBOARD_SHORTCUTS = [
  { key: "Space / K", action: "Play / Pause" },
  { key: "J / ←", action: "Rewind 10s / 5s" },
  { key: "L / →", action: "Forward 10s / 5s" },
  { key: "0..9", action: "Seek to 0%..90%" },
  { key: "F", action: "Fullscreen" },
  { key: "T", action: "Theatre mode" },
  { key: "M", action: "Mute / Unmute" },
  { key: "↑ / ↓", action: "Volume up / down" },
  { key: "C", action: "Toggle captions" },
  { key: "Shift + ?", action: "Show shortcuts" },
];

export default function VideoPlayer({
  videoId,
  title,
  onEnded,
  isTheatre = false,
  onToggleTheatre,
}) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const hlsRef = useRef(null);
  const dashRef = useRef(null);
  const blobUrlRef = useRef(null);
  const fallbackToDirectRef = useRef(null);
  const audioUrlRef = useRef(null);
  const hasFallenBackRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isAdaptive, setIsAdaptive] = useState(false);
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
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [qualityDetails, setQualityDetails] = useState({}); // Store bitrate/codec info per quality
  const [hoveredTime, setHoveredTime] = useState(null); // For seekbar preview
  const [showPiPMenu, setShowPiPMenu] = useState(false);

  const controlsTimeoutRef = useRef(null);
  const seekbarRef = useRef(null);

  // Handle PiP enter/exit events
  useEffect(() => {
    const handlePiPEnter = () => setShowPiPMenu(true);
    const handlePiPLeave = () => setShowPiPMenu(false);

    document.addEventListener("enterpictureinpicture", handlePiPEnter);
    document.addEventListener("leavepictureinpicture", handlePiPLeave);

    return () => {
      document.removeEventListener("enterpictureinpicture", handlePiPEnter);
      document.removeEventListener("leavepictureinpicture", handlePiPLeave);
    };
  }, []);

  useEffect(() => {
    if (!videoId) return;
    setIsLoading(true);
    setPlaybackError(null);
    setCurrentTime(0);
    hasFallenBackRef.current = false;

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
        audioUrlRef.current = streamData?.audioUrl || streamData?.audioStream || null;

        if (!streamData?.ok && !streamData?.bestDirectStream && !streamData?.hlsUrl && !streamData?.dashMpd) {
          throw new Error(streamData?.error || "Stream unavailable");
        }

        const video = videoRef.current;
        if (!video) return;

        // Cleanup prior player instances
        if (dashRef.current) {
          dashRef.current.destroy();
          dashRef.current = null;
        }
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = null;
        }
        if (hlsRef.current) {
          hlsRef.current.destroy();
          hlsRef.current = null;
        }

        const fallbackToDirect = () => {
          if (hasFallenBackRef.current) {
            setIsLoading(false);
            return;
          }
          hasFallenBackRef.current = true;

          const resumeTime =
            video && !isNaN(video.currentTime) && video.currentTime > 0.5
              ? video.currentTime
              : 0;

          if (dashRef.current) {
            dashRef.current.destroy();
            dashRef.current = null;
          }
          if (hlsRef.current) {
            hlsRef.current.destroy();
            hlsRef.current = null;
          }

          const directUrl = streamData.bestDirectStream || streamData.muxedStreams?.[0]?.url;
          if (directUrl && video) {
            const seenFallback = new Set();
            const qList = [];

            // Keep all HD adaptive video qualities available if audio stream exists
            if (audioUrlRef.current && Array.isArray(streamData.videoStreams)) {
              for (const v of streamData.videoStreams) {
                const label = v.height ? `${v.height}p` : (v.quality || "720p");
                if (v.url && !seenFallback.has(label)) {
                  seenFallback.add(label);
                  qList.push({
                    label,
                    height: v.height || 0,
                    url: v.url,
                    isAdaptive: true,
                  });
                }
              }
            }

            // Add progressive muxed streams (e.g. 360p)
            for (const m of streamData.muxedStreams || []) {
              const label = m.height ? `${m.height}p` : (m.quality || "360p");
              if (m.url && !seenFallback.has(label)) {
                seenFallback.add(label);
                qList.push({
                  label,
                  height: m.height || 360,
                  url: m.url,
                  isAdaptive: false,
                });
              }
            }

            qList.sort((a, b) => (b.height || 0) - (a.height || 0));
            if (qList.length === 0) {
              qList.push({ label: "360p", height: 360, url: directUrl, isAdaptive: false });
            }

            setQualities(qList);
            const activeTarget = qList.find((q) => !q.isAdaptive) || qList[0];
            setCurrentQuality(activeTarget.label);

            if (activeTarget.isAdaptive && audioUrlRef.current && audioRef.current) {
              setIsAdaptive(true);
              const a = audioRef.current;
              a.src = audioUrlRef.current;
              a.muted = isMuted;
              a.volume = isMuted ? 0 : volume;
              a.load();

              video.muted = true;
              video.src = activeTarget.url;
              video.load();
              video.addEventListener(
                "loadedmetadata",
                () => {
                  if (resumeTime > 0 && videoRef.current) {
                    videoRef.current.currentTime = resumeTime;
                    if (audioRef.current) audioRef.current.currentTime = resumeTime;
                  }
                },
                { once: true }
              );
              video.play().then(() => {
                a.play().catch(() => {});
              }).catch((err) => {
                if (err?.name === "NotAllowedError") {
                  a.muted = true;
                  setIsMuted(true);
                  video.play().catch(() => {});
                }
              });
            } else {
              setIsAdaptive(false);
              if (audioRef.current) {
                audioRef.current.pause();
              }
              video.src = activeTarget.url;
              video.muted = isMuted;
              video.volume = isMuted ? 0 : volume;
              video.load();
              video.addEventListener(
                "loadedmetadata",
                () => {
                  if (resumeTime > 0 && videoRef.current) {
                    videoRef.current.currentTime = resumeTime;
                  }
                },
                { once: true }
              );
              video.play().catch((err) => {
                if (err?.name === "NotAllowedError") {
                  video.muted = true;
                  setIsMuted(true);
                  video.play().catch(() => {});
                }
              });
            }
          } else {
            setPlaybackError("Unable to play stream format.");
          }
        };
        fallbackToDirectRef.current = fallbackToDirect;

        // 1. DASH Adaptive Streaming (Highest Quality 1080p, 720p, 480p, etc.)
        if (streamData?.dashMpd) {
          const blob = new Blob([streamData.dashMpd], { type: "application/dash+xml" });
          const mpdUrl = URL.createObjectURL(blob);
          blobUrlRef.current = mpdUrl;

          const player = dashjs.MediaPlayer().create();
          dashRef.current = player;

          player.updateSettings({
            streaming: {
              abr: {
                autoSwitchBitrate: { video: true, audio: true },
              },
              buffer: {
                bufferTimeAtTopQuality: 30,
                stableBufferTime: 12,
              },
              retryAttempts: {
                MPD: 2,
                MediaSegment: 3,
                InitializationSegment: 3,
              },
            },
          });

          setIsAdaptive(false);
          if (audioRef.current) {
            audioRef.current.pause();
          }
          video.muted = isMuted;
          video.volume = isMuted ? 0 : volume;

          player.initialize(video, mpdUrl, true);

          player.on(dashjs.MediaPlayer.events.CAN_PLAY, () => {
            if (isMounted) setIsLoading(false);
          });

          // Pre-populate qualities immediately from streamData.videoStreams so menu is never stuck on Auto-only
          if (Array.isArray(streamData.videoStreams) && streamData.videoStreams.length > 0) {
            const seenPre = new Set();
            const preQ = [];
            const preDetails = {};
            for (const v of streamData.videoStreams) {
              const label = v.height ? `${v.height}p` : (v.quality || "360p");
              if (!seenPre.has(label)) {
                seenPre.add(label);
                preQ.push({
                  label,
                  height: v.height || 0,
                  repId: v.itag ? String(v.itag) : undefined,
                  bitrate: v.bitrate,
                  codec: v.mimeType?.split('codecs="')[1]?.split('"')[0] || "",
                });
                preDetails[label] = {
                  bitrate: v.bitrate ? `${Math.round(v.bitrate / 1000)} kbps` : "—",
                  codec: v.mimeType?.split('codecs="')[1]?.split('"')[0] || "—",
                };
              }
            }
            if (preQ.length > 0) {
              setQualities(preQ);
              setQualityDetails(preDetails);
            }
          }

          player.on(dashjs.MediaPlayer.events.STREAM_INITIALIZED, () => {
            if (!isMounted) return;
            try {
              const reps =
                (typeof player.getRepresentationsByType === "function"
                  ? player.getRepresentationsByType("video")
                  : null) ||
                (typeof player.getBitrateInfoListFor === "function"
                  ? player.getBitrateInfoListFor("video")
                  : null) ||
                [];

              const sorted = [...reps].sort((a, b) => (b.height || 0) - (a.height || 0));
              const seen = new Set();
              const qList = [];
              const details = {};

              for (const b of sorted) {
                if (!b.height) continue;
                const label = `${b.height}p`;
                if (!seen.has(label)) {
                  seen.add(label);
                  const kbps = b.bitrateInKbit || (b.bandwidth ? Math.round(b.bandwidth / 1000) : b.bitrate ? Math.round(b.bitrate / 1000) : 0);
                  const codec = b.codecs || b.codec || "";
                  qList.push({
                    label,
                    height: b.height,
                    repId: b.id,
                    bitrateIndex: b.index ?? b.absoluteIndex ?? b.qualityIndex,
                    bitrate: b.bandwidth || b.bitrate,
                    codec,
                  });
                  details[label] = {
                    bitrate: kbps ? `${kbps} kbps` : "—",
                    codec: codec || "—",
                  };
                }
              }
              if (qList.length > 0) {
                setQualities(qList);
                setQualityDetails(details);
              }
              setCurrentQuality("auto");
            } catch (err) {
              console.warn("Failed to read DASH representations:", err);
            } finally {
              setIsLoading(false);
            }
          });

          player.on(dashjs.MediaPlayer.events.ERROR, (e) => {
            console.warn("DASH error, falling back to direct stream:", e);
            fallbackToDirect();
          });
        } else if (streamData?.hlsUrl && Hls.isSupported()) {
          // 2. HLS Streaming (Live streams and VisionOS / iOS HLS)
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: false,
            backBufferLength: 90,
          });
          hlsRef.current = hls;
          hls.loadSource(streamData.hlsUrl);
          hls.attachMedia(video);

          hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
            if (!isMounted) return;
            const seen = new Set();
            const qList = [];
            const details = {};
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
                  bitrate: l.bitrate,
                  codec: l.codec,
                });
                details[label] = {
                  bitrate: l.bitrate ? `${Math.round(l.bitrate / 1000)} kbps` : "—",
                  codec: l.codec || "—",
                };
              }
            }
            setQualities(qList);
            setQualityDetails(details);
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
          // 3. Fallback to direct progressive stream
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
      if (dashRef.current) {
        dashRef.current.destroy();
        dashRef.current = null;
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [videoId]);

  // Stall Watchdog: If buffering/waiting lasts > 10 seconds at 0:00 with no data ready, auto-fallback to progressive stream
  useEffect(() => {
    let stallTimer = null;
    if (isLoading && currentTime === 0 && !playbackError) {
      stallTimer = setTimeout(() => {
        if (isLoading && currentTime === 0 && !playbackError && (!videoRef.current || videoRef.current.readyState < 2)) {
          console.warn("Playback stall detected (>10s), triggering smooth progressive fallback");
          fallbackToDirectRef.current?.();
        }
      }, 10000);
    }
    return () => {
      if (stallTimer) clearTimeout(stallTimer);
    };
  }, [isLoading, currentTime, playbackError]);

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
    const vTime = videoRef.current.currentTime;
    setCurrentTime(vTime);

    if (isAdaptive && audioRef.current) {
      const a = audioRef.current;
      if (Math.abs(a.currentTime - vTime) > 0.25) {
        a.currentTime = vTime;
      }
      if (videoRef.current.paused && !a.paused) {
        a.pause();
      } else if (!videoRef.current.paused && a.paused) {
        a.play().catch(() => {});
      }
    }
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
      if (isAdaptive && audioRef.current) {
        audioRef.current.play().catch(() => {});
      }
    } else {
      videoRef.current.pause();
      if (isAdaptive && audioRef.current) {
        audioRef.current.pause();
      }
    }
  };

  const seekTo = useCallback((targetTime) => {
    const maxDur = duration || videoRef.current?.duration || 0;
    const newTime = Math.max(0, maxDur > 0 ? Math.min(maxDur, targetTime) : targetTime);
    setCurrentTime(newTime);
    if (dashRef.current && typeof dashRef.current.seek === "function") {
      dashRef.current.seek(newTime);
    } else if (videoRef.current) {
      videoRef.current.currentTime = newTime;
      if (isAdaptive && audioRef.current) {
        audioRef.current.currentTime = newTime;
      }
    }
  }, [duration, isAdaptive]);

  const handleSeek = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const maxDur = duration || videoRef.current?.duration || 0;
    seekTo(pos * maxDur);
  }, [duration, seekTo]);

  const handleSeekHover = useCallback((e) => {
    if (!seekbarRef.current) return;
    const rect = seekbarRef.current.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    const newTime = pos * duration;
    setHoveredTime(newTime);
  }, [duration]);

  const handleSeekHoverLeave = useCallback(() => {
    setHoveredTime(null);
  }, []);

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);
    if (videoRef.current) {
      if (isAdaptive) {
        videoRef.current.muted = true;
      } else {
        videoRef.current.volume = val;
        videoRef.current.muted = val === 0;
      }
    }
    if (isAdaptive && audioRef.current) {
      audioRef.current.volume = val;
      audioRef.current.muted = val === 0;
      if (val > 0 && videoRef.current && !videoRef.current.paused && audioRef.current.paused) {
        audioRef.current.play().catch(() => {});
      }
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      if (isAdaptive) {
        videoRef.current.muted = true;
      } else {
        videoRef.current.muted = nextMuted;
      }
    }
    if (isAdaptive && audioRef.current) {
      audioRef.current.muted = nextMuted;
      if (!nextMuted && videoRef.current && !videoRef.current.paused && audioRef.current.paused) {
        audioRef.current.play().catch(() => {});
      }
    }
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
      } else if (e.key === "j") {
        e.preventDefault();
        if (videoRef.current) seekTo(videoRef.current.currentTime - 10);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (videoRef.current) seekTo(videoRef.current.currentTime - 5);
      } else if (e.key === "l") {
        e.preventDefault();
        if (videoRef.current) seekTo(videoRef.current.currentTime + 10);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (videoRef.current) seekTo(videoRef.current.currentTime + 5);
      } else if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        if (videoRef.current && duration > 0) {
          seekTo(duration * (parseInt(e.key, 10) / 10));
        }
      } else if (e.key === "f") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === "m") {
        e.preventDefault();
        toggleMute();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const newVol = Math.min(1, volume + 0.05);
        setVolume(newVol);
        if (videoRef.current) videoRef.current.volume = newVol;
        if (audioRef.current) audioRef.current.volume = newVol;
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        const newVol = Math.max(0, volume - 0.05);
        setVolume(newVol);
        if (videoRef.current) videoRef.current.volume = newVol;
        if (audioRef.current) audioRef.current.volume = newVol;
      } else if (e.key === "t" && onToggleTheatre) {
        e.preventDefault();
        onToggleTheatre();
      } else if (e.key === "?" && e.shiftKey) {
        e.preventDefault();
        setShowShortcuts(true);
      } else if (e.key === "c") {
        e.preventDefault();
        if (videoRef.current && videoRef.current.textTracks) {
          const tracks = videoRef.current.textTracks;
          for (let i = 0; i < tracks.length; i++) {
            tracks[i].mode = tracks[i].mode === "showing" ? "hidden" : "showing";
          }
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [duration, isPlaying, isMuted, onToggleTheatre, volume, seekTo]);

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

  // Calculate segment positions for seekbar
  const segmentMarkers = segments.map((seg) => ({
    start: (seg.startSec / (duration || 1)) * 100,
    end: (seg.endSec / (duration || 1)) * 100,
    category: seg.category,
  }));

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
          if (isAdaptive && audioRef.current) {
            audioRef.current.muted = isMuted;
            audioRef.current.volume = isMuted ? 0 : volume;
            if (audioRef.current.paused) audioRef.current.play().catch(() => {});
          } else if (videoRef.current) {
            videoRef.current.muted = isMuted;
            videoRef.current.volume = isMuted ? 0 : volume;
          }
        }}
        onCanPlay={() => setIsLoading(false)}
        onError={() => {
          console.warn("Video element error, attempting direct stream fallback");
          fallbackToDirectRef.current?.();
        }}
        onEnded={() => {
          if (isAdaptive && audioRef.current) {
            audioRef.current.pause();
          }
          if (onEnded) onEnded();
        }}
      />

      {/* Synchronized companion audio element for HD adaptive formats */}
      <audio ref={audioRef} preload="auto" className="hidden" />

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
        {/* Interactive Seekbar with Chapter & SponsorBlock Markers */}
        <div
          ref={seekbarRef}
          className="relative w-full h-2 group/seek hover:h-3.5 bg-white/20 rounded-full cursor-pointer mb-3 transition-all"
          onClick={handleSeek}
          onMouseMove={handleSeekHover}
          onMouseLeave={handleSeekHoverLeave}
        >
          {/* SponsorBlock segments (colored markers on seekbar) */}
          {segmentMarkers.map((seg, idx) => (
            <div
              key={idx}
              className="absolute top-0 bottom-0 bg-yellow-500/60 pointer-events-none"
              style={{ left: `${seg.start}%`, width: `${seg.end - seg.start}%` }}
              title={seg.category}
            />
          ))}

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
              className="absolute top-0 bottom-0 w-0.5 bg-white/60 pointer-events-none"
              style={{ left: `${(ch.startSec / (duration || 1)) * 100}%` }}
            />
          ))}

          {/* Hover preview timestamp */}
          {hoveredTime !== null && (
            <div
              className="absolute bottom-full left-0 mb-1 -translate-x-1/2 px-2 py-1 bg-neutral-900/95 backdrop-blur-md rounded text-xs font-mono text-white shadow-lg pointer-events-none z-10"
              style={{ left: `calc(${(hoveredTime / (duration || 1)) * 100}%)` }}
            >
              {formatTime(hoveredTime)}
            </div>
          )}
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
              {isPlaying ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
            </button>

            <button
              onClick={() => {
                if (videoRef.current) videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 10);
              }}
              className="p-2 hover:bg-white/10 rounded-full transition-colors hidden sm:flex"
              title="Rewind 10s (j)"
            >
              <Rewind size={18} />
            </button>

            <button
              onClick={() => {
                if (videoRef.current) videoRef.current.currentTime = Math.min(duration, videoRef.current.currentTime + 10);
              }}
              className="p-2 hover:bg-white/10 rounded-full transition-colors hidden sm:flex"
              title="Forward 10s (l)"
            >
              <Forward size={18} />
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

          {/* Right: Quality, Speed, Theatre, PiP, Fullscreen, Shortcuts */}
          <div className="flex items-center gap-1">
            {/* Speed Selector */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowSpeedMenu(!showSpeedMenu);
                  setShowQualityMenu(false);
                  setShowShortcuts(false);
                }}
                className="px-2 py-1 text-xs font-semibold hover:bg-white/10 rounded-md transition-colors"
                title="Playback speed"
              >
                {playbackSpeed}x
              </button>
              {showSpeedMenu && (
                <div className="absolute bottom-10 right-0 bg-neutral-900/95 backdrop-blur-md rounded-xl p-1.5 border border-white/10 shadow-2xl flex flex-col gap-0.5 min-w-[90px] z-50">
                  {SPEED_OPTIONS.map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setPlaybackSpeed(s);
                        if (videoRef.current) videoRef.current.playbackRate = s;
                        if (isAdaptive && audioRef.current) audioRef.current.playbackRate = s;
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

            {/* Quality Selector with Bitrate/Codec Info */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowQualityMenu(!showQualityMenu);
                  setShowSpeedMenu(false);
                  setShowShortcuts(false);
                }}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
                title="Resolution"
              >
                <SettingsPlayerIcon size={18} />
              </button>
              {showQualityMenu && (
                <div className="absolute bottom-10 right-0 bg-neutral-900/95 backdrop-blur-md rounded-xl p-1.5 border border-white/10 shadow-2xl flex flex-col gap-0.5 min-w-[150px] z-50 max-h-72 overflow-y-auto">
                  <button
                    onClick={() => {
                      if (dashRef.current) {
                        dashRef.current.updateSettings({
                          streaming: { abr: { autoSwitchBitrate: { video: true } } },
                        });
                      } else if (hlsRef.current) {
                        hlsRef.current.currentLevel = -1;
                      }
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
                          if (dashRef.current) {
                            dashRef.current.updateSettings({
                              streaming: { abr: { autoSwitchBitrate: { video: false } } },
                            });
                            if (q.repId && typeof dashRef.current.setRepresentationForTypeById === "function") {
                              dashRef.current.setRepresentationForTypeById("video", q.repId, true);
                            } else if (typeof q.bitrateIndex === "number" && typeof dashRef.current.setRepresentationForTypeByIndex === "function") {
                              dashRef.current.setRepresentationForTypeByIndex("video", q.bitrateIndex, true);
                            } else if (typeof q.bitrateIndex === "number" && typeof dashRef.current.setQualityFor === "function") {
                              dashRef.current.setQualityFor("video", q.bitrateIndex);
                            }
                          } else if (hlsRef.current) {
                            hlsRef.current.currentLevel = q.index;
                          } else if (q.url && videoRef.current) {
                            const v = videoRef.current;
                            const curr = v.currentTime || 0;
                            const wasPlaying = !v.paused;

                            if (q.isAdaptive && audioUrlRef.current && audioRef.current) {
                              setIsAdaptive(true);
                              const a = audioRef.current;
                              if (a.src !== audioUrlRef.current) {
                                a.src = audioUrlRef.current;
                                a.load();
                              }
                              a.currentTime = curr;
                              a.muted = isMuted;
                              a.volume = isMuted ? 0 : volume;
                              v.muted = true;
                              v.src = q.url;
                              v.load();
                              v.currentTime = curr;
                              if (wasPlaying) {
                                v.play().catch(() => {});
                                a.play().catch(() => {});
                              }
                            } else {
                              setIsAdaptive(false);
                              if (audioRef.current) audioRef.current.pause();
                              v.muted = isMuted;
                              v.volume = isMuted ? 0 : volume;
                              v.src = q.url;
                              v.load();
                              v.currentTime = curr;
                              if (wasPlaying) v.play().catch(() => {});
                            }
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

            {/* Keyboard Shortcuts */}
            <div className="relative">
              <button
                onClick={() => setShowShortcuts(!showShortcuts)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
                title="Keyboard shortcuts (Shift+?)"
              >
                <HelpCircle size={18} />
              </button>
              {showShortcuts && (
                <div className="absolute bottom-10 right-0 bg-neutral-900/95 backdrop-blur-md rounded-2xl p-4 border border-white/10 shadow-2xl min-w-[280px] z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-bold text-white">Keyboard Shortcuts</h4>
                    <button
                      onClick={() => setShowShortcuts(false)}
                      className="p-1.5 hover:bg-white/10 rounded-lg text-white/50 transition-colors"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {KEYBOARD_SHORTCUTS.map((s, i) => (
                      <div key={i} className="flex items-center justify-between py-1 px-2 rounded-lg hover:bg-white/5">
                        <kbd className="font-mono bg-white/10 px-1.5 py-0.5 rounded text-white/80 text-[10px]">{s.key}</kbd>
                        <span className="text-white/70 ml-2 text-left">{s.action}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* SponsorBlock Visual Legend (when hovering seekbar) */}
      {segments.length > 0 && showControls && (
        <div className="absolute bottom-20 left-4 right-4 z-30 flex flex-wrap gap-2 justify-center pointer-events-none">
          {["sponsor", "selfpromo", "interaction", "intro", "outro", "preview", "music_offtopic", "poi_highlight", "filler"].map((cat) => {
            const hasSeg = segments.some(s => s.category === cat);
            if (!hasSeg) return null;
            const colors = {
              sponsor: "bg-yellow-500",
              selfpromo: "bg-orange-500",
              interaction: "bg-purple-500",
              intro: "bg-blue-500",
              outro: "bg-green-500",
              preview: "bg-pink-500",
              music_offtopic: "bg-red-500",
              poi_highlight: "bg-teal-500",
              filler: "bg-gray-500",
            };
            return (
              <div key={cat} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-sm border border-white/10 text-xs">
                <span className={`w-2 h-2 rounded ${colors[cat] || "bg-white/50"}`} />
                <span className="text-white/80 capitalize">{cat.replace("_", " ")}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
