# iTube Desktop

<p align="center">
  <b>The Unified Desktop Experience for YouTube Videos, Shorts & Music</b><br>
  An open-source, ad-free desktop client uniting YouTube video discovery, vertical iShorts, and an Apple-styled music ecosystem.
</p>

---

## 🌟 Overview

**iTube Desktop** brings the complete multimedia vision of [iTube (Android)](https://github.com/d0x-dev/iTube) to the desktop, engineered on top of the modern Electron + React architecture of [iTune Desktop](https://github.com/d0x-dev/iTune-Desktop).

While traditional desktop alternatives focus strictly on audio or basic web-wrappers, **iTube Desktop** delivers a native desktop application with:
- **High-Definition Video Playback** (up to 4K 60fps) with adaptive streaming, chapter navigation, and live comments.
- **Vertical iShorts** with desktop mouse-wheel and keyboard navigation.
- **iMusic Mode** with real-time synchronized lyrics and seamless audio/video companion switching.
- **Embedded Google Sign-In** for native account and playlist synchronization without browser extensions.
- **SponsorBlock** integration for skipping sponsored segments, intros, and reminders.
- **Multi-Threaded Parallel Downloader** for high-speed offline video and audio saving.

---

## 🚀 Features

- 🎬 **Full-Featured Video Player**: Adaptive resolution (360p up to 4K 60fps / HDR), playback speed controls (0.25× to 2.5×), frame-by-frame seeking, closed captions, and chapters.
- 🌌 **Ambient Lighting Glow**: Real-time ambient canvas glow reflecting video colors around the player frame.
- 📱 **iShorts (Desktop Edition)**: Smooth vertical shorts feed with arrow key/wheel navigation and instant switching.
- 🎵 **iMusic & Companion Mode**: Dedicated dark glass music player with synced lyrics and instant toggle between music and companion video.
- 🛡️ **SponsorBlock Integration**: Automatically skip sponsors, self-promos, and non-music sections.
- 💬 **Live Comments**: Threaded comments viewer with sorting and clickable timestamps.
- 🔐 **Native Sign-In**: Embedded Chromium login window preserving sessions and personal playlists.
- ⚡ **High-Speed Downloader**: Chunked HTTP range engine for fast offline video and audio downloads.

---

## 🛠️ Architecture & Tech Stack

- **Runtime**: Electron 33+ (Node.js & Chromium)
- **Frontend**: React 19 + Tailwind CSS + Lucide Icons (bundled with Vite)
- **Core Engine**: `youtubei.js` (InnerTube client) with dynamic cipher deciphering
- **Styling**: Apple-inspired dark glass UI with backdrop filters and SF Pro typography

---

## 📋 Project Documentation

For agent execution rules, technical specs, IPC protocols, and roadmap, see [agent.md](agent.md).

---

## 📄 License

iTube Desktop is distributed under the [GNU General Public License v3.0](LICENSE).
