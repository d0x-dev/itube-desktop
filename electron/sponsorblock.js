const crypto = require("crypto");

/**
 * SponsorBlock Client
 * Mirrors the implementation in iTube Android (SponsorBlock.kt).
 * Sends only the first 4 hex chars of SHA-256(videoId) for user privacy.
 */
const CATEGORIES = [
  "sponsor",
  "selfpromo",
  "interaction",
  "intro",
  "outro",
  "preview",
  "music_offtopic",
  "filler",
];

const segmentCache = new Map();

async function getSegments(videoId) {
  if (!videoId || typeof videoId !== "string") return [];
  if (segmentCache.has(videoId)) {
    return segmentCache.get(videoId);
  }

  try {
    const hash = crypto.createHash("sha256").update(videoId).digest("hex");
    const prefix = hash.slice(0, 4);
    const catParam = encodeURIComponent(JSON.stringify(CATEGORIES));
    const url = `https://sponsor.ajay.app/api/skipSegments/${prefix}?categories=${catParam}&actionType=skip`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "iTube Desktop/1.0.0",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(6000),
    });

    if (res.status === 404) {
      segmentCache.set(videoId, []);
      return [];
    }

    if (!res.ok) {
      return [];
    }

    const data = await res.json();
    if (!Array.isArray(data)) return [];

    const match = data.find((item) => item.videoID === videoId);
    if (!match || !Array.isArray(match.segments)) {
      segmentCache.set(videoId, []);
      return [];
    }

    const segments = match.segments
      .map((s) => {
        const start = Math.round((s.segment?.[0] || 0) * 1000);
        const end = Math.round((s.segment?.[1] || 0) * 1000);
        if (end - start < 1000) return null;
        return {
          uuid: s.UUID,
          category: s.category,
          startMs: start,
          endMs: end,
          startSec: start / 1000,
          endSec: end / 1000,
        };
      })
      .filter(Boolean)
      .sort((a, b) => a.startMs - b.startMs);

    segmentCache.set(videoId, segments);
    return segments;
  } catch (err) {
    return [];
  }
}

module.exports = {
  getSegments,
  CATEGORIES,
};
