import React from "react";
import {
  ThumbUpOutline,
  ThumbUpFilled,
  ThumbDownOutline,
  ThumbDownFilled,
  ShareIcon as AndroidShare,
  CommentIcon as AndroidComment,
  DownloadIcon as AndroidDownload,
  MoreHorizIcon as AndroidMoreHoriz,
  MoreVertIcon as AndroidMoreVert,
  ArrowOutwardIcon as AndroidArrowOutward,
  SparklesIcon as AndroidSparkles,
  PlayIcon as AndroidPlay,
  PauseIcon as AndroidPause,
  NextIcon as AndroidNext,
  PrevIcon as AndroidPrev,
  ReplayIcon as AndroidReplay,
  RepeatIcon as AndroidRepeat,
  RepeatOnIcon as AndroidRepeatOn,
  RepeatOneIcon as AndroidRepeatOne,
  RepeatOneOnIcon as AndroidRepeatOneOn,
  ShuffleIcon as AndroidShuffle,
  ShuffleOnIcon as AndroidShuffleOn,
  VolumeUpIcon as AndroidVolumeUp,
  VolumeOffIcon as AndroidVolumeOff,
  QueueMusicIcon as AndroidQueueMusic,
  LyricsIcon as AndroidLyrics,
  SettingsPlayerIcon,
  SettingsShortsIcon,
  SettingsCaptionsIcon,
  SettingsSponsorBlockIcon,
  SettingsAppearanceIcon,
  SettingsEffectsIcon,
  SettingsInfoIcon
} from "../common/AndroidIcons";

// Friendly aliases for player controls
export const VolumeUpIcon = AndroidVolumeUp;
export const VolumeOffIcon = AndroidVolumeOff;
export const PlayIcon = AndroidPlay;
export const PauseIcon = AndroidPause;
export const NextIcon = AndroidNext;
export const PrevIcon = AndroidPrev;
export const ReplayIcon = AndroidReplay;
export const RepeatIcon = AndroidRepeat;
export const ShuffleIcon = AndroidShuffle;

// Re-export Android vector icons directly for easy usage
export {
  ThumbUpOutline,
  ThumbUpFilled,
  ThumbDownOutline,
  ThumbDownFilled,
  AndroidShare,
  AndroidComment,
  AndroidDownload,
  AndroidMoreHoriz,
  AndroidMoreVert,
  AndroidArrowOutward,
  AndroidSparkles,
  AndroidPlay,
  AndroidPause,
  AndroidNext,
  AndroidPrev,
  AndroidReplay,
  AndroidRepeat,
  AndroidRepeatOn,
  AndroidRepeatOne,
  AndroidRepeatOneOn,
  AndroidShuffle,
  AndroidShuffleOn,
  AndroidVolumeUp,
  AndroidVolumeOff,
  AndroidQueueMusic,
  AndroidLyrics,
  SettingsPlayerIcon,
  SettingsShortsIcon,
  SettingsCaptionsIcon,
  SettingsSponsorBlockIcon,
  SettingsAppearanceIcon,
  SettingsEffectsIcon,
  SettingsInfoIcon
};

// Thumbs Up / Like icon with filled state
export function LikeIcon({ filled = false, size = 18, className = "", color = "currentColor", ...props }) {
  if (filled) {
    return <ThumbUpFilled size={size} className={className} color={color} {...props} />;
  }
  return <ThumbUpOutline size={size} className={className} color={color} {...props} />;
}

// Thumbs Down / Dislike icon with filled state
export function DislikeIcon({ filled = false, size = 18, className = "", color = "currentColor", ...props }) {
  if (filled) {
    return <ThumbDownFilled size={size} className={className} color={color} {...props} />;
  }
  return <ThumbDownOutline size={size} className={className} color={color} {...props} />;
}

// Share icon (from ic_share.xml)
export function ShareIcon({ size = 18, className = "", color = "currentColor", ...props }) {
  return <AndroidShare size={size} className={className} color={color} {...props} />;
}

// Comment icon (from ic_comment.xml)
export function CommentIcon({ size = 18, className = "", color = "currentColor", ...props }) {
  return <AndroidComment size={size} className={className} color={color} {...props} />;
}

// Download icon (from ic_download.xml)
export function DownloadIcon({ size = 18, className = "", color = "currentColor", ...props }) {
  return <AndroidDownload size={size} className={className} color={color} {...props} />;
}

// More Horizontal Options (from more_horiz.xml)
export function MoreIcon({ size = 18, className = "", color = "currentColor", ...props }) {
  return <AndroidMoreHoriz size={size} className={className} color={color} {...props} />;
}

// More Vertical Options (from ic_more_vert.xml)
export function MoreVertIcon({ size = 18, className = "", color = "currentColor", ...props }) {
  return <AndroidMoreVert size={size} className={className} color={color} {...props} />;
}

// Arrow Outward / External link (from arrow_outward.xml)
export function ArrowOutwardIcon({ size = 18, className = "", color = "currentColor", ...props }) {
  return <AndroidArrowOutward size={size} className={className} color={color} {...props} />;
}

// Shorts Icon (from settings_shorts.xml)
export function ShortsIcon({ size = 18, className = "", color = "currentColor", ...props }) {
  return <SettingsShortsIcon size={size} className={className} color={color} {...props} />;
}


// Clip icon (scissors)
export function ClipIcon({ size = 18, className = "" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <line x1="20" y1="4" x2="8.12" y2="15.88" />
      <line x1="14.47" y1="14.48" x2="20" y2="20" />
      <line x1="8.12" y1="8.12" x2="12" y2="12" />
    </svg>
  );
}

// Save / Bookmark to playlist icon
export function SaveIcon({ size = 18, className = "" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
    </svg>
  );
}
