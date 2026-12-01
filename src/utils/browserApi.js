import { fetchDeveloperNews, newsWebUrl } from "../../shared/developerNews.mjs";
import { fetchFestivalConfig } from "../../shared/festival.mjs";
import packageInfo from "../../package.json";

export function initializeBrowserApi() {
  if (window.api) return;
  const desktopRequired = async () => {
    throw new Error("Open iTube Desktop to connect your account and watch.");
  };

  window.api = {
    window: {
      minimize: () => {},
      maximize: () => {},
      close: () => {},
      fullscreen: () => {},
      setAlwaysOnTop: async () => false,
    },
    auth: {
      getStatus: async () => ({ isLoggedIn: false, name: null, email: null, photo: null }),
      login: desktopRequired,
      logout: desktopRequired,
      onAuthChanged: () => () => {},
    },
    video: {
      getDetails: desktopRequired,
      getStream: desktopRequired,
      getComments: async () => ({ ok: true, comments: [] }),
      recordWatch: async () => true,
      toggleLike: async () => true,
    },
    shorts: {
      getFeed: async () => ({ ok: true, shorts: [] }),
    },
    feed: {
      getHome: async () => ({ ok: true, videos: [] }),
      getTrending: async () => ({ ok: true, videos: [] }),
      getSubscriptions: async () => ({ ok: true, videos: [] }),
    },
    search: {
      getSuggestions: async () => [],
      query: async () => ({ ok: true, results: [] }),
    },
    sponsorblock: {
      getSegments: async () => [],
    },
    library: {
      get: async () => ({ history: [], likedVideos: [], playlists: [] }),
      getHistory: async () => ({ ok: true, videos: [] }),
      getLiked: async () => ({ ok: true, videos: [] }),
      getWatchLater: async () => ({ ok: true, videos: [] }),
      getSubscribedChannels: async () => ({ ok: true, channels: [] }),
      addToHistory: async () => true,
      clearHistory: async () => true,
      toggleLike: async () => true,
    },
    channel: {
      getDetails: async () => ({ ok: false, error: "Desktop required" }),
    },
    playlist: {
      getDetails: async () => ({ ok: false, error: "Desktop required" }),
    },
    album: {
      getDetails: async () => ({ ok: false, error: "Desktop required" }),
    },
    download: {
      start: desktopRequired,
      cancel: async () => true,
      onProgress: () => () => {},
    },
    music: {
      getSongStream: desktopRequired,
      getLyrics: async () => null,
    },
  };
}
