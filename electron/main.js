const {
  app,
  BrowserWindow,
  ipcMain,
  session,
  shell,
} = require("electron");
const path = require("path");
const fs = require("fs");
const vm = require("vm");
const sponsorblock = require("./sponsorblock");
const downloader = require("./downloader");
const { AUTO_ORDER, fetchLyricsProvider } = require("./lyricsSources");

// Polyfill global.Text required by youtubei.js parser
if (typeof global.Text === "undefined") {
  global.Text = class Text {};
}

let innertubeModule = null;
async function getInnertube() {
  if (!innertubeModule) {
    innertubeModule = await import("youtubei.js");
  }
  return innertubeModule;
}

const APP_USER_MODEL_ID = "com.darkxvenom.itube.desktop";
app.setName("itube-desktop");
if (process.platform === "win32") {
  app.setAppUserModelId?.(APP_USER_MODEL_ID);
}
app.commandLine.appendSwitch("disable-blink-features", "AutomationControlled");

const CHROME_DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
app.userAgentFallback = CHROME_DESKTOP_UA;

let mainWindow = null;
let authWindow = null;
let yt = null;
let initPromise = null;
let streamClient = null;
let streamInitPromise = null;

let userProfile = {
  name: null,
  email: null,
  photo: null,
  isLoggedIn: false,
};

function logToFile(...args) {
  const msg = `[${new Date().toISOString()}] ${args.map((a) => (typeof a === "object" ? JSON.stringify(a) : a)).join(" ")}\n`;
  console.log(...args);
  try {
    const logPath = path.join(app.getPath("userData"), "itube.log");
    fs.appendFileSync(logPath, msg);
  } catch (e) {}
}

// ── Cookie & Session Management ──────────────────────────────────────────

function getSessionPaths() {
  return [path.join(app.getPath("userData"), "itube_session.json")];
}

