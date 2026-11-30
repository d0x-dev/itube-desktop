# iTube Desktop — Agent & Architecture Guide

## 1. Project Overview & Mission

**iTube Desktop** is a modern, unified, open-source desktop client for **YouTube Videos, Shorts, and Music**, built with **Electron, React 19, Tailwind CSS, and Vite**.

It bridges two flagship projects:
1. **[iTube (Android)](https://github.com/d0x-dev/iTube)**: A unified Android client featuring adaptive video playback (up to 4K), vertical iShorts, live synchronized lyrics, iOS-inspired iMusic, SponsorBlock, comments, chapters, and high-speed multi-threaded downloads.
2. **[iTune Desktop](https://github.com/d0x-dev/iTune-Desktop)**: A standalone desktop client built with Electron + React featuring an Apple Music-inspired dark glass aesthetic, native Google sign-in, and local cookie persistence via `youtubei.js`.

**The Core Goal of iTube Desktop:**
Transform the audio-only desktop foundation of `iTune Desktop` into a full-fledged **video and multimedia experience** matching `iTube` Android — enabling high-definition video streaming (up to 4K 60fps), interactive video playback with chapters and comments, swipable vertical iShorts, seamless audio/video companion mode, and robust desktop library management.

---

## 2. Naming & Confidentiality Rules

> [!IMPORTANT]
> **Strict Confidentiality Rule (Inherited from iTube ecosystem):**
> - **NEVER** mention or reference the names of external 3rd-party YouTube/music player applications or third-party repositories in code, comments, documentation, commit messages, or pull requests.
> - Keep all naming, architecture terms, and documentation strictly native to **iTube** and **iTube Desktop**.

---

## 3. Key Feature Specifications

### 3.1. Full-Featured Video Player
- **Adaptive Resolutions**: Support for 360p, 480p, 720p, 1080p, 1440p (2K), and 2160p (4K) up to 60fps with HDR.
- **Player Modes**:
  - Standard view with related videos sidebar and collapsible details.
  - **Theatre / Cinema Mode**: Expanded wide canvas centered on screen.
  - **Fullscreen Mode**: Clean edge-to-edge playback with auto-hiding glass controls.
  - **Picture-in-Picture (PiP)**: Native Electron / HTML5 PiP window floating above other desktop applications.
  - **Mini-Player**: Docked floating player in the lower-right corner while browsing feeds or playlists.
- **Ambient Canvas Glow**: Real-time ambient backdrop lighting dynamically extracted from video frames (blurred canvas reflection).
- **Interactive Controls**:
  - Playback speed selection (0.25× to 2.5× with custom pitch preservation).
  - Chapters markers on seekbar with chapter title popups.
  - Frame-by-frame seeking (keyboard `,` and `.`) and standard shortcuts (Space, `J`, `K`, `L`, `M`, `F`).
  - Closed Captions / Subtitles with language selector and styling options.
- **SponsorBlock Integration**: Automatic skipping of sponsor segments, intros, outros, subscription reminders, and non-music sections with toggleable categories and skip notifications.
- **Live Comments & Live Chat**: Threaded comments viewer with sorting (Top / Newest) and timestamp jump links.

### 3.2. iShorts (Vertical Video Experience)
- Desktop-tailored vertical 9:16 video carousel.
- Smooth mouse-wheel and keyboard (Up/Down arrow) navigation between Shorts.
- Instant preloading and zero-latency transition to next Short.
- Overlay controls: Creator profile, sound/music attribution link, like/dislike buttons, and comments drawer.

### 3.3. iMusic & Seamless Companion Mode
- Retain the Apple Music-inspired glass music experience from `iTune Desktop`.
- Real-time synchronized lyrics (LRC and word-by-word) from multiple providers (YouTube Music, LRCLib, etc.).
- **Audio / Video Companion Toggle**: One-click instant switch between the official video stream and audio-only playback with zero playback interruption or queue loss.
- Audio visualizer, 10-band equalizer, and spatial audio presets.

### 3.4. Feed, Browse & Discovery
- **Home Feed**: Personalized video recommendations, continue watching, topic chips, and trending categories.
- **Subscriptions Feed**: Chronological video uploads from subscribed channels (when logged in).
- **Search Experience**: Instant predictive search suggestions, filtering by type (Video, Shorts, Channels, Playlists, Music), upload date, duration, and resolution.
- **Channel Hub**: Channel banner, avatars, video tabs (Videos, Shorts, Live, Playlists), and subscribe actions.

### 3.5. Account & Library
- **Native Google Sign-In**: Embedded Chromium login window capturing authentication cookies without external browser extensions.
- **Personal Library**: Sync user playlists, liked videos, watch history, and watch later.
- **Local History & Liked Items**: Local fallback database for offline or guest usage.

### 3.6. Multi-Threaded Parallel Downloader
- Chunked multi-threaded HTTP range downloader for high-speed offline downloads (bypassing CDN bandwidth throttles).
- Download video with audio merged (MP4/MKV) at user-selected resolution, or extract audio directly (M4A/MP3/Opus).
- Download progress manager with cancel, pause, and retry capabilities.

---

## 4. Architecture & Technology Stack

```mermaid
flowchart TD
    subgraph Electron_Main_Process [Electron Main Process (Node.js)]
        MainWin[Main Window & IPC Router]
        AuthWin[Embedded Auth Window & Session Store]
        YTClient[InnerTube Client: youtubei.js]
        StreamResolver[Adaptive Stream Decipherer & Proxy]
        Downloader[Parallel Chunk Downloader]
        SponsorBlock[SponsorBlock API Client]
        UpdateManager[GitHub Auto-Updater]
    end

    subgraph IPC_Bridge [Preload Bridge (contextBridge)]
        API[window.api: Typed Async IPC Endpoints]
    end

    subgraph Renderer_Process [Renderer Process (React 19 + Vite)]
        Router[View Router & State Stores]
        VideoEngine[Custom HTML5 Video Engine / HLS.js]
        AudioEngine[Audio Effects & EQ Engine]
        UIViews[Home, Watch, iShorts, iMusic, Library, Settings]
        AmbientCanvas[Ambient Backdrop Glow Engine]
    end

    MainWin <--> API
    API <--> Router
    YTClient --> StreamResolver
    StreamResolver --> VideoEngine
```

| Layer | Technologies |
| :--- | :--- |
| **Runtime** | Electron 33+, Node.js 20+ |
| **Frontend Framework** | React 19, Vite 6 |
| **Styling** | Tailwind CSS 3.4, PostCSS, Custom Apple Glass Blur |
| **Icons & Typography** | Lucide React, San Francisco Pro Display / Inter |
| **Streaming & Media** | HTML5 Video/Audio, HLS.js, Custom MediaSource / Stream Decipherer |
| **YouTube API & Backend** | `youtubei.js` (InnerTube), `@distube/ytdl-core`, `play-dl` |
| **Packaging & Distribution**| `electron-builder` (Windows NSIS & Portable, macOS DMG, Linux AppImage/deb) |

---

## 5. Project Directory Structure

```text
iTube-Desktop/
├── .github/
│   └── workflows/
│       └── desktop-builds.yml     # Multi-platform CI/CD build & release
├── build/
│   ├── afterPack.cjs              # Post-packaging script
│   └── icon.ico                   # Windows application icon
├── electron/
│   ├── main.js                    # Main process entry point & IPC handlers
│   ├── preload.js                 # Secure contextBridge preload script
│   ├── youtube/
│   │   ├── client.js              # InnerTube client initialization & auth
│   │   ├── streamResolver.js      # Video/Audio URL deciphering & manifest generation
│   │   ├── feeds.js               # Home, trending, subscriptions, & channel feeds
│   │   ├── comments.js            # Comment threads and pagination
│   │   └── shorts.js              # Vertical shorts feed and metadata
│   ├── downloader/
│   │   └── parallelDownloader.js  # Multi-threaded range chunk downloader
│   ├── sponsorblock/
│   │   └── sponsorblock.js        # Segment fetching and skip calculations
│   └── updates/
│       └── githubUpdates.js       # Auto-update verification & download
├── public/
│   ├── app-icon.png
│   └── fonts/                     # SF Pro Display font assets
├── src/
│   ├── main.jsx                   # React application root
│   ├── App.jsx                    # Core layout, window frame & navigation
│   ├── index.css                  # Global styling and glass tokens
│   ├── components/
│   │   ├── titlebar/              # Custom frameless window controls & drag region
│   │   ├── navigation/            # Sidebar navigation & bottom mini-dock
│   │   ├── cards/                 # VideoCard, ShortCard, ChannelCard, PlaylistCard
│   │   ├── comments/              # Threaded comments sheet/panel
│   │   ├── downloader/            # Active downloads drawer
│   │   └── sponsorblock/          # Skip notification toasts & badges
│   ├── player/
│   │   ├── VideoPlayer.jsx        # Custom HTML5 / HLS video player
│   │   ├── VideoControls.jsx      # Seekbar, chapter pins, volume, quality picker
│   │   ├── AmbientGlow.jsx        # Dynamic canvas backdrop illumination
│   │   ├── MiniPlayer.jsx         # Floating picture-in-picture mini dock
│   │   ├── QualitySelector.jsx    # Resolution & framerate switcher
│   │   ├── SpeedSelector.jsx      # Playback speed slider/presets
│   │   └── CaptionsOverlay.jsx    # Styled subtitle rendering engine
│   ├── views/
│   │   ├── HomeView.jsx           # YouTube Home feed & recommendations
│   │   ├── WatchView.jsx          # Primary video watch page
│   │   ├── ShortsView.jsx         # iShorts vertical carousel viewer
│   │   ├── MusicView.jsx          # iMusic Apple-styled music interface
│   │   ├── SubscriptionsView.jsx  # Subscribed channel uploads
│   │   ├── LibraryView.jsx        # History, Liked Videos, Saved Playlists
│   │   ├── ChannelView.jsx        # Channel profile, tabs & uploads
│   │   └── SettingsView.jsx       # Quality, SponsorBlock, theme & network settings
│   ├── stores/
│   │   ├── playerStore.js         # Active media, queue, playback state
│   │   ├── authStore.js           # Google account session & user profile
│   │   ├── settingsStore.js       # User preferences (resolution, SponsorBlock, theme)
│   │   └── downloadStore.js       # Active and completed downloads
│   └── utils/
│       ├── formatters.js          # View counts, durations, relative time
│       └── shortcuts.js           # Desktop global and in-player keybindings
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.mjs
```

---

## 6. IPC Protocol Specification (`window.api`)

The renderer communicates with the main process exclusively via typed IPC channels exposed in `preload.js`:

### 6.1. Media & Streaming
- `window.api.video.getDetails(videoId: string)`: Resolves full video metadata, title, channel info, description, chapters, and available formats.
- `window.api.video.getStreams(videoId: string, quality?: string)`: Deciphers and returns playable video/audio URLs or DASH/HLS manifest.
- `window.api.video.getComments(videoId: string, continuation?: string)`: Retrieves paginated comments with replies.
- `window.api.shorts.getFeed(continuation?: string)`: Fetches a batch of vertical Shorts with metadata and video streams.
- `window.api.music.getTrack(trackId: string)`: Audio stream resolution with synchronized lyrics and album art.

### 6.2. Feeds & Discovery
- `window.api.feed.getHome(continuation?: string)`: Retrieves algorithmic home feed video items.
- `window.api.feed.getTrending(category?: string)`: Trending videos (Music, Gaming, Movies, General).
- `window.api.feed.getSubscriptions()`: Recent uploads from subscribed channels (requires sign-in).
- `window.api.feed.search(query: string, filters?: SearchFilters)`: Search results across videos, channels, playlists.

### 6.3. SponsorBlock
- `window.api.sponsorblock.getSegments(videoId: string)`: Fetches segment categories (sponsor, selfpromo, intro, outro, interaction) with start and end timestamps.

### 6.4. Authentication & Account
- `window.api.auth.openLogin()`: Spawns embedded Chromium login window.
- `window.api.auth.logout()`: Clears active session and saved cookies.
- `window.api.auth.getUserProfile()`: Returns current user avatar, channel name, and subscriber status.

### 6.5. Downloader
- `window.api.download.start({ videoId, format, quality, title, author, thumbnail })`: Starts multi-threaded download.
- `window.api.download.pause(id: string)` / `cancel(id: string)`: Controls active download jobs.
- `window.api.download.onProgress(callback)`: Real-time speed (MB/s), chunk progress, and ETA updates.

### 6.6. Window Management
- `window.api.window.minimize()`, `maximize()`, `close()`
- `window.api.window.setPictureInPicture(enabled: boolean)`
- `window.api.window.setAlwaysOnTop(enabled: boolean)`

---

## 7. Video Playback & Streaming Strategy

Unlike audio-only streaming in `iTune Desktop`, video playback requires handling high-resolution video streams:

1. **Adaptive Stream Resolution**:
   - YouTube serves separate video (adaptive up to 4K) and audio (Opus / AAC) streams for resolutions above 720p.
   - For 1080p+ streaming without server-side transcoding, use `HLS.js` / DASH manifests or local streaming demux/mux proxy in Electron main process, piping synced video and audio to the HTML5 video element.
2. **Cipher Deciphering**:
   - Use `youtubei.js` deciphering mechanisms with dynamic signature decipher scripts to maintain stream reliability across YouTube web changes.
3. **Ambient Canvas Engine**:
   - An offscreen 2D canvas samples the `<video>` element at ~15fps, computes blurred edge ambient colors, and renders a glowing fluid backdrop behind the video container.
4. **Playback State Synchronization**:
   - Switching between standard video watch mode, iShorts, and companion iMusic must preserve timestamp, volume, and playback state without UI hitching.

---

## 8. User Interface & Design System

The visual design language inherits and elevates the **iTube & Apple dark glass aesthetic**:

- **Color Palette**: True deep obsidian backgrounds (`#0a0a0c`, `#121216`) with semi-transparent frosted panels (`rgba(255, 255, 255, 0.05)`), border highlights (`rgba(255, 255, 255, 0.1)`), and dynamic brand accents (Apple Red / YouTube Crimson `#ff0033`).
- **Typography**: San Francisco Pro (`SF Pro Display`), smooth antialiasing, crisp metadata hierarchy.
- **Micro-Interactions**: Fluid hover zooms, spring animations for modal popovers, glowing seekbar thumb on hover, animated equalizer indicators.
- **Keyboard-First Controls**: Full keyboard navigation across all views (arrows, tab navigation, player shortcuts).

---

## 9. Development & Build Scripts

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "electron:dev": "concurrently \"vite\" \"wait-on tcp:5173 && electron electron/main.js --dev\"",
    "electron:build": "vite build && electron-builder --publish never",
    "electron:windows": "vite build && electron-builder --win nsis portable --publish never",
    "electron:mac": "vite build && electron-builder --mac dmg zip --x64 --arm64 --publish never",
    "electron:linux": "vite build && electron-builder --linux AppImage deb --publish never"
  }
}
```

---

## 10. Phased Implementation Roadmap

1. **Phase 1: Project Scaffolding & Shared Electron Core**
   - Initialize repository with Vite, React 19, Tailwind CSS, and Electron 33.
   - Port the frameless window, titlebar controls, and embedded Google sign-in module from `iTune-Desktop`.
2. **Phase 2: Video Playback Engine & YouTube Backend**
   - Integrate `youtubei.js` in the Electron main process for video resolution and signature deciphering.
   - Build the custom `VideoPlayer` component with adaptive resolution selection (360p to 4K), seekbar with hover previews, and keyboard controls.
3. **Phase 3: Watch View, Comments & Chapters**
   - Implement the primary watch layout with expandable description, channel info, subscribe button, chapter marks, and threaded comments panel.
   - Integrate SponsorBlock API for automated skip segments.
4. **Phase 4: iShorts Desktop Player**
   - Build vertical 9:16 scrollable carousel with keyboard/mouse wheel navigation, creator overlay, sound link, and auto-loop/auto-advance.
5. **Phase 5: Home & Discovery Feeds**
   - Implement Home recommendations feed, Subscriptions feed, Trending tabs, and instant search with filters.
6. **Phase 6: iMusic & Companion Video Mode**
   - Integrate the Apple Music glass player and synchronized lyrics engine from `iTune-Desktop`.
   - Implement the seamless 1-click toggle between audio-only mode and companion video view.
7. **Phase 7: Multi-Threaded Downloader & Library**
   - Build parallel range-chunk downloader for high-speed offline video and audio saving.
   - Implement library tabs: Liked Videos, Watch History, and Local Downloads.
8. **Phase 8: Polish, Packaging & Multi-Platform CI**
   - Performance tuning, ambient glow canvas optimizations, testing on Windows, macOS, and Linux, and GitHub Actions build automation.
