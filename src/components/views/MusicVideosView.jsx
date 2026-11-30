import React, { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  VolumeX,
  Tv,
  ListMusic,
  Mic2,
  Search,
} from "lucide-react";

export default function MusicVideosView({ onOpenCompanionVideo }) {
  const [tracks, setTracks] = useState([]);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [lyrics, setLyrics] = useState(null);
  const [showLyrics, setShowLyrics] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [isMuted, setIsMuted] = useState(false);

  const audioRef = useRef(null);

  useEffect(() => {
    // Load initial music feed
    window.api?.feed?.getTrending().then((res) => {
      if (res?.ok && res.videos?.length) {
        setTracks(res.videos);
        if (!currentTrack) setCurrentTrack(res.videos[0]);
      }
    });
  }, []);

  // When track changes, load stream & lyrics
  useEffect(() => {
    if (!currentTrack) return;
    setIsPlaying(false);
    setCurrentTime(0);
    setLyrics(null);

    let isMounted = true;
    window.api?.music?.getSongStream(currentTrack.id).then((res) => {
      if (!isMounted) return;
      if (res?.streamUrl && audioRef.current) {
        audioRef.current.src = res.streamUrl;
        audioRef.current.play().catch(() => {});
        setIsPlaying(true);
      }
    });

    window.api?.music?.getLyrics(currentTrack.id, {
      title: currentTrack.title,
      artist: currentTrack.channel,
    }).then((res) => {
      if (!isMounted) return;
      if (res?.lyrics) {
        const parsed = parseLrc(res.lyrics);
        setLyrics(parsed);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [currentTrack]);

  function parseLrc(text) {
    if (!text) return [];
    const lines = text.split("\n");
    const result = [];
    const timeExp = /\[(\d{2}):(\d{2})\.(\d{2,3})\]/;
    for (const line of lines) {
      const match = timeExp.exec(line);
      if (match) {
        const min = parseInt(match[1], 10);
        const sec = parseInt(match[2], 10);
        const ms = parseInt(match[3].padEnd(3, "0"), 10);
        const timeSec = min * 60 + sec + ms / 1000;
        const content = line.replace(timeExp, "").trim();
        if (content) {
          result.push({ time: timeSec, text: content });
        }
      }
    }
    return result;
  }

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (audioRef.current.paused) {
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    } else {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleTimeUpdate = () => {
    if (!audioRef.current) return;
    setCurrentTime(audioRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (!audioRef.current) return;
    setDuration(audioRef.current.duration);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-gradient-to-b from-[#1a0a10] via-[#0b0b0e] to-[#08080a] select-none">
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden p-8 gap-8">
        {/* Left: Now Playing Artwork & Companion Video Switch */}
        <div className="w-80 flex flex-col items-center justify-center gap-6">
          <div className="relative w-64 h-64 rounded-3xl overflow-hidden shadow-2xl shadow-red-950/40 border border-white/10 group">
            <img
              src={currentTrack?.thumbnail || "https://i.ytimg.com/vi/default/hqdefault.jpg"}
              alt={currentTrack?.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            {/* Ambient artwork glow */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
          </div>

          <div className="text-center w-full px-2">
            <h2 className="text-base font-bold text-white truncate">{currentTrack?.title || "Select a song"}</h2>
            <p className="text-xs text-white/50 truncate mt-1">{currentTrack?.channel || "iMusic"}</p>
          </div>

          {/* Switch to Companion Video Button */}
          {currentTrack && (
            <button
              onClick={() => onOpenCompanionVideo && onOpenCompanionVideo(currentTrack.id)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-lg shadow-red-600/30 transform hover:scale-105"
            >
              <Tv size={15} />
              <span>Watch Companion Video</span>
            </button>
          )}
        </div>

        {/* Right: Lyrics / Queue View */}
        <div className="flex-1 flex flex-col bg-white/5 backdrop-blur-xl rounded-3xl border border-white/5 p-6 overflow-hidden">
          <div className="flex items-center justify-between pb-4 border-b border-white/5">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowLyrics(false)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  !showLyrics ? "bg-white text-black" : "text-white/60 hover:text-white"
                }`}
              >
                Music Queue
              </button>
              <button
                onClick={() => setShowLyrics(true)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  showLyrics ? "bg-white text-black" : "text-white/60 hover:text-white"
                }`}
              >
                <Mic2 size={13} />
                <span>Live Lyrics</span>
              </button>
            </div>
            <span className="text-xs text-white/40">{tracks.length} songs available</span>
          </div>

          {showLyrics ? (
            <div className="flex-1 overflow-y-auto py-6 px-4 flex flex-col gap-5 custom-scrollbar text-center">
              {lyrics && lyrics.length > 0 ? (
                lyrics.map((l, i) => {
                  const isActive =
                    currentTime >= l.time && (i === lyrics.length - 1 || currentTime < lyrics[i + 1].time);
                  return (
                    <p
                      key={i}
                      className={`text-base md:text-lg transition-all duration-300 font-medium ${
                        isActive
                          ? "text-red-400 font-bold scale-105"
                          : "text-white/40 hover:text-white/70"
                      }`}
                    >
                      {l.text}
                    </p>
                  );
                })
              ) : (
                <div className="flex-1 flex items-center justify-center text-white/40 text-sm italic">
                  No synchronized lyrics available for this track.
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto py-3 flex flex-col gap-2 custom-scrollbar">
              {tracks.map((t, idx) => (
                <div
                  key={t.id}
                  onClick={() => setCurrentTrack(t)}
                  className={`flex items-center gap-3.5 p-2.5 rounded-2xl cursor-pointer transition-all ${
                    currentTrack?.id === t.id
                      ? "bg-white/15 border border-white/10"
                      : "hover:bg-white/5"
                  }`}
                >
                  <img src={t.thumbnail} alt="" className="w-11 h-11 rounded-xl object-cover bg-neutral-800" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{t.title}</p>
                    <p className="text-[11px] text-white/50 truncate mt-0.5">{t.channel}</p>
                  </div>
                  <span className="text-xs font-mono text-white/40">
                    {t.duration > 0 && `${Math.floor(t.duration / 60)}:${(t.duration % 60 < 10 ? "0" : "") + (t.duration % 60)}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Music Player Bar */}
      <div className="h-20 bg-black/80 backdrop-blur-2xl border-t border-white/5 px-6 flex items-center justify-between">
        {/* Track snippet */}
        <div className="flex items-center gap-3 w-64 min-w-0">
          <img
            src={currentTrack?.thumbnail || "https://i.ytimg.com/vi/default/hqdefault.jpg"}
            alt=""
            className="w-12 h-12 rounded-xl object-cover bg-neutral-800"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">{currentTrack?.title || "No track"}</p>
            <p className="text-[11px] text-white/50 truncate">{currentTrack?.channel || "iTube"}</p>
          </div>
        </div>

        {/* Center Controls */}
        <div className="flex flex-col items-center gap-1.5 flex-1 max-w-md">
          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                const idx = tracks.findIndex((t) => t.id === currentTrack?.id);
                if (idx > 0) setCurrentTrack(tracks[idx - 1]);
              }}
              className="text-white/70 hover:text-white"
            >
              <SkipBack size={18} />
            </button>
            <button
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform"
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} className="translate-x-0.5" />}
            </button>
            <button
              onClick={() => {
                const idx = tracks.findIndex((t) => t.id === currentTrack?.id);
                if (idx < tracks.length - 1) setCurrentTrack(tracks[idx + 1]);
              }}
              className="text-white/70 hover:text-white"
            >
              <SkipForward size={18} />
            </button>
          </div>

          <div className="w-full flex items-center gap-2 text-[10px] font-mono text-white/50">
            <span>{Math.floor(currentTime / 60)}:{(currentTime % 60 < 10 ? "0" : "") + Math.floor(currentTime % 60)}</span>
            <div
              className="flex-1 h-1 bg-white/20 rounded-full cursor-pointer relative"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const pos = (e.clientX - rect.left) / rect.width;
                if (audioRef.current) audioRef.current.currentTime = pos * (duration || 1);
              }}
            >
              <div
                className="h-full bg-red-500 rounded-full"
                style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
              />
            </div>
            <span>{Math.floor(duration / 60)}:{(duration % 60 < 10 ? "0" : "") + Math.floor(duration % 60)}</span>
          </div>
        </div>

        {/* Right Volume & Actions */}
        <div className="flex items-center gap-3 w-64 justify-end">
          <button onClick={() => setIsMuted(!isMuted)} className="text-white/60 hover:text-white">
            {isMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={isMuted ? 0 : volume}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              setVolume(val);
              if (audioRef.current) audioRef.current.volume = val;
            }}
            className="w-20 h-1 accent-red-600 cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}
