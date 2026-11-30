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
      addToHistory: async () => true,
      clearHistory: async () => true,
      toggleLike: async () => true,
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
