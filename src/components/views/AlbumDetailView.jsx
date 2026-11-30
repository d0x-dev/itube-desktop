import React, { useState, useEffect } from "react";
import { Disc3, Play, Shuffle, Heart, Video } from "lucide-react";

export default function AlbumDetailView({ albumId, onSelectVideo, onSelectChannel }) {
  const [album, setAlbum] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!albumId) return;
    setIsLoading(true);

    let isMounted = true;
    window.api?.album?.getDetails({ albumId }).then((res) => {
      if (!isMounted) return;
      if (res?.ok && res.album) {
        setAlbum(res.album);
      }
      setIsLoading(false);
    }).catch((e) => {
      console.error("Error loading album:", e);
      if (isMounted) setIsLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, [albumId]);

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden custom-scrollbar animate-pulse">
        <div className="w-full md:w-80 lg:w-96 p-6 flex flex-col gap-6 bg-white/5 flex-shrink-0">
          <div className="w-full aspect-square rounded-2xl bg-white/5" />
          <div className="h-6 bg-white/5 rounded w-3/4" />
          <div className="h-4 bg-white/5 rounded w-1/2" />
        </div>
      </div>
    );
  }

  if (!album) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-white/40">
        <p className="text-sm">Album could not be loaded.</p>
      </div>
    );
  }

  const { title, artist, year, thumbnail, tracks = [] } = album;

  const handlePlayAll = () => {
    if (tracks.length > 0) {
      onSelectVideo(tracks[0].id);
    }
  };

  const handleShuffle = () => {
    if (tracks.length > 0) {
      const randomIdx = Math.floor(Math.random() * tracks.length);
      onSelectVideo(tracks[randomIdx].id);
    }
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden custom-scrollbar">
      {/* Left Hero Panel */}
      <div className="w-full md:w-80 lg:w-96 p-6 flex flex-col gap-6 bg-gradient-to-b from-purple-950/20 via-[#0a0a0d] to-[#0a0a0d] border-r border-white/5 flex-shrink-0">
        <div className="w-full aspect-square rounded-2xl overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl relative group">
          {thumbnail ? (
            <img
              src={thumbnail}
              alt={title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-white/5 text-white/40">
              <Disc3 size={64} />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-bold text-red-500 uppercase tracking-widest">
            Album
          </span>
          <h1 className="text-2xl font-bold text-white tracking-tight">{title}</h1>
          <button
            onClick={() => onSelectChannel && onSelectChannel(artist)}
            className="text-xs text-white/80 hover:text-white font-semibold text-left"
          >
            {artist}
          </button>
          <p className="text-xs text-white/40">
            {tracks.length} tracks {year && `• ${year}`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePlayAll}
            disabled={tracks.length === 0}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-white/90 text-black text-xs font-bold transition-all disabled:opacity-40"
          >
            <Play size={14} className="fill-black" />
            <span>Play</span>
          </button>
          <button
            onClick={handleShuffle}
            disabled={tracks.length === 0}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-all border border-white/10 disabled:opacity-40"
          >
            <Shuffle size={14} />
            <span>Shuffle</span>
          </button>
        </div>
      </div>

      {/* Right Tracks List */}
      <div className="flex-1 overflow-y-auto px-6 py-6 custom-scrollbar flex flex-col gap-1">
        {tracks.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 text-white/40">
            <Disc3 size={48} className="text-white/20 mb-3" />
            <p className="text-sm font-semibold">No tracks in this album</p>
          </div>
        ) : (
          tracks.map((track, idx) => (
            <div
              key={track.id + "-" + idx}
              onClick={() => onSelectVideo(track.id)}
              className="group flex items-center gap-4 px-4 py-3 rounded-xl hover:bg-white/5 transition-all cursor-pointer"
            >
              <span className="text-xs font-semibold text-white/40 w-5 text-center flex-shrink-0 group-hover:hidden">
                {idx + 1}
              </span>
              <div className="w-5 text-center flex-shrink-0 hidden group-hover:flex items-center justify-center text-white">
                <Play size={14} className="fill-white" />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-xs md:text-sm font-semibold text-white/95 truncate group-hover:text-red-400 transition-colors">
                  {track.title}
                </h3>
                <p className="text-xs text-white/50 truncate mt-0.5">{track.artist}</p>
              </div>

              <div className="text-xs text-white/40 font-mono">
                {track.durationText ||
                  (track.duration > 0
                    ? `${Math.floor(track.duration / 60)}:${
                        (track.duration % 60 < 10 ? "0" : "") + (track.duration % 60)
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
