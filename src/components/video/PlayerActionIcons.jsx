import React from "react";

// Thumbs Up / Like icon
export function LikeIcon({ filled = false, size = 18, className = "" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? "0" : "1.8"}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {filled ? (
        <path d="M3 21h4V10H3v11zm19-10.5c0-.83-.67-1.5-1.5-1.5h-5.23l.79-3.79.03-.27a1.49 1.49 0 0 0-.44-1.06L14.6 3l-6.12 6.13c-.3.3-.48.71-.48 1.15V19c0 1.1.9 2 2 2h7.8c.8 0 1.5-.5 1.8-1.2l2.6-6.1c.1-.2.2-.5.2-.7v-1.5z" />
      ) : (
        <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
      )}
    </svg>
  );
}

// Thumbs Down / Dislike icon
export function DislikeIcon({ filled = false, size = 18, className = "" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled ? "0" : "1.8"}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {filled ? (
        <path d="M17 3H9.2c-.8 0-1.5.5-1.8 1.2L4.8 10.3c-.1.2-.2.5-.2.7v1.5c0 .83.67 1.5 1.5 1.5h5.23l-.79 3.79-.03.27c0 .41.18.82.44 1.06L12 21l6.12-6.13c.3-.3.48-.71.48-1.15V5c0-1.1-.9-2-2-2zm4 11h-3V3h3v11z" />
      ) : (
        <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-3" />
      )}
    </svg>
  );
}

// Raised Share Arrow from Android ic_menu_share.xml
export function ShareIcon({ size = 18, className = "" }) {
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
      <path d="M12 12.5V2M8.2 5.8L12 2l3.8 3.8" />
      <path d="M8.5 8.5H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-2.5" />
    </svg>
  );
}

// Download icon from Android ic_menu_download.xml
export function DownloadIcon({ size = 18, className = "" }) {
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
      <path d="M4.5 15.5V18a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5" />
      <path d="M12 4v11" />
      <path d="M7.5 10.8L12 15.3l4.5-4.5" />
    </svg>
  );
}

// More Horizontal Options from Android more_horiz.xml
export function MoreIcon({ size = 18, className = "" }) {
  return (
    <svg
      viewBox="0 0 960 960"
      width={size}
      height={size}
      fill="currentColor"
      className={className}
    >
      <path d="M240 560q-33 0-56.5-23.5T160 480q0-33 23.5-56.5T240 400q33 0 56.5 23.5T320 480q0 33-23.5 56.5T240 560Zm240 0q-33 0-56.5-23.5T400 480q0-33 23.5-56.5T480 400q33 0 56.5 23.5T560 480q0 33-23.5 56.5T480 560Zm240 0q-33 0-56.5-23.5T640 480q0-33 23.5-56.5T720 400q33 0 56.5 23.5T800 480q0 33-23.5 56.5T720 560Z" />
    </svg>
  );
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
