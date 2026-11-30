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
    if (innertubeModule?.Platform?.shim) {
      innertubeModule.Platform.shim.eval = (data, env) => {
        const code = typeof data === "object" && data.output ? data.output : data;
        const fn = new Function(...Object.keys(env || {}), code);
        return fn(...Object.values(env || {}));
      };
    }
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
            const fn = new Function(...Object.keys(env || {}), code);
            return fn(...Object.values(env || {}));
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
          const fn = new Function(...Object.keys(env || {}), code);
          return fn(...Object.values(env || {}));
        };
      }
      yt = await Innertube.create({
        cookie: cleanCookie || undefined,
      });

      if (cleanCookie) {
        let parsedProfile = null;
        try {
          const info = await yt.account.getInfo();
          const accountItem = info?.contents?.contents?.[0];
          const name = accountItem?.account_name?.text || info?.name || "";
          const email = accountItem?.account_byline?.text || info?.email || "";
          const photo = accountItem?.account_photo?.[0]?.url || info?.photo?.[0]?.url || null;
          if (name) {
            parsedProfile = {
              name,
              email,
              photo,
              isLoggedIn: true,
            };
            logToFile("Parsed profile via getInfo:", name, email);
          }
        } catch (e) {
          logToFile("yt.account.getInfo fallback error:", e.message);
        }

        userProfile = parsedProfile || {
          name: "YouTube User",
          email: "",
          photo: null,
          isLoggedIn: true,
        };
      } else {
        userProfile = { name: null, email: null, photo: null, isLoggedIn: false };
      }

      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("auth:changed", userProfile);
      }

      return userProfile;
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
  if (initPromise) {
    await initPromise;
    return yt;
  }
  await initYouTube(loadSavedCookie());
  return yt;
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
  return new Promise((resolve) => {
    let isCompleted = false;

    if (authWindow && !authWindow.isDestroyed()) {
      authWindow.focus();
      return;
    }

    const authSession = session.fromPartition("persist:google_auth");

    // Genuine Mobile Android User-Agent: Proven to bypass Google's "This browser or app may not be secure" block in Electron
    const mobileUA =
      "Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.6723.137 Mobile Safari/537.36";
    authSession.setUserAgent(mobileUA);

    authWindow = new BrowserWindow({
      width: 480,
      height: 720,
      title: "Sign In - YouTube",
      parent: mainWindow,
      modal: false,
      autoHideMenuBar: true,
      backgroundColor: "#ffffff",
      webPreferences: {
        session: authSession,
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
      },
      icon: path.join(__dirname, "../build/icon.ico"),
    });

    authWindow.setMenuBarVisibility(false);
    authWindow.webContents.setUserAgent(mobileUA);
    authWindow.webContents.on("did-create-window", (child) => {
      child.webContents.setUserAgent(mobileUA);
    });

    // YouTube Login entrypoint
    const loginUrl =
      "https://accounts.google.com/ServiceLogin?service=youtube&passive=true&continue=https%3A%2F%2Fwww.youtube.com%2F";
    authWindow.loadURL(loginUrl, { userAgent: mobileUA });

    let checkInterval = null;
    let authSettleTimer = null;

    const checkCookies = async () => {
      if (!authWindow || authWindow.isDestroyed() || isCompleted) return;
      try {
        const currentUrl = authWindow.webContents.getURL() || "";

        // CRITICAL FIX: Only capture once the user has finished Google auth and redirected to youtube.com!
        // Never close or capture while still on accounts.google.com!
        if (
          !currentUrl.includes("youtube.com") ||
          currentUrl.includes("accounts.google.com")
        ) {
          return;
        }

        const cookies = await authSession.cookies.get({});
        const ytCookies = cookies.filter(
          (c) => c.domain && c.domain.includes("youtube.com"),
        );
        const googleCookies = cookies.filter(
          (c) =>
            c.domain &&
            c.domain.includes("google.com") &&
            !c.domain.includes("youtube.com"),
        );

        // Put google cookies first, then overwrite with youtube cookies to ensure YouTube's SAPISID wins!
        const cookieMap = new Map();
        for (const c of googleCookies) {
          if (c.name && c.value) cookieMap.set(c.name, c.value);
        }
        for (const c of ytCookies) {
          if (c.name && c.value) cookieMap.set(c.name, c.value);
        }

        const hasYtAuth =
          cookieMap.has("SAPISID") &&
          (cookieMap.has("LOGIN_INFO") ||
            cookieMap.has("__Secure-3PAPISID") ||
            cookieMap.has("SSID"));

        if (hasYtAuth && !authSettleTimer) {
          logToFile(
            "Detected valid YouTube auth cookies. Waiting 1.2s for session to fully settle...",
          );
          authSettleTimer = setTimeout(async () => {
            if (!authWindow || authWindow.isDestroyed() || isCompleted) return;
            isCompleted = true;
            if (checkInterval) {
              clearInterval(checkInterval);
              checkInterval = null;
            }

            logToFile(
              "Google login completed! Building clean deduplicated YouTube session cookies.",
            );
            const finalCookies = await authSession.cookies.get({});
            const finalYt = finalCookies.filter(
              (c) => c.domain && c.domain.includes("youtube.com"),
            );
            const finalGoogle = finalCookies.filter(
              (c) =>
                c.domain &&
                c.domain.includes("google.com") &&
                !c.domain.includes("youtube.com"),
            );

            const finalMap = new Map();
            for (const c of finalGoogle) {
              if (c.name && c.value) finalMap.set(c.name, c.value);
            }
            for (const c of finalYt) {
              if (c.name && c.value) finalMap.set(c.name, c.value);
            }

            const cleanCookieString = Array.from(finalMap.entries())
              .map(([k, v]) => `${k}=${v}`)
              .join("; ");

            saveCookie(cleanCookieString);
            const profile = await initYouTube(cleanCookieString);

            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send("auth:changed", profile);
            }

            if (authWindow && !authWindow.isDestroyed()) {
              authWindow.destroy();
            }
            authWindow = null;
            resolve(profile);
          }, 1200);
        }
      } catch (err) {
        logToFile("Error checking login cookies:", err);
      }
    };

    checkInterval = setInterval(checkCookies, 1000);

    authWindow.webContents.on("did-navigate", async () => {
      await checkCookies();
    });

    authWindow.webContents.on("did-frame-navigate", async () => {
      await checkCookies();
    });

    authWindow.webContents.on("did-finish-load", async () => {
      await checkCookies();
    });

    authWindow.on("closed", () => {
      if (checkInterval) {
        clearInterval(checkInterval);
        checkInterval = null;
      }
      if (authSettleTimer) {
        clearTimeout(authSettleTimer);
        authSettleTimer = null;
      }
      authWindow = null;
      if (!isCompleted) {
        resolve(userProfile);
      }
    });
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

function parseAnyVideo(item) {
  if (!item) return null;

  // 1. Classic Video / CompactVideo
  if (item.id && (item.title || item.title?.text)) {
    const rawDur = item.duration?.seconds || parseDurationSec(item.length_text?.toString() || item.duration?.text);
    return {
      id: item.id,
      title: item.title?.text || item.title?.toString() || "",
      channel: item.author?.name || item.author?.text || item.short_byline_text?.toString() || "",
      channelId: item.author?.id || "",
      thumbnail: cleanThumbnail(item.id, item.thumbnails?.[0]?.url || item.thumbnail?.[0]?.url),
      avatar: item.author?.thumbnails?.[0]?.url || null,
      duration: rawDur,
      durationText: item.duration?.text || "",
      views: item.short_view_count?.text || item.short_view_count?.toString() || item.views?.text || "",
      uploaded: item.published?.text || item.published?.toString() || "",
      isShort: Boolean(rawDur && rawDur <= 60),
    };
  }

  // 2. Modern LockupView / LockupViewModel (Home feed, Playlists & Liked videos)
  if ((item.type === "LockupView" || item.type === "LockupViewModel" || (typeof item.type === "string" && item.type.includes("Lockup"))) && item.content_id) {
    const id = item.content_id;
    const title = item.metadata?.title?.text || item.metadata?.title?.toString() || "";
    const rows = item.metadata?.metadata?.metadata_rows || [];
    const parts0 = rows[0]?.metadata_parts || [];
    const parts1 = rows[1]?.metadata_parts || [];
    const channel = parts0[0]?.text?.text || parts0[0]?.text?.toString() || "";
    const channelId = parts0[0]?.text?.endpoint?.payload?.browseId || "";
    const views = parts1[0]?.text?.text ? `${parts1[0].text.text} views` : (parts0[1]?.text?.text || "");
    const uploaded = parts1[1]?.text?.text || parts0[2]?.text?.text || "";
    const thumb = item.content_image?.image?.[0]?.url || cleanThumbnail(id);
    const avatar = item.metadata?.image?.avatar?.image?.[0]?.url || item.metadata?.image?.image?.[0]?.url || null;
    let durText = "";
    for (const ov of item.content_image?.overlays || []) {
      for (const b of ov.badges || []) {
        if (b.text) { durText = b.text; break; }
      }
      if (durText) break;
    }
    const rawDur = parseDurationSec(durText);
    return {
      id,
      title,
      channel,
      channelId,
      thumbnail: cleanThumbnail(id, thumb),
      avatar,
      duration: rawDur,
      durationText: durText,
      views,
      uploaded,
      isShort: Boolean(rawDur && rawDur <= 60),
    };
  }

  // 3. ShortsLockupView
  if (item.type === "ShortsLockupView") {
    const id = item.entity_id
      ? item.entity_id.replace("shorts-shelf-item-", "")
      : item.on_tap_endpoint?.payload?.videoId || "";
    if (id) {
      const title =
        item.overlay_metadata?.primary_text?.text ||
        item.accessibility_text?.split(",")?.[0] ||
        "Short Video";
      const views = item.overlay_metadata?.secondary_text?.text || "";
      const thumb = item.thumbnail_view_model?.image?.[0]?.url || cleanThumbnail(id);
      return {
        id,
        title,
        channel: "",
        thumbnail: cleanThumbnail(id, thumb),
        views,
        isShort: true,
      };
    }
  }

  return null;
}

function extractRelatedVideos(node, list = [], seen = new Set()) {
  if (!node || typeof node !== "object") return list;
  if (Array.isArray(node)) {
    for (const item of node) {
      extractRelatedVideos(item, list, seen);
    }
    return list;
  }

  const vid = node.videoId || node.id || node.content_id;
  const title =
    node.title?.simpleText ||
    node.title?.runs?.[0]?.text ||
    node.title?.text ||
    node.metadata?.title?.text ||
    (typeof node.title === "string" ? node.title : null);

  if (vid && typeof vid === "string" && vid.length === 11 && title && !seen.has(vid)) {
    seen.add(vid);
    const channel =
      node.shortBylineText?.runs?.[0]?.text ||
      node.ownerText?.runs?.[0]?.text ||
      node.author?.name ||
      node.metadata?.metadata?.metadata_rows?.[0]?.metadata_parts?.[0]?.text?.text ||
      "";
    const durSec =
      Number(node.lengthInSeconds) ||
      parseDurationSec(node.lengthText?.simpleText || node.lengthText?.runs?.[0]?.text || node.content_image?.overlays?.[0]?.badges?.[0]?.text);
    const rawViews =
      node.shortViewCountText?.simpleText ||
      node.shortViewCountText?.runs?.[0]?.text ||
      node.viewCountText?.simpleText ||
      "";
    const views = rawViews ? (rawViews.includes("view") ? rawViews : `${rawViews} views`) : "";
    const thumbUrl =
      node.thumbnail?.thumbnails?.[node.thumbnail?.thumbnails?.length - 1]?.url ||
      cleanThumbnail(vid);

    list.push({
      id: vid,
      title: String(title),
      channel: String(channel),
      thumbnail: cleanThumbnail(vid, thumbUrl),
      duration: durSec,
      views,
    });
  }

  for (const key of Object.keys(node)) {
    if (key === "parent" || key === "session") continue;
    extractRelatedVideos(node[key], list, seen);
  }
  return list;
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
    return await openGoogleSignIn();
  });
  ipcMain.handle("auth:logout", async () => {
    clearSavedCookie();
    userProfile = { name: null, email: null, photo: null, isLoggedIn: false };
    await initYouTube("");
    mainWindow?.webContents.send("auth:changed", userProfile);
    return true;
  });
  ipcMain.handle("auth:status", async () => {
    if (initPromise) {
      try {
        await initPromise;
      } catch (e) {}
    }
    return userProfile;
  });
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
      let channelAvatar = null;
      let subscriberCount = "";
      let likesFormatted = "";
      let relativeDate = "";
      const relatedShorts = [];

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

      // Always query /next to extract rich metadata: owner avatar, subscriber count, formatted likes, and shorts shelf
      try {
        const nextRes = await client.actions.execute("/next", { videoId });
        const data = nextRes.data;
        const contents = data.contents?.twoColumnWatchNextResults?.results?.results?.contents || [];
        for (const c of contents) {
          if (c.videoPrimaryInfoRenderer) {
            relativeDate = c.videoPrimaryInfoRenderer.relativeDateText?.simpleText || "";
            try {
              const topButtons = c.videoPrimaryInfoRenderer.videoActions?.menuRenderer?.topLevelButtons || [];
              for (const b of topButtons) {
                const lvm = b.segmentedLikeDislikeButtonViewModel?.likeButtonViewModel?.likeButtonViewModel;
                if (lvm) {
                  likesFormatted = lvm.toggleButtonViewModel?.toggleButtonViewModel?.defaultButtonViewModel?.buttonViewModel?.title || "";
                }
              }
            } catch (e) {}
          }
          if (c.videoSecondaryInfoRenderer) {
            const owner = c.videoSecondaryInfoRenderer.owner?.videoOwnerRenderer;
            if (owner) {
              channelAvatar = owner.thumbnail?.thumbnails?.[0]?.url || null;
              subscriberCount = owner.subscriberCountText?.simpleText || "";
            }
          }
        }

        const secondary = data.contents?.twoColumnWatchNextResults?.secondaryResults?.secondaryResults?.results || [];
        for (const item of secondary) {
          if (item.reelShelfRenderer) {
            for (const reelItem of item.reelShelfRenderer.items || []) {
              const slvm = reelItem.shortsLockupViewModel;
              if (slvm) {
                const sId = slvm.entityId?.replace("shorts-shelf-item-", "");
                const sTitle = slvm.overlayMetadata?.primaryText?.content || "";
                const sViews = slvm.overlayMetadata?.secondaryText?.content || "";
                const sThumb = slvm.thumbnail?.sources?.[0]?.url || cleanThumbnail(sId);
                if (sId && !relatedShorts.some((s) => s.id === sId)) {
                  relatedShorts.push({
                    id: sId,
                    title: sTitle,
                    views: sViews,
                    thumbnail: sThumb,
                    isShort: true,
                  });
                }
              }
            }
          }
        }

        const extracted = extractRelatedVideos(data);
        for (const item of extracted) {
          if (item.id !== videoId && !related.some((r) => r.id === item.id)) {
            related.push(item);
          }
        }
      } catch (e) {
        logToFile("Encountered non-critical error executing /next:", e.message);
      }

      // Secondary fallback: YouTube search related to video title/author if related is still empty
      if (related.length === 0 && (basic.title || basic.author)) {
        try {
          const searchRes = await client.search(basic.title || basic.author, { type: "video" });
          for (const item of searchRes?.videos || searchRes?.results || []) {
            const parsed = parseAnyVideo(item);
            if (parsed && parsed.id !== videoId && !related.some((r) => r.id === parsed.id)) {
              related.push(parsed);
            }
          }
        } catch (e) {}
      }

      return {
        ok: true,
        details: {
          id: videoId,
          title: basic.title || "",
          channel: basic.author || "",
          channelId: basic.channel_id || "",
          channelAvatar,
          subscriberCount,
          description: basic.short_description || primary.description?.toString() || "",
          views: basic.view_count || 0,
          likes: primary.menu?.top_level_buttons?.find((b) => b.like_button_payload)?.like_count || 0,
          likesFormatted,
          relativeDate,
          durationSec: basic.duration || 0,
          thumbnail: cleanThumbnail(videoId, basic.thumbnail?.[0]?.url),
          chapters,
          captions,
          related: related.slice(0, 30),
          relatedShorts: relatedShorts.slice(0, 8),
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

// ── DASH Manifest Generator for Seamless HD Adaptive Playback ──────────────

function generateDashMpd({ durationSec, videoFormats = [], audioFormat = null }) {
  if (!videoFormats || videoFormats.length === 0) return null;

  const escapeXml = (s) =>
    (s || "").replace(/[<>&'"]/g, (c) => {
      switch (c) {
        case "<": return "&lt;";
        case ">": return "&gt;";
        case "&": return "&amp;";
        case "'": return "&apos;";
        case '"': return "&quot;";
        default: return c;
      }
    });

  const videoReps = videoFormats
    .map((f) => {
      const codec = f.codecs || (f.mimeType?.match(/codecs="([^"]+)"/) || [])[1] || "avc1.640028";
      const mime = f.mimeType ? f.mimeType.split(";")[0] : "video/mp4";
      return `      <Representation id="${f.itag || f.quality}" width="${f.width || 1280}" height="${f.height || 720}" bandwidth="${f.bitrate || 2500000}" codecs="${codec}" frameRate="${f.fps || 30}" mimeType="${mime}">
        <BaseURL>${escapeXml(f.url)}</BaseURL>
        <SegmentBase indexRange="${f.indexRange.start}-${f.indexRange.end}">
          <Initialization range="${f.initRange.start}-${f.initRange.end}"/>
        </SegmentBase>
      </Representation>`;
    })
    .join("\n");

  const audioCodec = audioFormat
    ? audioFormat.codecs || (audioFormat.mimeType?.match(/codecs="([^"]+)"/) || [])[1] || "mp4a.40.2"
    : "mp4a.40.2";
  const audioMime = audioFormat?.mimeType ? audioFormat.mimeType.split(";")[0] : "audio/mp4";

  const audioRep = audioFormat
    ? `      <Representation id="${audioFormat.itag || 140}" bandwidth="${audioFormat.bitrate || 128000}" codecs="${audioCodec}" mimeType="${audioMime}">
        <BaseURL>${escapeXml(audioFormat.url)}</BaseURL>
        <SegmentBase indexRange="${audioFormat.indexRange.start}-${audioFormat.indexRange.end}">
          <Initialization range="${audioFormat.initRange.start}-${audioFormat.initRange.end}"/>
        </SegmentBase>
      </Representation>`
    : "";

  const duration = Math.max(1, Math.round(durationSec || 60));

  return `<?xml version="1.0" encoding="UTF-8"?>
<MPD xmlns="urn:mpeg:dash:schema:mpd:2011" profiles="urn:mpeg:dash:profile:isoff-on-demand:2011" type="static" mediaPresentationDuration="PT${duration}S" minBufferTime="PT1.5S">
  <Period>
    <AdaptationSet mimeType="video/mp4" contentType="video" subsegmentAlignment="true" subsegmentStartsWithSAP="1">
${videoReps}
    </AdaptationSet>
    ${audioFormat ? `<AdaptationSet mimeType="audio/mp4" contentType="audio" subsegmentAlignment="true" subsegmentStartsWithSAP="1">
${audioRep}
    </AdaptationSet>` : ""}
  </Period>
</MPD>`;
}

  // Video Streaming: Optimal Multi-Quality Strategy (DASH + HLS + Progressive Fallback)
  ipcMain.handle("video:getStream", async (_event, { videoId }) => {
    try {
      const activeClient = userProfile.isLoggedIn ? await getYT() : await getStreamClient();
      const guestClient = await getStreamClient();
      let hlsUrl = null;
      let muxedStreams = [];
      let videoStreams = [];
      let audioStreams = [];
      let rawAdaptiveVideoFormats = [];
      let rawAdaptiveAudioFormat = null;
      let approxDurationSec = 60;

      // 1. First attempt to obtain unenciphered HLS from VISIONOS / IOS clients (ideal for Live streams)
      for (const cl of [guestClient, activeClient]) {
        if (hlsUrl) break;
        for (const target of ["VISIONOS", "IOS"]) {
          try {
            const res = await cl.actions.execute("/player", {
              videoId,
              client: target,
              racyCheckOk: true,
              contentCheckOk: true,
            });
            if (res.data?.playabilityStatus?.status === "OK" && res.data?.streamingData) {
              const sd = res.data.streamingData;
              if (sd.hlsManifestUrl) {
                hlsUrl = sd.hlsManifestUrl;
                logToFile(`Obtained HLS manifest via ${target} client for ${videoId}`);
                break;
              }
            }
          } catch (e) {}
        }
      }

      // 2. Fetch progressive and full adaptive streams from IOS, ANDROID, and ANDROID_VR
      // Priority: ANDROID provides reliable 206 progressive muxed (360p), IOS & ANDROID_VR provide HD adaptive (1080p, 720p, etc)
      for (const cl of [guestClient, activeClient]) {
        for (const target of ["ANDROID", "IOS", "ANDROID_VR"]) {
          try {
            const res = await cl.actions.execute("/player", {
              videoId,
              client: target,
              racyCheckOk: true,
              contentCheckOk: true,
            });
            if (res.data?.playabilityStatus?.status === "OK" && res.data?.streamingData) {
              const sd = res.data.streamingData;
              if (!hlsUrl && sd.hlsManifestUrl) {
                hlsUrl = sd.hlsManifestUrl;
              }

              if (sd.adaptiveFormats?.[0]?.approxDurationMs) {
                approxDurationSec = Math.round(Number(sd.adaptiveFormats[0].approxDurationMs) / 1000);
              }

              // Muxed progressive formats (has both audio and video)
              for (const f of sd.formats || []) {
                if (f.url && f.mimeType && f.mimeType.includes("video")) {
                  const q = f.qualityLabel || `${f.height}p`;
                  if (!muxedStreams.some((m) => m.quality === q)) {
                    muxedStreams.push({
                      quality: q,
                      height: f.height,
                      fps: f.fps || 30,
                      url: f.url,
                      mimeType: f.mimeType,
                      bitrate: f.bitrate,
                      muxed: true,
                    });
                  }
                }
              }

              // Adaptive formats with valid byte ranges for DASH playback
              for (const f of sd.adaptiveFormats || []) {
                if (f.url) {
                  if (f.mimeType && f.mimeType.includes("video/mp4")) {
                    const q = f.qualityLabel || `${f.height}p`;
                    if (!videoStreams.some((v) => v.quality === q)) {
                      videoStreams.push({
                        itag: f.itag,
                        quality: q,
                        height: f.height,
                        width: f.width,
                        fps: f.fps || 30,
                        url: f.url,
                        mimeType: f.mimeType,
                        bitrate: f.bitrate,
                        initRange: f.initRange,
                        indexRange: f.indexRange,
                        muxed: false,
                      });
                    }
                    if (f.initRange && f.indexRange && !rawAdaptiveVideoFormats.some((v) => v.itag === f.itag)) {
                      rawAdaptiveVideoFormats.push(f);
                    }
                  } else if (f.mimeType && f.mimeType.includes("audio/mp4")) {
                    if (!audioStreams.some((a) => a.url === f.url)) {
                      audioStreams.push({
                        itag: f.itag,
                        bitrate: f.bitrate,
                        url: f.url,
                        mimeType: f.mimeType,
                        initRange: f.initRange,
                        indexRange: f.indexRange,
                      });
                    }
                    if (f.initRange && f.indexRange && !rawAdaptiveAudioFormat) {
                      rawAdaptiveAudioFormat = f;
                    }
                  }
                }
              }
            }
          } catch (e) {}
          if (muxedStreams.length > 0 && videoStreams.length > 0 && audioStreams.length > 0) break;
        }
        if (muxedStreams.length > 0 && videoStreams.length > 0 && audioStreams.length > 0) break;
      }

      // Sort formats by resolution / bitrate descending
      muxedStreams.sort((a, b) => (b.height || 0) - (a.height || 0));
      videoStreams.sort((a, b) => (b.height || 0) - (a.height || 0));
      audioStreams.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
      rawAdaptiveVideoFormats.sort((a, b) => (b.height || 0) - (a.height || 0));

      const bestAudioStream = audioStreams[0]?.url || null;
      // Direct progressive stream is guaranteed playable in plain HTML5 <video>
      const bestDirectStream = muxedStreams[0]?.url || null;

      // Generate DASH MPD XML if adaptive formats with ranges are available
      let dashMpd = null;
      if (rawAdaptiveVideoFormats.length > 0) {
        dashMpd = generateDashMpd({
          durationSec: approxDurationSec,
          videoFormats: rawAdaptiveVideoFormats,
          audioFormat: rawAdaptiveAudioFormat,
        });
      }

      if (!dashMpd && !hlsUrl && !bestDirectStream && videoStreams.length === 0) {
        throw new Error("Unable to resolve playable stream formats.");
      }

      logToFile(`Resolved stream for ${videoId}: DASH=${Boolean(dashMpd)}, HLS=${Boolean(hlsUrl)}, ${videoStreams.length} adaptive video qualities (${videoStreams.map(v => v.quality).join(", ")}), ${muxedStreams.length} muxed progressive`);

      return {
        ok: true,
        dashMpd,
        hlsUrl,
        muxedStreams,
        videoStreams,
        audioStream: bestAudioStream,
        audioUrl: bestAudioStream,
        bestDirectStream: bestDirectStream || videoStreams[0]?.url || null,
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
      let commentsData = null;
      try {
        commentsData = await client.getComments(videoId);
      } catch (err) {
        logToFile("client.getComments error:", err.message);
        const msg = (err.message || "").toLowerCase();
        if (msg.includes("not have any content") || msg.includes("disabled") || msg.includes("turned off")) {
          return { ok: true, comments: [], commentsDisabled: true };
        }
        return { ok: true, comments: [], commentsDisabled: false };
      }

      const rawList = commentsData?.contents || [];
      const comments = [];
      for (const t of rawList) {
        const c = t.comment || t;
        const authorName = c.author?.name || c.author?.text || "Viewer";
        const contentText = c.content?.toString() || c.text?.toString() || "";
        const avatarUrl = c.author?.thumbnails?.[0]?.url || null;
        const commentId = c.comment_id || c.id || String(Math.random());
        if (contentText) {
          comments.push({
            id: commentId,
            author: authorName,
            avatar: avatarUrl,
            text: contentText,
            likes: c.like_count || 0,
            published: c.published?.toString() || "",
            replyCount: c.reply_count || 0,
          });
        }
      }
      return { ok: true, comments, commentsDisabled: false };
    } catch (err) {
      logToFile("Error getting comments:", err.message);
      return { ok: true, comments: [], commentsDisabled: false };
    }
  });

  // Feeds: Home, Trending, Subscriptions
  ipcMain.handle("feed:getHome", async () => {
    try {
      const client = await getYT();
      let videos = [];
      let shorts = [];

      // Direct authenticated YouTube Home feed
      if (userProfile.isLoggedIn) {
        try {
          const home = await client.getHomeFeed();
          for (const item of home.videos || []) {
            const parsed = parseAnyVideo(item);
            if (!parsed || !parsed.id) continue;
            if (parsed.isShort) {
              if (!shorts.some((s) => s.id === parsed.id)) {
                shorts.push(parsed);
              }
            } else {
              if (!videos.some((v) => v.id === parsed.id)) {
                videos.push(parsed);
              }
            }
          }
          logToFile(`Loaded ${videos.length} direct personalized YouTube home videos and ${shorts.length} shorts`);
        } catch (err) {
          logToFile("Error fetching authenticated home feed:", err.message);
        }
      }

      // If guest or home was empty, fetch trending & popular recommendations
      if (videos.length === 0) {
        const queries = ["Trending videos", "Popular music videos", "Top videos this week"];
        for (const q of queries) {
          try {
            const res = await client.search(q, { type: "video" });
            for (const v of res.videos || []) {
              const parsed = parseAnyVideo(v);
              if (parsed && parsed.id) {
                if (parsed.isShort) {
                  if (!shorts.some((s) => s.id === parsed.id)) shorts.push(parsed);
                } else {
                  if (!videos.some((existing) => existing.id === parsed.id)) videos.push(parsed);
                }
              }
            }
            if (videos.length >= 24) break;
          } catch {}
        }
      }

      // If shorts are empty or few, supplement with trending shorts
      if (shorts.length < 6) {
        try {
          const hashtag = await client.getHashtag("shorts");
          for (const item of hashtag.videos || []) {
            if (item.id && !shorts.some((s) => s.id === item.id)) {
              shorts.push({
                id: item.id,
                title: item.title?.toString() || "Short Video",
                channel: item.author?.name || "",
                channelAvatar: item.author?.thumbnails?.[0]?.url || null,
                thumbnail: cleanThumbnail(item.id, item.thumbnails?.[0]?.url),
                views: item.short_view_count?.toString() || item.views?.toString() || "",
                isShort: true,
              });
              if (shorts.length >= 18) break;
            }
          }
        } catch (e) {}
      }

      return { ok: true, videos, shorts };
    } catch (err) {
      logToFile("Error getting home feed:", err.message);
      return { ok: false, videos: [], shorts: [], error: err.message };
    }
  });

  ipcMain.handle("feed:getTrending", async () => {
    try {
      const client = await getYT();
      const res = await client.search("trending", { type: "video" });
      const videos = (res.videos || []).map(parseAnyVideo).filter(Boolean);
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
      const videos = (subs.videos || []).map(parseAnyVideo).filter(Boolean);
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

  // Library & History: Direct YouTube Account Sync + Local Cache Fallback
  ipcMain.handle("library:get", async () => {
    return readLocalLibrary();
  });

  ipcMain.handle("library:getHistory", async () => {
    try {
      const client = await getYT();
      let accountHistory = [];
      if (userProfile.isLoggedIn) {
        try {
          const hist = await client.getHistory();
          for (const v of hist.videos || []) {
            const parsed = parseAnyVideo(v);
            if (parsed && parsed.id && !accountHistory.some((x) => x.id === parsed.id)) {
              accountHistory.push(parsed);
            }
          }
        } catch (e) {
          logToFile("Error fetching YouTube account history:", e.message);
        }
      }
      const local = readLocalLibrary().history || [];
      const combined = [...accountHistory];
      for (const loc of local) {
        if (!combined.some((c) => c.id === loc.id)) {
          combined.push(loc);
        }
      }
      return { ok: true, history: combined };
    } catch (err) {
      return { ok: false, history: readLocalLibrary().history || [] };
    }
  });

  ipcMain.handle("library:getLiked", async () => {
    try {
      const client = await getYT();
      let accountLiked = [];
      if (userProfile.isLoggedIn) {
        try {
          const liked = await client.getPlaylist("LL");
          for (const v of liked.videos || []) {
            const parsed = parseAnyVideo(v);
            if (parsed && parsed.id && !accountLiked.some((x) => x.id === parsed.id)) {
              accountLiked.push(parsed);
            }
          }
        } catch (e) {
          logToFile("Error fetching YouTube liked playlist LL:", e.message);
        }
      }
      const local = readLocalLibrary().likedVideos || [];
      const combined = [...accountLiked];
      for (const loc of local) {
        if (!combined.some((c) => c.id === loc.id)) {
          combined.push(loc);
        }
      }
      return { ok: true, liked: combined };
    } catch (err) {
      return { ok: false, liked: readLocalLibrary().likedVideos || [] };
    }
  });

  ipcMain.handle("library:getWatchLater", async () => {
    try {
      const client = await getYT();
      let watchLater = [];
      if (userProfile.isLoggedIn) {
        try {
          const wl = await client.getPlaylist("WL");
          for (const v of wl.videos || []) {
            const parsed = parseAnyVideo(v);
            if (parsed && parsed.id && !watchLater.some((x) => x.id === parsed.id)) {
              watchLater.push(parsed);
            }
          }
        } catch (e) {
          logToFile("Error fetching Watch Later WL:", e.message);
        }
      }
      return { ok: true, watchLater };
    } catch (err) {
      return { ok: false, watchLater: [] };
    }
  });

  ipcMain.handle("library:getSubscribedChannels", async () => {
    try {
      const client = await getYT();
      let channels = [];
      if (userProfile.isLoggedIn) {
        try {
          const ch = await client.actions.execute("/browse", { browseId: "FEchannels" });
          function findChannels(obj, list = []) {
            if (!obj || typeof obj !== "object") return list;
            if (obj.channelRenderer) list.push(obj.channelRenderer);
            for (const k of Object.keys(obj)) {
              findChannels(obj[k], list);
            }
            return list;
          }
          const renderers = findChannels(ch.data);
          channels = renderers.map((c) => ({
            id: c.channelId,
            title: c.title?.simpleText || c.title?.runs?.[0]?.text || "Channel",
            thumbnail: c.thumbnail?.thumbnails?.[0]?.url || null,
            subscribers: c.videoCountText?.simpleText || c.subscriberCountText?.simpleText || "",
          }));
        } catch (e) {
          logToFile("Error fetching FEchannels:", e.message);
        }
      }
      return { ok: true, channels };
    } catch (err) {
      return { ok: false, channels: [] };
    }
  });

function extractCleanString(val) {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (typeof val.text === "string") return val.text;
  if (typeof val.text?.text === "string") return val.text.text;
  if (Array.isArray(val.runs)) return val.runs.map((r) => r.text || "").join("");
  if (Array.isArray(val.text?.runs)) return val.text.runs.map((r) => r.text || "").join("");
  if (typeof val.toString === "function") {
    const s = val.toString();
    if (s && s !== "[object Object]") return s;
  }
  return "";
}

  // Channel Details (Banner, Avatar, Header, Videos, Shorts, Playlists)
  ipcMain.handle("channel:getDetails", async (_event, { channelId }) => {
    try {
      if (!channelId) return { ok: false, error: "Missing channelId" };
      const client = await getYT();

      let resolvedId = channelId;
      if (typeof resolvedId === "string" && !resolvedId.startsWith("UC")) {
        try {
          const sRes = await client.search(resolvedId, { type: "channel" });
          if (sRes.channels?.[0]?.id) {
            resolvedId = sRes.channels[0].id;
          }
        } catch (e) {}
      }

      const ch = await client.getChannel(resolvedId);
      const title = extractCleanString(ch.header?.content?.title) || extractCleanString(ch.metadata?.title) || "Channel";
      const description = extractCleanString(ch.metadata?.description) || "";
      const banner = ch.header?.content?.banner?.image?.[0]?.url || null;
      const avatar = ch.header?.content?.image?.avatar?.image?.[0]?.url || ch.metadata?.avatar?.[0]?.url || null;

      const rows = ch.header?.content?.metadata?.metadata_rows || [];
      let handle = typeof ch.metadata?.vanity_channel_url === "string" ? ch.metadata.vanity_channel_url.replace("http://www.youtube.com/", "").replace("https://www.youtube.com/", "") : "";
      let subscribers = "";
      let videoCount = "";
      for (const r of rows) {
        for (const p of r.metadata_parts || []) {
          const txt = extractCleanString(p.text);
          if (txt.startsWith("@")) handle = txt;
          else if (txt.toLowerCase().includes("sub")) subscribers = txt;
          else if (txt.toLowerCase().includes("video")) videoCount = txt;
        }
      }

      let videos = [];
      try {
        const vRes = await ch.getVideos();
        videos = (vRes.videos || []).map(parseAnyVideo).filter(Boolean);
      } catch (e) {
        logToFile("Error getting channel videos:", e.message);
      }

      let shorts = [];
      try {
        const sRes = await ch.getShorts();
        shorts = (sRes.videos || []).map(parseAnyVideo).filter(Boolean);
      } catch (e) {}

      let playlists = [];
      try {
        const pRes = await ch.getPlaylists();
        for (const pl of pRes.playlists || []) {
          playlists.push({
            id: pl.id,
            title: extractCleanString(pl.title) || "Playlist",
            thumbnail: pl.thumbnails?.[0]?.url || (pl.thumbnail_renderer?.image?.[0]?.url) || null,
            videoCount: extractCleanString(pl.video_count) || "",
          });
        }
      } catch (e) {}

      return {
        ok: true,
        channel: {
          id: resolvedId,
          title,
          handle,
          description,
          banner,
          avatar,
          subscribers,
          videoCount,
          videos,
          shorts,
          playlists,
        },
      };
    } catch (err) {
      logToFile("Channel getDetails error:", err.message);
      return { ok: false, error: err.message };
    }
  });

  // Playlist Details
  ipcMain.handle("playlist:getDetails", async (_event, { playlistId }) => {
    try {
      if (!playlistId) return { ok: false, error: "Missing playlistId" };
      const client = await getYT();
      const pl = await client.getPlaylist(playlistId);
      const videos = (pl.videos || []).map(parseAnyVideo).filter(Boolean);
      const firstThumb = videos[0]?.thumbnail || null;
      return {
        ok: true,
        playlist: {
          id: playlistId,
          title: pl.info?.title || "Playlist",
          description: pl.info?.description || "",
          author: pl.info?.author?.name || "YouTube",
          authorId: pl.info?.author?.id || "",
          thumbnail: pl.info?.thumbnails?.[0]?.url || firstThumb,
          totalVideos: pl.info?.total_items || videos.length,
          lastUpdated: pl.info?.last_updated || "",
          views: pl.info?.views || "",
          videos,
        },
      };
    } catch (err) {
      logToFile("Playlist getDetails error:", err.message);
      return { ok: false, error: err.message };
    }
  });

  // Album Details
  ipcMain.handle("album:getDetails", async (_event, { albumId }) => {
    try {
      if (!albumId) return { ok: false, error: "Missing albumId" };
      const client = await getYT();
      let albumData = null;
      try {
        albumData = await client.music.getAlbum(albumId);
      } catch (e) {
        albumData = await client.getPlaylist(albumId);
      }
      const title = albumData.header?.title?.text || albumData.info?.title || "Album";
      const artist = albumData.header?.author?.name || albumData.header?.strapline_text_one?.text || albumData.info?.author?.name || "";
      const year = albumData.header?.year?.text || albumData.header?.subtitle?.text || "";
      const thumbnail = albumData.header?.thumbnails?.[0]?.url || albumData.info?.thumbnails?.[0]?.url || null;
      const tracks = (albumData.contents || albumData.videos || []).map((t, idx) => {
        const parsed = parseAnyVideo(t);
        return {
          id: parsed?.id || t.id,
          index: idx + 1,
          title: parsed?.title || t.title?.text || t.title?.toString() || "Track",
          artist: parsed?.channel || artist,
          duration: parsed?.duration || 0,
          durationText: parsed?.durationText || "",
          thumbnail: parsed?.thumbnail || thumbnail,
        };
      }).filter((t) => Boolean(t.id));

      return {
        ok: true,
        album: {
          id: albumId,
          title,
          artist,
          year,
          thumbnail,
          tracks,
        },
      };
    } catch (err) {
      logToFile("Album getDetails error:", err.message);
      return { ok: false, error: err.message };
    }
  });

  // History Submission to YouTube Account
  ipcMain.handle("video:recordWatch", async (_event, videoId) => {
    try {
      const client = await getYT();
      if (userProfile.isLoggedIn) {
        try {
          const info = await client.getInfo(videoId);
          await info.addToWatchHistory();
          logToFile(`Submitted watch history to YouTube account for ${videoId}`);
        } catch (e) {
          logToFile(`addToWatchHistory error: ${e.message}`);
        }
      }
      return { ok: true };
    } catch {
      return { ok: false };
    }
  });

  // Toggle Like on YouTube Account
  ipcMain.handle("video:toggleLike", async (_event, { videoId, like }) => {
    try {
      const client = await getYT();
      if (userProfile.isLoggedIn) {
        try {
          if (like) {
            await client.actions.execute("/like/like", { target: { videoId } });
          } else {
            await client.actions.execute("/like/removelike", { target: { videoId } });
          }
        } catch (e) {
          logToFile("toggleLike YouTube error:", e.message);
        }
      }
      return { ok: true };
    } catch {
      return { ok: false };
    }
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
  // Configure CORS & Header Interception for YouTube & Google Video CDN
  const filter = {
    urls: [
      "*://*.googlevideo.com/*",
      "*://*.youtube.com/*",
      "*://manifest.googlevideo.com/*",
    ],
  };

  session.defaultSession.webRequest.onBeforeSendHeaders(filter, (details, callback) => {
    const requestHeaders = { ...details.requestHeaders };
    delete requestHeaders["Origin"];
    delete requestHeaders["origin"];
    delete requestHeaders["Referer"];
    delete requestHeaders["referer"];
    callback({ requestHeaders });
  });

  session.defaultSession.webRequest.onHeadersReceived(filter, (details, callback) => {
    const responseHeaders = { ...details.responseHeaders };
    responseHeaders["access-control-allow-origin"] = ["*"];
    responseHeaders["access-control-allow-methods"] = ["GET, HEAD, OPTIONS, POST"];
    responseHeaders["access-control-allow-headers"] = ["*"];
    responseHeaders["access-control-expose-headers"] = ["*"];
    callback({ responseHeaders });
  });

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
