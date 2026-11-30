const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("api", {
  window: {
    minimize: () => ipcRenderer.send("window:minimize"),
    maximize: () => ipcRenderer.send("window:maximize"),
    close: () => ipcRenderer.send("window:close"),
    fullscreen: () => ipcRenderer.send("window:fullscreen"),
    setAlwaysOnTop: (flag) => ipcRenderer.invoke("window:setAlwaysOnTop", flag),
  },
  auth: {
    login: () => ipcRenderer.invoke("auth:login"),
    logout: () => ipcRenderer.invoke("auth:logout"),
    getStatus: () => ipcRenderer.invoke("auth:status"),
    importCookie: (cookieStr) => ipcRenderer.invoke("auth:importCookie", cookieStr),
    onAuthChanged: (callback) => {
      const handler = (_event, data) => callback(data);
      ipcRenderer.on("auth:changed", handler);
      return () => ipcRenderer.removeListener("auth:changed", handler);
    },
  },
  video: {
    getDetails: (videoId) => ipcRenderer.invoke("video:getDetails", videoId),
    getStream: (options) => ipcRenderer.invoke("video:getStream", options),
    getComments: (videoId) => ipcRenderer.invoke("video:getComments", videoId),
    recordWatch: (videoId) => ipcRenderer.invoke("video:recordWatch", videoId),
    toggleLike: (params) => ipcRenderer.invoke("video:toggleLike", params),
  },
  shorts: {
    getFeed: () => ipcRenderer.invoke("shorts:getFeed"),
  },
  feed: {
    getHome: () => ipcRenderer.invoke("feed:getHome"),
    getTrending: () => ipcRenderer.invoke("feed:getTrending"),
    getSubscriptions: () => ipcRenderer.invoke("feed:getSubscriptions"),
  },
  search: {
    getSuggestions: (query) => ipcRenderer.invoke("search:getSuggestions", query),
    query: (params) => ipcRenderer.invoke("search:query", params),
  },
  sponsorblock: {
    getSegments: (videoId) => ipcRenderer.invoke("sponsorblock:getSegments", videoId),
  },
  library: {
    get: () => ipcRenderer.invoke("library:get"),
    getHistory: () => ipcRenderer.invoke("library:getHistory"),
    getLiked: () => ipcRenderer.invoke("library:getLiked"),
    getWatchLater: () => ipcRenderer.invoke("library:getWatchLater"),
    getSubscribedChannels: () => ipcRenderer.invoke("library:getSubscribedChannels"),
    addToHistory: (item) => ipcRenderer.invoke("library:addToHistory", item),
    clearHistory: () => ipcRenderer.invoke("library:clearHistory"),
    toggleLike: (item) => ipcRenderer.invoke("library:toggleLike", item),
  },
  download: {
    start: (params) => ipcRenderer.invoke("download:start", params),
    cancel: (id) => ipcRenderer.invoke("download:cancel", id),
    onProgress: (callback) => {
      const handler = (_event, progress) => callback(progress);
      ipcRenderer.on("download:progress", handler);
      return () => ipcRenderer.removeListener("download:progress", handler);
    },
  },
  music: {
    getSongStream: (videoId) => ipcRenderer.invoke("yt:getSongStream", videoId),
    getLyrics: (videoId, metadata) => ipcRenderer.invoke("yt:getLyrics", videoId, metadata),
  },
  channel: {
    getDetails: (params) => ipcRenderer.invoke("channel:getDetails", params),
  },
  playlist: {
    getDetails: (params) => ipcRenderer.invoke("playlist:getDetails", params),
  },
  album: {
    getDetails: (params) => ipcRenderer.invoke("album:getDetails", params),
  },
});
