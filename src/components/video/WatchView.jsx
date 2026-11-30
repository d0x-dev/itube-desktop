import React, { useEffect, useState, useRef } from "react";
import VideoPlayer from "./VideoPlayer";
import {
  LikeIcon,
  DislikeIcon,
  ShareIcon,
  DownloadIcon,
  MoreIcon,
  ClipIcon,
  SaveIcon,
} from "./PlayerActionIcons";
import {
  CheckCircle2,
  Check,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Flame,
} from "lucide-react";

function ShortsSvgIcon({ className = "w-5 h-5 text-red-500" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.77 10.32l-1.2-.5a3.16 3.16 0 00-4.08-1.57l-.37.16a3.18 3.18 0 00-1.89-2.07 3.17 3.17 0 00-3.66 1.4L4.8 11.23a3.18 3.18 0 001.52 4.22l1.2.5a3.16 3.16 0 004.08 1.57l.37-.16a3.18 3.18 0 001.89 2.07 3.17 3.17 0 003.66-1.4l1.77-3.49a3.18 3.18 0 00-1.52-4.22zM10 14.5v-5l4.5 2.5-4.5 2.5z" />
    </svg>
  );
}

export default function WatchView({
  videoId,
  onSelectVideo,
  onSelectShort,
  onSelectChannel,
}) {
  const [details, setDetails] = useState(null);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [commentsDisabled, setCommentsDisabled] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isDisliked, setIsDisliked] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isDescExpanded, setIsDescExpanded] = useState(false);
  const [isTheatre, setIsTheatre] = useState(false);
  const [ambientEnabled, setAmbientEnabled] = useState(() => {
    return localStorage.getItem("itube_ambient_mode") !== "false";
  });
  const [activeChip, setActiveChip] = useState("All");
  const [downloadState, setDownloadState] = useState(null); // null | 'downloading' | 'completed'
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [toastMessage, setToastMessage] = useState(null);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const triggerToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    if (!videoId) return;
    setDetails(null);
    setComments([]);
    setLoadingComments(true);
    setCommentsDisabled(false);
    setDownloadState(null);
    setIsLiked(false);
    setIsDisliked(false);

    let isMounted = true;

    // Fetch video details with rich metadata
    window.api?.video?.getDetails(videoId).then((res) => {
      if (!isMounted) return;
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

    // Check if liked in library
    window.api?.library?.getLiked?.().then((res) => {
      if (!isMounted) return;
      const liked = res?.liked?.some((v) => v.id === videoId);
      if (liked != null) setIsLiked(Boolean(liked));
    });

    // Fetch comments
    window.api?.video?.getComments(videoId).then((res) => {
      if (!isMounted) return;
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
      if (isMounted) setLoadingComments(false);
    });

    // Listen to download progress
    const unsub = window.api?.download?.onProgress((prog) => {
      if (!isMounted) return;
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
      isMounted = false;
      if (unsub) unsub();
    };
  }, [videoId]);

  const handleToggleLike = async () => {
    if (!details) return;
    const nextState = !isLiked;
    setIsLiked(nextState);
    if (nextState) setIsDisliked(false);

    await window.api?.library?.toggleLike({
      id: details.id,
      title: details.title,
      channel: details.channel,
      thumbnail: details.thumbnail,
      duration: details.durationSec,
    });
    window.api?.video?.toggleLike?.({ videoId: details.id, like: nextState });
    triggerToast(nextState ? "Added to Liked videos" : "Removed from Liked videos");
  };

  const handleToggleDislike = () => {
    const nextState = !isDisliked;
    setIsDisliked(nextState);
    if (nextState) setIsLiked(false);
    triggerToast(nextState ? "Marked as disliked" : "Dislike removed");
  };

  const handleShare = () => {
    const url = `https://youtu.be/${videoId}`;
    navigator.clipboard?.writeText(url);
    triggerToast("Link copied to clipboard");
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
      triggerToast("Download started");
    } else {
      setDownloadState(null);
      triggerToast("Stream unavailable for download");
    }
  };

  const handleSaveToPlaylist = () => {
    if (!details) return;
    window.api?.library?.addToWatchLater?.({
      id: details.id,
      title: details.title,
      channel: details.channel,
      thumbnail: details.thumbnail,
      duration: details.durationSec,
    });
    triggerToast("Saved to Watch Later");
  };

  const toggleAmbientMode = () => {
    const next = !ambientEnabled;
    setAmbientEnabled(next);
    localStorage.setItem("itube_ambient_mode", next ? "true" : "false");
    triggerToast(`Ambient mode ${next ? "on" : "off"}`);
    setShowMoreMenu(false);
  };

  // Recommendations filtering
  const allRelated = details?.related || [];
  const relatedShorts = details?.relatedShorts || [];

  const filteredRelated = allRelated.filter((item) => {
    if (activeChip === "All") return true;
    if (activeChip.startsWith("From ") && details?.channel) {
      return item.channel?.toLowerCase().includes(details.channel.toLowerCase());
    }
    return true;
  });

  const displayLikes = isLiked
    ? details?.likesFormatted
      ? details.likesFormatted
      : "1"
    : details?.likesFormatted || (details?.likes > 0 ? Number(details.likes).toLocaleString() : "Like");

  return (
    <div className="flex-1 overflow-y-auto px-4 md:px-8 py-4 flex flex-col custom-scrollbar relative">
      {/* Dynamic Ambient Glow Backdrop (diffuses outward from video frame across page background) */}
      {ambientEnabled && details?.thumbnail && (
        <div className="ambient-backdrop pointer-events-none absolute inset-x-0 -top-14 h-[640px] overflow-hidden -z-0">
          <img
            src={details.thumbnail}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover filter blur-[96px] saturate-[185%] brightness-[0.45] scale-125 opacity-70 transition-opacity duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0a0a0d]/70 to-[#0a0a0d]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(255,255,255,0.06),transparent_60%)]" />
        </div>
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-neutral-900/95 border border-white/10 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-2xl backdrop-blur-md animate-fade-in flex items-center gap-2">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Two-Column Watch Layout */}
      <div className="w-full max-w-[1680px] mx-auto flex flex-col lg:flex-row gap-6 relative z-10">
        {/* Left Primary Column: Video Player, Title, Channel Row, Actions, Description, Comments */}
        <div className="flex-1 flex flex-col gap-4 min-w-0">
          {/* Video Player */}
          <div className={`w-full transition-all duration-300 ${isTheatre ? "w-full aspect-[21/9] max-h-[72vh]" : "aspect-video"}`}>
            <VideoPlayer
              videoId={videoId}
              title={details?.title}
              isTheatre={isTheatre}
              onToggleTheatre={() => setIsTheatre(!isTheatre)}
              onEnded={() => {
                if (filteredRelated[0]?.id && onSelectVideo) {
                  onSelectVideo(filteredRelated[0].id);
                }
              }}
            />
          </div>

          {/* Video Title */}
          <div>
            <h1 className="text-lg md:text-xl font-bold text-white tracking-tight leading-snug">
              {details?.title || "Loading video..."}
            </h1>
          </div>

          {/* Channel Row & Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
            {/* Channel Info */}
            <div
              onClick={() => {
                if (onSelectChannel && details?.channel) {
                  onSelectChannel(details.channelId || details.channel);
                }
              }}
              className="flex items-center gap-3 cursor-pointer group"
            >
              {/* Channel Avatar */}
              <div className="w-10 h-10 rounded-full bg-neutral-800 border border-white/10 flex items-center justify-center font-bold text-sm text-white/90 overflow-hidden flex-shrink-0 group-hover:scale-105 transition-transform shadow-md">
                {details?.channelAvatar ? (
                  <img
                    src={details.channelAvatar}
                    alt={details?.channel}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : details?.channel ? (
                  details.channel.charAt(0)
                ) : (
                  "Y"
                )}
              </div>

              {/* Channel Name & Subscribers */}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-white/95 text-sm group-hover:text-red-400 transition-colors truncate">
                    {details?.channel || "Channel"}
                  </h3>
                  <CheckCircle2 size={13} className="text-white/60 fill-white/20 flex-shrink-0" />
                </div>
                <p className="text-[11px] text-white/50 font-medium">
                  {details?.subscriberCount || "Official Channel"}
                </p>
              </div>

              {/* Subscribe Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsSubscribed(!isSubscribed);
                  triggerToast(!isSubscribed ? `Subscribed to ${details?.channel}` : "Unsubscribed");
                }}
                className={`ml-3 px-4 py-1.5 rounded-full text-xs font-bold transition-all flex-shrink-0 shadow-md ${
                  isSubscribed
                    ? "bg-white/10 hover:bg-white/20 text-white border border-white/10"
                    : "bg-white hover:bg-white/90 text-black font-extrabold"
                }`}
              >
                {isSubscribed ? (
                  <span className="flex items-center gap-1.5">
                    <Check size={13} /> Subscribed
                  </span>
                ) : (
                  "Subscribe"
                )}
              </button>
            </div>

            {/* Action Pills Bar */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Segmented Like / Dislike Pill */}
              <div className="flex items-center bg-white/10 hover:bg-white/15 rounded-full backdrop-blur-md border border-white/5 shadow-sm transition-all overflow-hidden">
                <button
                  onClick={handleToggleLike}
                  className={`flex items-center gap-2 px-3.5 py-1.5 transition-colors text-xs font-semibold ${
                    isLiked ? "text-red-400 bg-white/10 font-bold" : "text-white/90 hover:bg-white/10"
                  }`}
                  title="I like this"
                >
                  <LikeIcon filled={isLiked} size={16} />
                  <span>{displayLikes}</span>
                </button>
                <div className="w-px h-4 bg-white/20" />
                <button
                  onClick={handleToggleDislike}
                  className={`px-3 py-1.5 transition-colors text-xs ${
                    isDisliked ? "text-red-400 bg-white/10" : "text-white/90 hover:bg-white/10"
                  }`}
                  title="I dislike this"
                >
                  <DislikeIcon filled={isDisliked} size={16} />
                </button>
              </div>

              {/* Share Pill (from Android ic_menu_share.xml) */}
              <button
                onClick={handleShare}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/15 text-white/90 backdrop-blur-md border border-white/5 shadow-sm transition-all"
                title="Share video"
              >
                <ShareIcon size={16} />
                <span>Share</span>
              </button>

              {/* Download Pill (from Android ic_menu_download.xml) */}
              <button
                onClick={handleStartDownload}
                disabled={downloadState === "completed"}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/15 text-white/90 backdrop-blur-md border border-white/5 shadow-sm transition-all"
                title="Download video"
              >
                {downloadState === "completed" ? (
                  <>
                    <Check size={15} className="text-green-400" />
                    <span>Saved</span>
                  </>
                ) : downloadState === "downloading" ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    <span>{downloadProgress}%</span>
                  </>
                ) : (
                  <>
                    <DownloadIcon size={16} />
                    <span>Download</span>
                  </>
                )}
              </button>

              {/* Clip Pill */}
              <button
                onClick={() => triggerToast("Clip created and ready to share")}
                className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/15 text-white/90 backdrop-blur-md border border-white/5 shadow-sm transition-all"
                title="Clip video"
              >
                <ClipIcon size={16} />
                <span>Clip</span>
              </button>

              {/* Save / Bookmark Pill */}
              <button
                onClick={handleSaveToPlaylist}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white/10 hover:bg-white/15 text-white/90 backdrop-blur-md border border-white/5 shadow-sm transition-all"
                title="Save to playlist"
              >
                <SaveIcon size={16} />
                <span>Save</span>
              </button>

              {/* More Menu Dropdown Pill (from Android more_horiz.xml) */}
              <div className="relative">
                <button
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/15 text-white/90 backdrop-blur-md border border-white/5 shadow-sm transition-all flex items-center justify-center"
                  title="More actions"
                >
                  <MoreIcon size={18} />
                </button>

                {showMoreMenu && (
                  <div className="absolute right-0 bottom-11 bg-neutral-900/95 border border-white/10 rounded-2xl shadow-2xl backdrop-blur-md p-1.5 min-w-[170px] z-50 flex flex-col gap-0.5 animate-in fade-in zoom-in-95 duration-150">
                    <button
                      onClick={toggleAmbientMode}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-white/90 hover:bg-white/10 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <Flame size={14} className={ambientEnabled ? "text-amber-400" : "text-white/40"} />
                        Ambient mode
                      </span>
                      <span className="text-[10px] text-white/50">{ambientEnabled ? "On" : "Off"}</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowMoreMenu(false);
                        handleShare();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-white/90 hover:bg-white/10 transition-colors"
                    >
                      <ShareIcon size={14} />
                      <span>Copy link</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Description Box */}
          <div
            onClick={() => setIsDescExpanded(!isDescExpanded)}
            className="bg-white/5 hover:bg-white/10 transition-colors rounded-2xl p-3.5 cursor-pointer text-sm border border-white/5 select-text"
          >
            <div className="flex items-center gap-3 text-xs font-bold text-white/90 mb-1.5">
              <span>{Number(details?.views || 0).toLocaleString()} views</span>
              <span>•</span>
              <span>{details?.relativeDate || "Recently uploaded"}</span>
              <span>•</span>
              <span className="text-white/50 font-normal">HD 1080p / 4K</span>
            </div>
            <p className={`text-xs md:text-sm text-white/80 whitespace-pre-line leading-relaxed ${isDescExpanded ? "" : "line-clamp-3"}`}>
              {details?.description || "No description provided."}
            </p>
            <button className="flex items-center gap-1 text-xs text-white/60 hover:text-white mt-2 font-bold transition-colors">
              <span>{isDescExpanded ? "Show less" : "...more"}</span>
              {isDescExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>

          {/* Comments Section */}
          <div className="flex flex-col gap-4 pt-2">
            <div className="flex items-center gap-6">
              <h2 className="text-base font-bold text-white">
                {comments.length > 0 ? `${comments.length.toLocaleString()} Comments` : "Comments"}
              </h2>
              <button className="flex items-center gap-1.5 text-xs font-semibold text-white/70 hover:text-white transition-colors">
                <SlidersHorizontal size={14} />
                <span>Sort by</span>
              </button>
            </div>

            {/* Comment Input Box */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-neutral-800 border border-white/10 flex items-center justify-center font-bold text-xs text-white">
                D
              </div>
              <input
                type="text"
                placeholder="Add a comment..."
                className="flex-1 bg-transparent border-b border-white/20 focus:border-white focus:outline-none py-1.5 text-xs text-white placeholder-white/40 transition-colors"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.target.value.trim()) {
                    triggerToast("Comment submitted");
                    e.target.value = "";
                  }
                }}
              />
            </div>

            {/* Comments List */}
            {loadingComments ? (
              <div className="flex items-center gap-2 py-4 text-white/50 text-xs">
                <div className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                <span>Loading comments...</span>
              </div>
            ) : commentsDisabled ? (
              <div className="py-6 text-center text-white/40 text-xs italic bg-white/5 rounded-2xl border border-white/5">
                Comments are turned off for this video.
              </div>
            ) : comments.length === 0 ? (
              <p className="text-white/40 text-xs italic py-3">No comments yet.</p>
            ) : (
              <div className="flex flex-col gap-4 mt-2">
                {comments.slice(0, 30).map((c) => (
                  <div key={c.id} className="flex gap-3 text-xs">
                    <img
                      src={c.avatar || "https://i.ytimg.com/vi/default/hqdefault.jpg"}
                      alt={c.author}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover bg-neutral-800 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold text-white/90 truncate">{c.author}</span>
                        <span className="text-[11px] text-white/50">{c.published}</span>
                      </div>
                      <p className="text-white/80 leading-relaxed whitespace-pre-wrap">{c.text}</p>
                      <div className="flex items-center gap-3 mt-1.5 text-[11px] text-white/50">
                        <span className="flex items-center gap-1 cursor-pointer hover:text-white">
                          <LikeIcon size={13} />
                          {c.likes > 0 && c.likes}
                        </span>
                        <span className="cursor-pointer hover:text-white">
                          <DislikeIcon size={13} />
                        </span>
                        {c.replyCount > 0 && (
                          <span className="font-semibold text-blue-400 cursor-pointer">
                            {c.replyCount} replies
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Category Chips, Related Videos & Shorts Shelf */}
        <div className="w-full lg:w-[400px] flex flex-col gap-3 flex-shrink-0">
          {/* Horizontal Category Chips (Matches Image 1) */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 select-none">
            {["All", details?.channel ? `From ${details.channel}` : "Related", "Related", "For you"].map((chip) => (
              <button
                key={chip}
                onClick={() => setActiveChip(chip)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  activeChip === chip
                    ? "bg-white text-black font-bold shadow-md"
                    : "bg-white/10 hover:bg-white/15 text-white/80"
                }`}
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Related Videos List */}
          <div className="flex flex-col gap-3">
            {!details ? (
              Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex gap-2.5 p-1 rounded-xl animate-pulse">
                  <div className="w-40 aspect-video rounded-xl bg-white/5 flex-shrink-0" />
                  <div className="flex-1 flex flex-col justify-center gap-2">
                    <div className="h-3 bg-white/10 rounded w-5/6" />
                    <div className="h-2.5 bg-white/5 rounded w-1/2" />
                  </div>
                </div>
              ))
            ) : filteredRelated.length === 0 ? (
              <p className="text-white/40 text-xs italic px-2 py-4">No related videos found.</p>
            ) : (
              filteredRelated.map((item, index) => (
                <React.Fragment key={item.id}>
                  {/* Related Video Card */}
                  <div
                    onClick={() => onSelectVideo && onSelectVideo(item.id)}
                    className="flex gap-2.5 group p-1.5 rounded-xl hover:bg-white/10 transition-all cursor-pointer"
                  >
                    {/* Thumbnail */}
                    <div className="relative w-40 aspect-video rounded-xl overflow-hidden bg-neutral-900 flex-shrink-0 border border-white/5 shadow-md">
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
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 font-mono text-[10px] font-semibold text-white">
                          {Math.floor(item.duration / 60)}:
                          {(item.duration % 60 < 10 ? "0" : "") + (item.duration % 60)}
                        </span>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="flex flex-col justify-center min-w-0 flex-1">
                      <h4 className="text-xs font-semibold text-white line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
                        {item.title}
                      </h4>
                      <div className="flex items-center gap-1 mt-1 text-[11px] text-white/60">
                        <span className="truncate">{item.channel}</span>
                        <CheckCircle2 size={11} className="text-white/40 flex-shrink-0" />
                      </div>
                      <p className="text-[10px] text-white/40 mt-0.5">{item.views}</p>
                    </div>
                  </div>

                  {/* Shorts Shelf in the middle of recommendations (Matches Image 1) */}
                  {index === 1 && relatedShorts.length > 0 && (
                    <div className="my-2 py-3 border-y border-white/10 flex flex-col gap-2.5">
                      <div className="flex items-center gap-1.5 px-1">
                        <ShortsSvgIcon className="w-4 h-4 text-red-500" />
                        <h3 className="text-xs font-bold text-white uppercase tracking-wider">Shorts</h3>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {relatedShorts.slice(0, 2).map((s) => (
                          <div
                            key={s.id}
                            onClick={() => onSelectShort ? onSelectShort(s.id) : onSelectVideo(s.id)}
                            className="w-full aspect-[9/16] rounded-xl overflow-hidden bg-neutral-900 border border-white/5 relative group cursor-pointer shadow-md hover:shadow-xl transition-all"
                          >
                            <img
                              src={s.thumbnail || `https://i.ytimg.com/vi/${s.id}/hqdefault.jpg`}
                              alt={s.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent flex flex-col justify-end p-2">
                              <h5 className="text-[11px] font-semibold text-white line-clamp-2 leading-tight group-hover:text-red-400">
                                {s.title}
                              </h5>
                              <p className="text-[9px] text-white/60 mt-0.5 font-medium">{s.views}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </React.Fragment>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