function sanitizeAndDeduplicateCookie(rawCookie) {
  if (!rawCookie || typeof rawCookie !== "string") return "";
  const pairs = rawCookie.split(";");
  const map = new Map();
  for (const p of pairs) {
    const trimmed = p.trim();
    if (!trimmed) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const k = trimmed.slice(0, eqIdx).trim();
    const v = trimmed.slice(eqIdx + 1).trim();
    if (k) map.set(k, v);
  }
  return Array.from(map.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");
}

function loadSavedCookie() {
  try {
    for (const sessionFile of getSessionPaths()) {
      if (fs.existsSync(sessionFile)) {
        const data = JSON.parse(fs.readFileSync(sessionFile, "utf-8"));
        if (data.cookie && data.cookie.trim()) {
          const cleaned = sanitizeAndDeduplicateCookie(data.cookie.trim());
          logToFile("Loaded session cookie from:", sessionFile);
          return cleaned;
        }
      }
    }
  } catch (err) {
    logToFile("Failed to load saved session cookie:", err);
  }
  return "";
}

function saveCookie(cookieStr) {
  try {
    const cleaned = sanitizeAndDeduplicateCookie(cookieStr);
    const payload = JSON.stringify({ cookie: cleaned, savedAt: Date.now() });
    for (const sessionFile of getSessionPaths()) {
      try {
        fs.mkdirSync(path.dirname(sessionFile), { recursive: true });
        fs.writeFileSync(sessionFile, payload, "utf-8");
        logToFile("Saved session cookie to:", sessionFile);
      } catch (e) {}
    }
  } catch (err) {
    logToFile("Failed to save session cookie:", err);
  }
}

function clearSavedCookie() {
  try {
    for (const sessionFile of getSessionPaths()) {
      if (fs.existsSync(sessionFile)) {
        fs.unlinkSync(sessionFile);
      }
    }
    logToFile("Cleared active session cookies.");
  } catch (err) {
    logToFile("Failed to delete session cookie:", err);
  }
}

async function syncCookiesToSession(cookieStr) {
  if (!cookieStr || !cookieStr.trim()) return;
  try {
    const authSession = session.fromPartition("persist:google_auth");
    const pairs = cookieStr.split(";");
    for (const pair of pairs) {
      const idx = pair.indexOf("=");
      if (idx === -1) continue;
      const name = pair.slice(0, idx).trim();
      const value = pair.slice(idx + 1).trim();
      if (!name || !value) continue;
      try {
        await authSession.cookies.set({
          url: "https://www.youtube.com",
          domain: ".youtube.com",
          name,
          value,
          path: "/",
          secure: true,
          httpOnly:
            name.toLowerCase().includes("sapisid") ||
            name.toLowerCase().includes("ssid") ||
            name.startsWith("__Secure"),
        });
      } catch (e) {}
    }
  } catch (err) {
    logToFile("Error syncing cookies to partition:", err.message);
  }
}

// ── InnerTube YouTube Client ─────────────────────────────────────────────

async function getStreamClient() {
  if (streamClient) return streamClient;
  if (!streamInitPromise) {
    streamInitPromise = (async () => {
      try {
        const { Innertube, Platform } = await getInnertube();
        if (Platform?.shim) {
          Platform.shim.eval = (data, env) => {
            const code = typeof data === "object" && data.output ? data.output : data;
            return vm.runInNewContext(code, env || {});
          };
        }
        streamClient = await Innertube.create();
        logToFile("Stream client initialized with clean visitorData.");
        return streamClient;
      } catch (err) {
        logToFile("Failed to initialize stream client:", err.message);
        streamInitPromise = null;
        throw err;
      }
    })();
  }
  return streamInitPromise;
}

function initYouTube(cookie = "") {
  initPromise = (async () => {
    try {
      const cleanCookie = sanitizeAndDeduplicateCookie(cookie);
      if (cleanCookie) {
        syncCookiesToSession(cleanCookie).catch(() => {});
      }
      const { Innertube, Platform } = await getInnertube();
      if (Platform?.shim) {
        Platform.shim.eval = (data, env) => {
          const code = typeof data === "object" && data.output ? data.output : data;
          return vm.runInNewContext(code, env || {});
        };
      }
      yt = await Innertube.create({
        cookie: cleanCookie || undefined,
      });

      if (cleanCookie) {
        try {
          const info = await yt.account.getInfo();
          userProfile = {
            name: info.name || "Signed In",
            email: info.email || "",
            photo: info.photo?.[0]?.url || null,
            isLoggedIn: true,
          };
        } catch {
          userProfile.isLoggedIn = true;
        }
      } else {
        userProfile = { name: null, email: null, photo: null, isLoggedIn: false };
      }
      return yt;
    } catch (err) {
      logToFile("Failed to initialize Innertube:", err.message);
      initPromise = null;
      throw err;
    }
  })();
  return initPromise;
}

async function getYT() {
  if (yt) return yt;
  if (initPromise) return initPromise;
  return initYouTube(loadSavedCookie());
}

// ── Library & History Persistent Store ───────────────────────────────────

function getLibraryPath() {
  return path.join(app.getPath("userData"), "itube_library.json");
}

function readLocalLibrary() {
  try {
    const p = getLibraryPath();
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, "utf-8"));
    }
  } catch {}
  return { history: [], likedVideos: [], playlists: [] };
}

function writeLocalLibrary(data) {
  try {
    const p = getLibraryPath();
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf-8");
  } catch {}
}

// ── Main & Auth Windows ──────────────────────────────────────────────────

