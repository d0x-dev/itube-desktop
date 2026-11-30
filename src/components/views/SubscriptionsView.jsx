import React, { useState, useEffect } from "react";
import { Bell, MoreVertical, Radio } from "lucide-react";

export default function SubscriptionsView({ onSelectVideo, onSelectChannel, userProfile }) {
  const [channels, setChannels] = useState([]);
  const [videos, setVideos] = useState([]);
  const [selectedChannelId, setSelectedChannelId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSubscriptions();
  }, [userProfile?.isLoggedIn]);

  const loadSubscriptions = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch channel list
      const chRes = await window.api?.library?.getSubscribedChannels();
      if (chRes?.ok && Array.isArray(chRes.channels)) {
        setChannels(chRes.channels);
      }

      // 2. Fetch subscriptions video feed
      const feedRes = await window.api?.feed?.getSubscriptions();
      if (feedRes?.ok && Array.isArray(feedRes.videos)) {
        setVideos(feedRes.videos);
      }
    } catch (e) {
      console.error("Error loading subscriptions:", e);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredVideos = selectedChannelId
    ? videos.filter((v) => v.channelId === selectedChannelId || v.channel === selectedChannelId)
    : videos;

  return (
    <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-600/20 text-red-500 flex items-center justify-center">
            <Bell size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Subscriptions</h1>
            <p className="text-xs text-white/50">
              Latest uploads from your {channels.length} subscribed channels
            </p>
          </div>
        </div>
      </div>

      {/* Subscribed Channels Avatar Carousel */}
      {channels.length > 0 && (
        <div className="flex items-center gap-4 overflow-x-auto pb-2 no-scrollbar">
          <button
            onClick={() => setSelectedChannelId(null)}
            className={`flex flex-col items-center gap-1.5 flex-shrink-0 group`}
          >
            <div
              className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-xs border-2 transition-all ${
                selectedChannelId === null
                  ? "border-red-500 bg-red-600/20 text-white"
                  : "border-white/10 bg-neutral-800 text-white/70 hover:border-white/30"
              }`}
            >
              All
            </div>
            <span className="text-[11px] text-white/70 truncate max-w-[70px]">All</span>
          </button>

          {channels.map((ch) => {
            const isSelected = selectedChannelId === ch.id || selectedChannelId === ch.title;
            return (
              <button
                key={ch.id || ch.title}
                onClick={() => setSelectedChannelId(isSelected ? null : (ch.id || ch.title))}
                className="flex flex-col items-center gap-1.5 flex-shrink-0 group cursor-pointer"
              >
                <div
                  className={`w-14 h-14 rounded-full overflow-hidden bg-neutral-800 flex items-center justify-center text-xs font-bold text-white border-2 transition-all ${
                    isSelected
                      ? "border-red-500 scale-105"
                      : "border-white/10 group-hover:border-white/40"
                  }`}
                >
                  {ch.thumbnail ? (
                    <img
                      src={ch.thumbnail}
                      alt={ch.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    ch.title?.charAt(0) || "C"
                  )}
                </div>
                <span className="text-[11px] text-white/80 group-hover:text-white truncate max-w-[70px]">
                  {ch.title}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Feed Content */}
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
      ) : filteredVideos.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-white/40">
          <Bell size={48} className="text-white/20 mb-3" />
          <p className="text-sm font-semibold">No recent videos found</p>
          <p className="text-xs text-white/30 mt-1">
            New videos from subscribed channels will show up here
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredVideos.map((video) => (
            <div
              key={video.id}
              onClick={() => onSelectVideo(video.id)}
              className="group flex flex-col gap-3 cursor-pointer"
            >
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
                {(video.duration > 0 || video.durationText) && (
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 font-mono text-[11px] font-semibold text-white/95 backdrop-blur-sm">
                    {video.durationText ||
                      `${Math.floor(video.duration / 60)}:${
                        (video.duration % 60 < 10 ? "0" : "") + (video.duration % 60)
                      }`}
                  </span>
                )}
              </div>

              <div className="flex gap-3 px-0.5">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onSelectChannel) onSelectChannel(video.channelId || video.channel);
                  }}
                  className="w-9 h-9 rounded-full bg-neutral-800 border border-white/10 overflow-hidden flex items-center justify-center text-xs font-bold text-white flex-shrink-0 hover:opacity-80 transition-opacity"
                >
                  {video.avatar ? (
                    <img
                      src={video.avatar}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    video.channel?.charAt(0) || "C"
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-white/95 line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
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
                  <p className="text-[11px] text-white/40 mt-0.5">
                    {video.views && `${video.views}`} {video.uploaded && `• ${video.uploaded}`}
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
