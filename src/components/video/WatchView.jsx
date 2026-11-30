import React, { useEffect, useState } from "react";
import VideoPlayer from "./VideoPlayer";
import {
  ThumbsUp,
  Share2,
  Download,
  MessageSquare,
  ListVideo,
  ChevronDown,
  ChevronUp,
  Check,
} from "lucide-react";

export default function WatchView({ videoId, onSelectVideo, onSelectChannel }) {
  const [details, setDetails] = useState(null);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [commentsDisabled, setCommentsDisabled] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const [isTheatre, setIsTheatre] = useState(false);
  const [activeTab, setActiveTab] = useState("related"); // "related" | "comments" | "chapters"
  const [downloadState, setDownloadState] = useState(null); // null | 'downloading' | 'completed'
  const [downloadProgress, setDownloadProgress] = useState(0);

  useEffect(() => {
    if (!videoId) return;
    setDetails(null);
    setComments([]);
    setLoadingComments(true);
    setCommentsDisabled(false);
    setDownloadState(null);

    // Fetch video details
    window.api?.video?.getDetails(videoId).then((res) => {
      if (res?.ok && res.details) {
        setDetails(res.details);
        // Record to local cache history
        window.api?.library?.addToHistory({
          id: res.details.id,
          title: res.details.title,
          channel: res.details.channel,
          thumbnail: res.details.thumbnail,
          duration: res.details.durationSec,
          timestamp: Date.now(),
        });
        // Submit watch history to YouTube account
        window.api?.video?.recordWatch?.(videoId);
      }
    });

    // Check if liked in library or account
    window.api?.library?.getLiked?.().then((res) => {
      const liked = res?.liked?.some((v) => v.id === videoId);
      if (liked != null) setIsLiked(Boolean(liked));
    });

    // Fetch comments
    window.api?.video?.getComments(videoId).then((res) => {
      setLoadingComments(false);
      if (res?.ok) {
        if (res.commentsDisabled) {
          setCommentsDisabled(true);
          setComments([]);
        } else if (res.comments) {
          setComments(res.comments);
        }
      } else {
        setComments([]);
      }
    }).catch(() => {
      setLoadingComments(false);
    });

    // Listen to download progress
    const unsub = window.api?.download?.onProgress((prog) => {
      if (prog.id === videoId) {
        setDownloadProgress(prog.percent);
        if (prog.status === "completed") {
          setDownloadState("completed");
        } else {
          setDownloadState("downloading");
        }
      }
    });

    return () => {
      if (unsub) unsub();
    };
  }, [videoId]);

  const handleToggleLike = async () => {
    if (!details) return;
    const nextState = await window.api?.library?.toggleLike({
      id: details.id,
      title: details.title,
      channel: details.channel,
      thumbnail: details.thumbnail,
      duration: details.durationSec,
    });
    setIsLiked(nextState);
    window.api?.video?.toggleLike?.({ videoId: details.id, like: nextState });
  };

  const handleStartDownload = async () => {
    if (!details || downloadState) return;
    setDownloadState("downloading");
    setDownloadProgress(0);

    const stream = await window.api?.video?.getStream({ videoId });
    const downloadUrl = stream?.bestDirectStream || stream?.muxedStreams?.[0]?.url;
    if (downloadUrl) {
      window.api?.download?.start({
        id: videoId,
        url: downloadUrl,
        title: details.title,
        ext: "mp4",
      });
    }
  };

  const handleShare = () => {
    const url = `https://youtu.be/${videoId}`;
    navigator.clipboard?.writeText(url);
    alert("Video link copied to clipboard!");
  };

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-6 custom-scrollbar">
      {/* Video Player Section */}
      <div className={`w-full transition-all duration-300 ${isTheatre ? "max-w-6xl mx-auto" : ""}`}>
        <VideoPlayer
          videoId={videoId}
          title={details?.title}
          isTheatre={isTheatre}
          onToggleTheatre={() => setIsTheatre(!isTheatre)}
          onEnded={() => {
            if (details?.related?.[0]?.id && onSelectVideo) {
              onSelectVideo(details.related[0].id);
            }
          }}
        />
      </div>

      {/* Primary Video Metadata & Controls */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Left Column: Title, Actions, Channel, Description, Comments */}
        <div className="flex-1 flex flex-col gap-5 min-w-0">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight leading-snug">
              {details?.title || "Loading video..."}
            </h1>
          </div>

          {/* Channel Row & Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
            {/* Channel Info */}
            <div
              onClick={() => {
                if (onSelectChannel && details?.channel) {
                  onSelectChannel(details.channelId || details.channel);
                }
              }}
              className="flex items-center gap-3.5 cursor-pointer group"
            >
              <div className="w-11 h-11 rounded-full bg-neutral-800 border border-white/10 flex items-center justify-center font-bold text-sm text-white/90 overflow-hidden flex-shrink-0 group-hover:scale-105 transition-transform">
                {details?.channel ? details.channel.charAt(0) : "Y"}
              </div>
              <div className="min-w-0">
                <h3 className="font-semibold text-white/95 text-base group-hover:text-red-400 transition-colors truncate">
                  {details?.channel || "Channel"}
                </h3>
                <p className="text-xs text-white/50">Verified Creator</p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  alert("Subscribed to " + (details?.channel || "channel"));
                }}
                className="ml-3 px-4 py-1.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-white/90 transition-all flex-shrink-0"
              >
                Subscribe
              </button>
            </div>

            {/* Actions: Like, Share, Download */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleToggleLike}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold backdrop-blur-md transition-all ${
                  isLiked
                    ? "bg-red-600 text-white shadow-lg shadow-red-600/30"
                    : "bg-white/10 hover:bg-white/15 text-white/90"
                }`}
              >
                <ThumbsUp size={16} className={isLiked ? "fill-white" : ""} />
                <span>{isLiked ? "Liked" : "Like"}</span>
              </button>

              <button
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/15 text-white/90 backdrop-blur-md transition-all"
              >
                <Share2 size={16} />
                <span>Share</span>
              </button>

              <button
                onClick={handleStartDownload}
                disabled={downloadState === "completed"}
                className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/15 text-white/90 backdrop-blur-md transition-all"
              >
                {downloadState === "completed" ? (
                  <>
                    <Check size={16} className="text-green-400" />
                    <span>Saved</span>
                  </>
                ) : downloadState === "downloading" ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>{downloadProgress}%</span>
                  </>
                ) : (
                  <>
                    <Download size={16} />
                    <span>Download</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Description Box */}
          <div
            onClick={() => setIsDescExpanded(!isDescExpanded)}
            className="bg-white/5 hover:bg-white/10 transition-colors rounded-2xl p-4 cursor-pointer text-sm border border-white/5"
          >
            <div className="flex items-center gap-4 text-xs font-semibold text-white/70 mb-2">
              <span>{Number(details?.views || 0).toLocaleString()} views</span>
              <span>•</span>
              <span>HD 1080p / 4K</span>
            </div>
            <p className={`text-white/80 whitespace-pre-line leading-relaxed ${isDescExpanded ? "" : "line-clamp-3"}`}>
              {details?.description || "No description provided."}
            </p>
            <button className="flex items-center gap-1 text-xs text-white/50 hover:text-white mt-2 font-medium">
              <span>{isDescExpanded ? "Show less" : "Show more"}</span>
              {isDescExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {/* Tabs for Comments & Chapters */}
          <div className="flex items-center gap-4 border-b border-white/10 pt-2">
            <button
              onClick={() => setActiveTab("comments")}
              className={`pb-2 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
                activeTab === "comments" ? "border-red-500 text-white" : "border-transparent text-white/50 hover:text-white"
              }`}
            >
              <MessageSquare size={16} />
              <span>Comments ({comments.length})</span>
            </button>
            {details?.chapters?.length > 0 && (
              <button
                onClick={() => setActiveTab("chapters")}
                className={`pb-2 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
                  activeTab === "chapters" ? "border-red-500 text-white" : "border-transparent text-white/50 hover:text-white"
                }`}
              >
                <ListVideo size={16} />
                <span>Chapters ({details.chapters.length})</span>
              </button>
            )}
          </div>

          {/* Comments Panel */}
          {activeTab === "comments" && (
            <div className="flex flex-col gap-4 mt-2">
              {loadingComments ? (
                <div className="flex items-center gap-2 py-4 text-white/50 text-sm">
                  <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                  <span>Loading comments...</span>
                </div>
              ) : commentsDisabled ? (
                <div className="py-6 text-center text-white/40 text-sm italic bg-white/5 rounded-xl border border-white/5">
                  Comments are turned off for this video.
                </div>
              ) : comments.length === 0 ? (
                <p className="text-white/40 text-sm italic py-4">No comments found.</p>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="flex gap-3 text-sm">
                    <img
                      src={c.avatar || "https://i.ytimg.com/vi/default/hqdefault.jpg"}
                      alt={c.author}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover bg-neutral-800 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-white/60 mb-1">
                        <span className="font-semibold text-white/90 truncate">{c.author}</span>
                        <span>{c.published}</span>
                      </div>
                      <p className="text-white/80 leading-relaxed text-xs md:text-sm whitespace-pre-wrap">{c.text}</p>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-white/50">
                        <span className="flex items-center gap-1">
                          <ThumbsUp size={12} />
                          {c.likes > 0 && c.likes}
                        </span>
                        {c.replyCount > 0 && <span>{c.replyCount} replies</span>}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Chapters Panel */}
          {activeTab === "chapters" && details?.chapters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              {details.chapters.map((ch, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition-colors cursor-pointer border border-white/5"
                >
                  <div className="w-16 h-10 rounded-lg bg-neutral-800 overflow-hidden flex-shrink-0">
                    {ch.thumbnail && (
                      <img
                        src={ch.thumbnail}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{ch.title}</p>
                    <p className="text-[10px] text-white/50 font-mono mt-0.5">
                      {Math.floor(ch.startSec / 60)}:{(ch.startSec % 60 < 10 ? "0" : "") + (ch.startSec % 60)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Up Next / Related Videos Sidebar */}
        <div className="w-full lg:w-96 flex flex-col gap-3">
          <h3 className="text-sm font-bold text-white/90 tracking-wide uppercase px-1">Up Next</h3>
          <div className="flex flex-col gap-3">
            {!details ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex gap-3 p-2 rounded-xl animate-pulse">
                  <div className="w-40 aspect-video rounded-lg bg-white/5 flex-shrink-0" />
                  <div className="flex-1 flex flex-col justify-center gap-2">
                    <div className="h-3 bg-white/10 rounded w-5/6" />
                    <div className="h-2.5 bg-white/5 rounded w-1/2" />
                  </div>
                </div>
              ))
            ) : details.related?.length === 0 ? (
              <p className="text-white/40 text-xs italic px-2">No related videos found.</p>
            ) : (
              details.related?.map((item) => (
                <div
                  key={item.id}
                  onClick={() => onSelectVideo && onSelectVideo(item.id)}
                  className="flex gap-3 group p-2 rounded-xl hover:bg-white/10 transition-all cursor-pointer border border-transparent hover:border-white/5"
                >
                  <div className="relative w-40 aspect-video rounded-lg overflow-hidden bg-neutral-800 flex-shrink-0 flex items-center justify-center">
                    <img
                      src={item.thumbnail || `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`;
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {item.duration > 0 && (
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 font-mono text-[10px] text-white">
                        {Math.floor(item.duration / 60)}:
                        {(item.duration % 60 < 10 ? "0" : "") + (item.duration % 60)}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-col justify-center min-w-0">
                    <h4 className="text-xs font-semibold text-white line-clamp-2 group-hover:text-red-400 transition-colors">
                      {item.title}
                    </h4>
                    <p className="text-[11px] text-white/60 truncate mt-1">{item.channel}</p>
                    <p className="text-[10px] text-white/40 mt-0.5">{item.views}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
