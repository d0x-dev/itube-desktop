import React, { useState, useEffect } from "react";
import { CheckCircle2, Bell, Share2, MoreVertical, Play, ListVideo, Film, ChevronRight } from "lucide-react";

export default function ChannelView({ channelId, onSelectVideo, onSelectShort, onSelectPlaylist }) {
  const [channelData, setChannelData] = useState(null);
  const [activeTab, setActiveTab] = useState("videos");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);

  useEffect(() => {
    if (!channelId) return;
    setIsLoading(true);

    let isMounted = true;
    window.api?.channel?.getDetails({ channelId }).then((res) => {
      if (!isMounted) return;
      if (res?.ok && res.channel) {
        setChannelData(res.channel);
      }
      setIsLoading(false);
    }).catch((e) => {
      console.error("Failed to load channel details:", e);
      if (isMounted) setIsLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, [channelId]);

  if (isLoading) {
    return (
      <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar flex flex-col gap-6 animate-pulse">
        <div className="w-full h-44 md:h-56 rounded-3xl bg-white/5" />
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 rounded-full bg-white/5 flex-shrink-0" />
          <div className="flex-1 flex flex-col gap-3">
            <div className="h-6 bg-white/5 rounded w-1/3" />
            <div className="h-4 bg-white/5 rounded w-1/4" />
          </div>
        </div>
      </div>
    );
  }

  if (!channelData) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-white/40">
        <p className="text-sm">Unable to load channel details.</p>
      </div>
    );
  }

  const {
    title,
    handle,
    description,
    banner,
    avatar,
    subscribers,
    videoCount,
    videos = [],
    shorts = [],
    playlists = [],
  } = channelData;

  const displayTitle = typeof title === "string" ? title : (title?.text || "Channel");
  const displayHandle = typeof handle === "string" ? handle : (handle?.text || "");
  const displaySubscribers = typeof subscribers === "string" ? subscribers : (subscribers?.text || "");
  const displayVideoCount = typeof videoCount === "string" ? videoCount : (videoCount?.text || "");
  const displayDescription = typeof description === "string" ? description : (description?.text || "");

  return (
    <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col">
      {/* Channel Banner */}
      {banner ? (
        <div className="w-full h-44 sm:h-52 md:h-64 overflow-hidden relative bg-neutral-900">
          <img
            src={banner}
            alt={displayTitle}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0d] via-transparent to-transparent opacity-80" />
        </div>
      ) : (
        <div className="w-full h-32 bg-gradient-to-r from-red-950/40 via-purple-950/30 to-blue-950/40 border-b border-white/5" />
      )}

      {/* Channel Header Information */}
      <div className="px-8 py-6 flex flex-col gap-6 max-w-7xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          {/* Avatar */}
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden bg-neutral-800 border-2 border-white/10 shadow-2xl flex-shrink-0 flex items-center justify-center text-3xl font-bold text-white">
            {avatar ? (
              <img
                src={avatar}
                alt={displayTitle}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              displayTitle?.charAt?.(0) || "C"
            )}
          </div>

          {/* Metadata */}
          <div className="flex-1 min-w-0 flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight truncate">
                {displayTitle}
              </h1>
              <CheckCircle2 size={18} className="text-white/60 flex-shrink-0 fill-white/20" />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-white/60 font-medium">
              {displayHandle && <span>{displayHandle}</span>}
              {displayHandle && displaySubscribers && <span>•</span>}
              {displaySubscribers && <span>{displaySubscribers}</span>}
              {(displayHandle || displaySubscribers) && displayVideoCount && <span>•</span>}
              {displayVideoCount && <span>{displayVideoCount}</span>}
            </div>

            {displayDescription && (
              <p className="text-xs text-white/50 line-clamp-2 mt-1 max-w-3xl leading-relaxed">
                {displayDescription}
              </p>
            )}

            {/* Subscribe & Action Buttons */}
            <div className="flex items-center gap-3 mt-3">
              <button
                onClick={() => setIsSubscribed(!isSubscribed)}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-all shadow-md ${
                  isSubscribed
                    ? "bg-white/10 hover:bg-white/20 text-white border border-white/10"
                    : "bg-white hover:bg-white/90 text-black font-extrabold"
                }`}
              >
                {isSubscribed ? "Subscribed" : "Subscribe"}
              </button>
            </div>
          </div>
        </div>

        {/* Channel Navigation Tabs */}
        <div className="flex items-center gap-6 border-b border-white/10 text-sm font-semibold select-none">
          <button
            onClick={() => setActiveTab("videos")}
            className={`pb-3 relative transition-colors ${
              activeTab === "videos" ? "text-white" : "text-white/50 hover:text-white"
            }`}
          >
            Videos
            {activeTab === "videos" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-white rounded-full" />
            )}
          </button>

          <button
            onClick={() => setActiveTab("shorts")}
            className={`pb-3 relative transition-colors ${
              activeTab === "shorts" ? "text-white" : "text-white/50 hover:text-white"
            }`}
          >
            Shorts
            {activeTab === "shorts" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-white rounded-full" />
            )}
          </button>

          <button
            onClick={() => setActiveTab("playlists")}
            className={`pb-3 relative transition-colors ${
              activeTab === "playlists" ? "text-white" : "text-white/50 hover:text-white"
            }`}
          >
            Playlists
            {activeTab === "playlists" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-white rounded-full" />
            )}
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === "videos" && (
          videos.length === 0 ? (
            <div className="py-16 text-center text-white/40 text-sm">
              No videos available for this channel.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {videos.map((v) => (
                <div
                  key={v.id}
                  onClick={() => onSelectVideo(v.id)}
                  className="group flex flex-col gap-2.5 cursor-pointer"
                >
                  <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-neutral-900 border border-white/5 group-hover:border-white/15 shadow-md group-hover:shadow-xl transition-all">
                    <img
                      src={v.thumbnail || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`}
                      alt={v.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {(v.duration > 0 || v.durationText) && (
                      <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 font-mono text-[10px] font-semibold text-white/95">
                        {v.durationText ||
                          `${Math.floor(v.duration / 60)}:${
                            (v.duration % 60 < 10 ? "0" : "") + (v.duration % 60)
                          }`}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="text-xs md:text-sm font-semibold text-white line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
                      {v.title}
                    </h3>
                    <p className="text-[11px] text-white/40 mt-1">
                      {v.views && `${v.views}`} {v.uploaded && `• ${v.uploaded}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {activeTab === "shorts" && (
          shorts.length === 0 ? (
            <div className="py-16 text-center text-white/40 text-sm">
              No Shorts found for this channel.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {shorts.map((s) => (
                <div
                  key={s.id}
                  onClick={() => onSelectShort ? onSelectShort(s.id, shorts) : onSelectVideo(s.id)}
                  className="w-full aspect-[9/16] rounded-2xl overflow-hidden bg-neutral-900 border border-white/5 relative group cursor-pointer shadow-md hover:shadow-2xl transition-all"
                >
                  <img
                    src={s.thumbnail || `https://i.ytimg.com/vi/${s.id}/hqdefault.jpg`}
                    alt={s.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent flex flex-col justify-end p-3">
                    <h4 className="text-xs font-semibold text-white line-clamp-2 group-hover:text-red-400">
                      {s.title}
                    </h4>
                    {s.views && (
                      <p className="text-[10px] text-white/60 mt-1 font-medium">{s.views}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {activeTab === "playlists" && (
          playlists.length === 0 ? (
            <div className="py-16 text-center text-white/40 text-sm">
              No playlists found for this channel.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {playlists.map((pl) => (
                <div
                  key={pl.id}
                  onClick={() => onSelectPlaylist ? onSelectPlaylist(pl.id) : null}
                  className="group flex flex-col gap-2.5 cursor-pointer"
                >
                  <div className="relative w-full aspect-video rounded-2xl overflow-hidden bg-neutral-900 border border-white/5 group-hover:border-white/15 shadow-md group-hover:shadow-xl transition-all">
                    {pl.thumbnail ? (
                      <img
                        src={pl.thumbnail}
                        alt={pl.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-white/5 text-white/40">
                        <ListVideo size={32} />
                      </div>
                    )}
                    <div className="absolute bottom-0 inset-x-0 bg-black/80 backdrop-blur-md px-3 py-1.5 flex items-center justify-between text-xs font-semibold text-white">
                      <div className="flex items-center gap-1.5">
                        <ListVideo size={14} />
                        <span>Playlist</span>
                      </div>
                      {pl.videoCount && <span>{pl.videoCount}</span>}
                    </div>
                  </div>
                  <h3 className="text-xs md:text-sm font-semibold text-white line-clamp-2 group-hover:text-red-400">
                    {pl.title}
                  </h3>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}
