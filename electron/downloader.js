const fs = require("fs");
const path = require("path");
const { app } = require("electron");

class DownloadManager {
  constructor() {
    this.activeDownloads = new Map();
  }

  getDownloadDir() {
    return path.join(app.getPath("downloads"), "iTube");
  }

  async startDownload({ id, url, title, ext = "mp4", onProgress }) {
    if (this.activeDownloads.has(id)) {
      return { ok: false, error: "Download already in progress" };
    }

    const downloadDir = this.getDownloadDir();
    if (!fs.existsSync(downloadDir)) {
      fs.mkdirSync(downloadDir, { recursive: true });
    }

    const safeTitle = (title || "video")
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
      .trim()
      .slice(0, 100);
    const filePath = path.join(downloadDir, `${safeTitle}.${ext}`);

    const controller = new AbortController();
    this.activeDownloads.set(id, { controller, status: "downloading" });

    try {
      const headRes = await fetch(url, { method: "HEAD", signal: controller.signal });
      const totalBytes = parseInt(headRes.headers.get("content-length") || "0", 10);

      const fileStream = fs.createWriteStream(filePath);
      const res = await fetch(url, { signal: controller.signal });

      let downloadedBytes = 0;
      let startTime = Date.now();
      const reader = res.body.getReader();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        fileStream.write(Buffer.from(value));
        downloadedBytes += value.length;

        const elapsedSec = (Date.now() - startTime) / 1000;
        const speedBps = elapsedSec > 0 ? downloadedBytes / elapsedSec : 0;
        const percent = totalBytes > 0 ? (downloadedBytes / totalBytes) * 100 : 0;

        if (onProgress) {
          onProgress({
            id,
            totalBytes,
            downloadedBytes,
            percent: Math.min(100, Math.round(percent)),
            speedMBps: (speedBps / (1024 * 1024)).toFixed(2),
            status: "downloading",
          });
        }
      }

      fileStream.end();
      this.activeDownloads.delete(id);

      if (onProgress) {
        onProgress({
          id,
          totalBytes,
          downloadedBytes,
          percent: 100,
          speedMBps: "0.00",
          status: "completed",
          filePath,
        });
      }

      return { ok: true, filePath };
    } catch (err) {
      this.activeDownloads.delete(id);
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch {}
      }
      if (err.name === "AbortError") {
        return { ok: false, cancelled: true };
      }
      return { ok: false, error: err.message };
    }
  }

  cancelDownload(id) {
    const item = this.activeDownloads.get(id);
    if (item && item.controller) {
      item.controller.abort();
      this.activeDownloads.delete(id);
      return true;
    }
    return false;
  }
}

module.exports = new DownloadManager();