function createMainWindow() {
  const isDev = process.argv.includes("--dev");
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    frame: false,
    titleBarStyle: "hidden",
    titleBarOverlay: false,
    backgroundColor: "#08080a",
    backgroundMaterial: "acrylic",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: false, // Allows cross-origin video streams and thumbnail loading from googlevideo/ytimg
    },
    icon: path.join(__dirname, "../build/icon.ico"),
  });

  if (isDev) {
    mainWindow.loadURL("http://localhost:5173");
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function openGoogleSignIn() {
  if (authWindow && !authWindow.isDestroyed()) {
    authWindow.focus();
    return;
  }

  const authSession = session.fromPartition("persist:google_auth");
  authSession.setUserAgent(CHROME_DESKTOP_UA);

  // Strip Electron indicators from all HTTP headers
  authSession.webRequest.onBeforeSendHeaders((details, callback) => {
    details.requestHeaders["User-Agent"] = CHROME_DESKTOP_UA;
    details.requestHeaders["Sec-CH-UA"] =
      '"Google Chrome";v="131", "Chromium";v="131", "Not_A Brand";v="24"';
    details.requestHeaders["Sec-CH-UA-Mobile"] = "?0";
    details.requestHeaders["Sec-CH-UA-Platform"] = '"Windows"';
    delete details.requestHeaders["X-Electron"];
    delete details.requestHeaders["x-electron"];
    callback({ cancel: false, requestHeaders: details.requestHeaders });
  });

  authWindow = new BrowserWindow({
    width: 520,
    height: 720,
    title: "Sign in to YouTube",
    autoHideMenuBar: true,
    backgroundColor: "#ffffff",
    webPreferences: {
      session: authSession,
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      userAgent: CHROME_DESKTOP_UA,
    },
    icon: path.join(__dirname, "../build/icon.ico"),
  });

  authWindow.setMenu(null);

  authWindow.loadURL("https://www.youtube.com/signin", {
    userAgent: CHROME_DESKTOP_UA,
  });

  const checkCookies = async () => {
    try {
      const cookies = await authSession.cookies.get({ domain: ".youtube.com" });
      const cookieStr = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
      if (cookieStr.includes("SAPISID") || cookieStr.includes("LOGIN_INFO")) {
        logToFile("Authentication detected valid YouTube cookies!");
        saveCookie(cookieStr);
        await initYouTube(cookieStr);
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("auth:changed", userProfile);
        }
        if (authWindow && !authWindow.isDestroyed()) {
          authWindow.close();
        }
      }
    } catch (e) {
      logToFile("Error checking auth cookies:", e.message);
    }
  };

  authWindow.webContents.on("did-navigate", (_event, url) => {
    if (url.includes("youtube.com")) {
      setTimeout(checkCookies, 1200);
    }
  });

  authWindow.webContents.on("did-finish-load", () => {
    checkCookies();
  });

  authWindow.on("closed", () => {
    authWindow = null;
  });
}

// ── Stream URL Deciphering & Format Parsing ──────────────────────────────

function parseDurationSec(durationStr) {
  if (typeof durationStr === "number") return durationStr;
  if (!durationStr) return 0;
  const parts = String(durationStr).split(":").map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(durationStr) || 0;
}

function cleanThumbnail(id, customUrl) {
  if (customUrl && typeof customUrl === "string" && customUrl.startsWith("http")) {
    return customUrl;
  }
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
}

// ── IPC Handlers ─────────────────────────────────────────────────────────

function registerIpcHandlers() {
  // Window Controls
  ipcMain.on("window:minimize", () => mainWindow?.minimize());
  ipcMain.on("window:maximize", () => {
    if (mainWindow?.isMaximized()) mainWindow.unmaximize();
    else mainWindow?.maximize();
  });
  ipcMain.on("window:close", () => mainWindow?.close());
  ipcMain.on("window:fullscreen", () => mainWindow?.setFullScreen(!mainWindow.isFullScreen()));
  ipcMain.handle("window:setAlwaysOnTop", (_event, flag) => {
    mainWindow?.setAlwaysOnTop(Boolean(flag));
    return true;
  });

  // Auth Controls
  ipcMain.handle("auth:login", async () => {
    openGoogleSignIn();
    return true;
  });
  ipcMain.handle("auth:logout", async () => {
    clearSavedCookie();
    userProfile = { name: null, email: null, photo: null, isLoggedIn: false };
    await initYouTube("");
    mainWindow?.webContents.send("auth:changed", userProfile);
    return true;
  });
  ipcMain.handle("auth:status", async () => userProfile);
  ipcMain.handle("auth:importCookie", async (_event, cookieStr) => {
    try {
      if (!cookieStr || !cookieStr.trim()) {
        return { ok: false, error: "Empty cookie string provided" };
      }
      const clean = sanitizeAndDeduplicateCookie(cookieStr);
      saveCookie(clean);
      await syncCookiesToSession(clean);
      await initYouTube(clean);
      mainWindow?.webContents.send("auth:changed", userProfile);
      return { ok: true, userProfile };
    } catch (err) {
      logToFile("Error importing cookie:", err.message);
      return { ok: false, error: err.message };
    }
  });

  // Video Details
  ipcMain.handle("video:getDetails", async (_event, videoId) => {
    try {
      const client = await getYT();
      let info = null;
      try {
        info = await client.getInfo(videoId);
      } catch (err) {
        logToFile("client.getInfo failed, trying basic info:", err.message);
        info = await client.getBasicInfo(videoId);
      }

      const basic = info.basic_info || {};
      const primary = info.primary_info || {};

      let chapters = [];
      try {
        const markers = info.player_overlays?.decorated_player_bar_renderer?.player_bar?.markers_map;
        if (markers && Array.isArray(markers)) {
          for (const m of markers) {
            if (m.value?.chapters) {
              chapters = m.value.chapters.map((c) => ({
                title: c.chapter_renderer?.title?.toString() || "",
                startSec: (c.chapter_renderer?.time_range_start_millis || 0) / 1000,
                thumbnail: c.chapter_renderer?.thumbnail?.thumbnails?.[0]?.url || null,
              }));
            }
          }
        }
      } catch {}

      const captions = (basic.captions?.caption_tracks || []).map((c) => ({
        name: c.name?.toString() || "Default",
        languageCode: c.language_code || "",
        baseUrl: c.base_url || "",
        isAutoGenerated: Boolean(c.kind === "asr"),
      }));

      const related = [];
      try {
        const watchNext = info.watch_next_feed;
        if (watchNext && Array.isArray(watchNext)) {
          for (const item of watchNext) {
            if (item.id || item.video_id) {
              const rId = item.id || item.video_id;
              related.push({
                id: rId,
                title: item.title?.toString() || "",
                channel: item.author?.name || item.short_byline_text?.toString() || "",
                thumbnail: cleanThumbnail(rId, item.thumbnails?.[0]?.url),
                duration: item.duration?.seconds || parseDurationSec(item.length_text?.toString()),
                views: item.short_view_count?.toString() || item.view_count?.toString() || "",
              });
            }
          }
        }
      } catch {}

      return {
        ok: true,
        details: {
          id: videoId,
          title: basic.title || "",
          channel: basic.author || "",
          channelId: basic.channel_id || "",
          description: basic.short_description || primary.description?.toString() || "",
          views: basic.view_count || 0,
          likes: primary.menu?.top_level_buttons?.find((b) => b.like_button_payload)?.like_count || 0,
          durationSec: basic.duration || 0,
          thumbnail: cleanThumbnail(videoId, basic.thumbnail?.[0]?.url),
          chapters,
          captions,
          related: related.slice(0, 24),
        },
      };
    } catch (err) {
      logToFile("Error getting video details:", err.message);
      return {
        ok: true,
        details: {
          id: videoId,
          title: "Video Playback",
          channel: "YouTube",
          channelId: "",
          description: "",
          views: 0,
          likes: 0,
          durationSec: 0,
          thumbnail: cleanThumbnail(videoId),
          chapters: [],
          captions: [],
          related: [],
        },
      };
    }
  });

  // Video Streaming: Optimal Dual Strategy (VISIONOS/IOS for HLS + ANDROID for guaranteed direct muxed MP4)
  ipcMain.handle("video:getStream", async (_event, { videoId }) => {
    try {
      const sc = await getStreamClient();
      let hlsUrl = null;
      let muxedStreams = [];
      let videoStreams = [];
      let audioStreams = [];
      let bestDirectStream = null;

      // 1. First attempt to obtain unenciphered HLS from VISIONOS (or IOS fallback)
      for (const client of ["VISIONOS", "IOS"]) {
        try {
          const res = await sc.actions.execute("/player", { videoId, client });
          if (res.data?.playabilityStatus?.status === "OK" && res.data?.streamingData) {
            const sd = res.data.streamingData;
            if (sd.hlsManifestUrl) {
              hlsUrl = sd.hlsManifestUrl;
              logToFile(`Obtained HLS manifest via ${client} client for ${videoId}`);
              break;
            }
          }
        } catch (err) {
          logToFile(`Client ${client} HLS fetch error:`, err.message);
        }
      }

      // 2. Fetch guaranteed HTTP 200 muxed progressive MP4 streams from ANDROID client
      try {
        const aRes = await sc.actions.execute("/player", { videoId, client: "ANDROID" });
        if (aRes.data?.playabilityStatus?.status === "OK" && aRes.data?.streamingData) {
          const sd = aRes.data.streamingData;
          const formats = sd.formats || [];
          for (const f of formats) {
            if (f.url && f.mimeType && f.mimeType.includes("video")) {
              muxedStreams.push({
                quality: f.qualityLabel || `${f.height}p`,
                height: f.height,
                fps: f.fps || 30,
                url: f.url,
                mimeType: f.mimeType,
                bitrate: f.bitrate,
                muxed: true,
              });
            }
          }
          if (muxedStreams.length > 0) {
            bestDirectStream = muxedStreams[0].url;
            logToFile(`Obtained ${muxedStreams.length} direct muxed streams via ANDROID client for ${videoId}`);
          }
        }
      } catch (err) {
        logToFile("ANDROID client stream fetch error:", err.message);
      }

      // 3. Fallback to general getInfo if neither succeeded
      if (!hlsUrl && !bestDirectStream) {
        try {
          const info = await sc.getInfo(videoId);
          const sd = info.streaming_data;
          if (sd) {
            hlsUrl = sd.hls_manifest_url || null;
            const formats = sd.formats || [];
            for (const f of formats) {
              if (f.url && f.mime_type && f.mime_type.includes("video")) {
                muxedStreams.push({
                  quality: f.quality_label || `${f.height}p`,
                  height: f.height,
                  fps: f.fps || 30,
                  url: f.url,
                  mimeType: f.mime_type,
                  bitrate: f.bitrate,
                  muxed: true,
                });
              }
            }
            if (muxedStreams.length > 0) {
              bestDirectStream = muxedStreams[0].url;
            }
          }
        } catch (err) {
          logToFile("getInfo fallback error:", err.message);
        }
      }

      if (!hlsUrl && !bestDirectStream && muxedStreams.length === 0) {
        throw new Error("Unable to resolve playable stream formats.");
      }

      return {
        ok: true,
        hlsUrl,
        muxedStreams,
        videoStreams,
        audioStream: audioStreams[0]?.url || null,
        bestDirectStream: bestDirectStream || muxedStreams[0]?.url || null,
      };
    } catch (err) {
      logToFile("Error getting video stream:", err.message);
      return { ok: false, error: err.message };
    }
  });

  // Video Comments
  ipcMain.handle("video:getComments", async (_event, videoId) => {
    try {
      const client = await getYT();
      const commentsData = await client.getComments(videoId);
      const comments = (commentsData.contents || []).map((c) => ({
        id: c.comment_id,
        author: c.author?.name || "Viewer",
        avatar: c.author?.thumbnails?.[0]?.url || null,
        text: c.content?.toString() || "",
        likes: c.like_count || 0,
        published: c.published?.toString() || "",
        replyCount: c.reply_count || 0,
      }));
      return { ok: true, comments };
    } catch (err) {
      return { ok: false, comments: [], error: err.message };
    }
  });

  // Feeds: Home, Trending, Subscriptions
  ipcMain.handle("feed:getHome", async () => {
    try {
      const client = await getYT();
      let videos = [];

      // Try getHomeFeed if user is logged in
      if (userProfile.isLoggedIn) {
        try {
          const home = await client.getHomeFeed();
          for (const item of home.videos || []) {
            if (item.id && item.title) {
              videos.push({
                id: item.id,
                title: item.title?.toString() || "",
                channel: item.author?.name || "",
                thumbnail: cleanThumbnail(item.id, item.thumbnails?.[0]?.url),
                avatar: item.author?.thumbnails?.[0]?.url || null,
                duration: item.duration?.seconds || parseDurationSec(item.length_text?.toString()),
                durationText: item.duration?.text || "",
                views: item.short_view_count?.toString() || "",
                uploaded: item.published?.toString() || "",
                isShort: Boolean(item.duration?.seconds && item.duration.seconds <= 60),
              });
            }
          }
        } catch {}
      }

      // If guest or home was empty, fetch trending & popular recommendations
      if (videos.length === 0) {
        const queries = ["Trending videos", "Popular music videos", "Top videos this week"];
        for (const q of queries) {
          try {
            const res = await client.search(q, { type: "video" });
            for (const v of res.videos || []) {
              if (v.id && !videos.some((existing) => existing.id === v.id)) {
                videos.push({
                  id: v.id,
                  title: v.title?.toString() || "",
                  channel: v.author?.name || "",
                  channelId: v.author?.id || "",
                  thumbnail: cleanThumbnail(v.id, v.thumbnails?.[0]?.url),
                  avatar: v.author?.thumbnails?.[0]?.url || null,
                  duration: v.duration?.seconds || parseDurationSec(v.length_text?.toString()),
                  durationText: v.duration?.text || "",
                  views: v.short_view_count?.toString() || "",
                  uploaded: v.published?.toString() || "",
                  isShort: Boolean(v.duration?.seconds && v.duration.seconds <= 60),
                });
              }
            }
            if (videos.length >= 24) break;
          } catch {}
        }
      }

      return { ok: true, videos };
    } catch (err) {
      logToFile("Error getting home feed:", err.message);
      return { ok: false, videos: [], error: err.message };
    }
  });

  ipcMain.handle("feed:getTrending", async () => {
    try {
      const client = await getYT();
      const res = await client.search("trending", { type: "video" });
      const videos = (res.videos || []).map((item) => ({
        id: item.id,
        title: item.title?.toString() || "",
        channel: item.author?.name || "",
        thumbnail: cleanThumbnail(item.id, item.thumbnails?.[0]?.url),
        duration: item.duration?.seconds || parseDurationSec(item.length_text?.toString()),
        views: item.short_view_count?.toString() || "",
        uploaded: item.published?.toString() || "",
      }));
      return { ok: true, videos };
    } catch (err) {
      return { ok: false, videos: [], error: err.message };
    }
  });

  ipcMain.handle("feed:getSubscriptions", async () => {
    try {
      const client = await getYT();
      if (!userProfile.isLoggedIn) {
        return { ok: false, requiresAuth: true, videos: [] };
      }
      const subs = await client.getSubscriptionsFeed();
      const videos = (subs.videos || []).map((item) => ({
        id: item.id,
        title: item.title?.toString() || "",
        channel: item.author?.name || "",
        thumbnail: cleanThumbnail(item.id, item.thumbnails?.[0]?.url),
        duration: item.duration?.seconds || 0,
        uploaded: item.published?.toString() || "",
      }));
      return { ok: true, videos };
    } catch (err) {
      return { ok: false, videos: [], error: err.message };
    }
  });

  // iShorts Feed (Uses hashtag #shorts for authentic vertical shorts)
  ipcMain.handle("shorts:getFeed", async () => {
    try {
      const client = await getYT();
      let shorts = [];

      try {
        const hashtag = await client.getHashtag("shorts");
        for (const item of hashtag.videos || []) {
          if (item.id) {
            shorts.push({
              id: item.id,
              title: item.title?.toString() || "",
              channel: item.author?.name || "",
              channelAvatar: item.author?.thumbnails?.[0]?.url || null,
              thumbnail: cleanThumbnail(item.id, item.thumbnails?.[0]?.url),
              views: item.short_view_count?.toString() || item.views?.toString() || "",
            });
          }
        }
      } catch (err) {
        logToFile("getHashtag shorts error:", err.message);
      }

      if (shorts.length === 0) {
        const searchRes = await client.search("#shorts", { type: "video" });
        for (const item of searchRes.videos || []) {
          if (item.id) {
            shorts.push({
              id: item.id,
              title: item.title?.toString() || "",
              channel: item.author?.name || "",
              channelAvatar: item.author?.thumbnails?.[0]?.url || null,
              thumbnail: cleanThumbnail(item.id, item.thumbnails?.[0]?.url),
              views: item.short_view_count?.toString() || "",
            });
          }
        }
      }

      return { ok: true, shorts };
    } catch (err) {
      return { ok: false, shorts: [], error: err.message };
    }
  });

  // Search & Suggestions
  ipcMain.handle("search:getSuggestions", async (_event, query) => {
    if (!query || !query.trim()) return [];
    try {
      const client = await getYT();
      return await client.getSearchSuggestions(query);
    } catch {
      return [];
    }
  });

  ipcMain.handle("search:query", async (_event, { query, filter = "all" }) => {
    try {
      const client = await getYT();
      let searchFilter = undefined;
      if (filter === "video") searchFilter = { type: "video" };
      else if (filter === "channel") searchFilter = { type: "channel" };
      else if (filter === "playlist") searchFilter = { type: "playlist" };

      const result = await client.search(query, searchFilter);
      const items = [];

      for (const v of result.videos || []) {
        if (v.id) {
          items.push({
            type: "video",
            id: v.id,
            title: v.title?.toString() || "",
            channel: v.author?.name || "",
            thumbnail: cleanThumbnail(v.id, v.thumbnails?.[0]?.url),
            duration: v.duration?.seconds || 0,
            views: v.short_view_count?.toString() || "",
            uploaded: v.published?.toString() || "",
          });
        }
      }

      if (items.length === 0 && result.results && Array.isArray(result.results)) {
        for (const item of result.results) {
          const id = item.id || item.video_id;
          if (id && !items.some((i) => i.id === id)) {
            items.push({
              type: "video",
              id,
              title: item.title?.toString() || "",
              channel: item.author?.name || item.short_byline_text?.toString() || "",
              thumbnail: cleanThumbnail(id, item.thumbnails?.[0]?.url),
              duration: item.duration?.seconds || parseDurationSec(item.length_text?.toString()) || 0,
              views: item.short_view_count?.toString() || "",
              uploaded: item.published?.toString() || "",
            });
          }
        }
      }

      for (const c of result.channels || []) {
        items.push({
          type: "channel",
          id: c.id,
          title: c.author?.name || "",
          thumbnail: c.thumbnails?.[0]?.url || null,
          subscribers: c.subscribers?.toString() || "",
        });
      }

      return { ok: true, results: items };
    } catch (err) {
      logToFile("Search error:", err.message);
      return { ok: false, results: [], error: err.message };
    }
  });

  // SponsorBlock
  ipcMain.handle("sponsorblock:getSegments", async (_event, videoId) => {
    return await sponsorblock.getSegments(videoId);
  });

  // Downloader
  ipcMain.handle("download:start", async (_event, { id, url, title, ext }) => {
    return downloader.startDownload({
      id,
      url,
      title,
      ext,
      onProgress: (progress) => {
        mainWindow?.webContents.send("download:progress", progress);
      },
    });
  });

  ipcMain.handle("download:cancel", async (_event, id) => {
    return downloader.cancelDownload(id);
  });

  // Library & History Local Store
  ipcMain.handle("library:get", async () => {
    return readLocalLibrary();
  });

  ipcMain.handle("library:addToHistory", async (_event, item) => {
    const lib = readLocalLibrary();
    lib.history = [item, ...lib.history.filter((h) => h.id !== item.id)].slice(0, 200);
    writeLocalLibrary(lib);
    return true;
  });

  ipcMain.handle("library:clearHistory", async () => {
    const lib = readLocalLibrary();
    lib.history = [];
    writeLocalLibrary(lib);
    return true;
  });

  ipcMain.handle("library:toggleLike", async (_event, item) => {
    const lib = readLocalLibrary();
    const exists = lib.likedVideos.some((v) => v.id === item.id);
    if (exists) {
      lib.likedVideos = lib.likedVideos.filter((v) => v.id !== item.id);
    } else {
      lib.likedVideos.unshift(item);
    }
    writeLocalLibrary(lib);
    return !exists;
  });

  // iMusic & Lyrics Compatibility Handlers
  ipcMain.handle("yt:getSongStream", async (_event, request) => {
    const videoId = typeof request === "string" ? request : request?.videoId;
    try {
      const sc = await getStreamClient();
      const clients = ["IOS", "VISIONOS", "ANDROID_VR"];
      for (const client of clients) {
        try {
          const res = await sc.actions.execute("/player", { videoId, client });
          if (res.data?.playabilityStatus?.status === "OK") {
            const formats = res.data?.streamingData?.adaptiveFormats || res.data?.streamingData?.formats || [];
            const audioFormats = formats.filter((f) => f.mimeType && f.mimeType.includes("audio") && f.url);
            if (audioFormats.length > 0) {
              audioFormats.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
              const best = audioFormats[0];
              if (best.url) {
                return {
                  streamUrl: best.url,
                  format: {
                    container: best.mimeType.split(";")[0],
                    codec: best.mimeType,
                    bitrate: best.bitrate,
                  },
                };
              }
            }
          }
        } catch {}
      }
      return { streamUrl: null, error: "Audio stream not found" };
    } catch (err) {
      return { streamUrl: null, error: err.message };
    }
  });

  ipcMain.handle("yt:getLyrics", async (_event, videoId, metadata) => {
    try {
      for (const provider of AUTO_ORDER) {
        try {
          const res = await fetchLyricsProvider(provider, videoId, metadata);
          if (res && res.lyrics) return res;
        } catch {}
      }
      return null;
    } catch {
      return null;
    }
  });
}

// ── App Lifecycle ────────────────────────────────────────────────────────

app.whenReady().then(async () => {
  registerIpcHandlers();
  const savedCookie = loadSavedCookie();
  initYouTube(savedCookie);
  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
