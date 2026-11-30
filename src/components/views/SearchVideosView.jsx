import React, { useState, useEffect } from "react";
import { Search, Film, User, ListMusic, Play } from "lucide-react";

export default function SearchVideosView({
  initialQuery = "",
  onSelectVideo,
  onSelectChannel,
}) {
  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState("all");
  const [suggestions, setSuggestions] = useState([]);
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      handleSearch(initialQuery);
    }
  }, [initialQuery]);

  const FILTERS = [
    { id: "all", label: "All" },
    { id: "video", label: "Videos", icon: Film },
    { id: "channel", label: "Channels", icon: User },
    { id: "playlist", label: "Playlists", icon: ListMusic },
  ];

  // Fetch autocomplete suggestions
  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }
    const timeout = setTimeout(() => {
      window.api?.search?.getSuggestions(query).then((sug) => {
        if (Array.isArray(sug)) setSuggestions(sug);
      });
    }, 250);
    return () => clearTimeout(timeout);
  }, [query]);

  const handleSearch = async (searchTerm = query) => {
    if (!searchTerm.trim()) return;
    setIsLoading(true);
    setShowSuggestions(false);
    try {
      const res = await window.api?.search?.query({ query: searchTerm, filter });
      if (res?.ok) {
        setResults(res.results || []);
      }
    } catch (e) {
      console.error("Search query error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      handleSearch(initialQuery);
    }
  }, [filter]);

  return (
    <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar flex flex-col gap-6">
      {/* Search Header & Input */}
      <div className="relative max-w-2xl mx-auto w-full">
        <div className="relative flex items-center">
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSuggestions(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearch();
            }}
            placeholder="Search YouTube videos, channels, and playlists..."
            className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3.5 pl-12 text-sm text-white placeholder-white/40 focus:outline-none focus:border-red-500/60 focus:bg-white/10 transition-all shadow-lg"
          />
          <Search size={18} className="absolute left-4 text-white/40 pointer-events-none" />
          <button
            onClick={() => handleSearch()}
            className="absolute right-2 px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold text-white transition-all shadow-md"
          >
            Search
          </button>
        </div>

        {/* Suggestions dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-neutral-900/95 backdrop-blur-xl border border-white/10 rounded-2xl p-2 shadow-2xl z-50 flex flex-col">
            {suggestions.map((s, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setQuery(s);
                  handleSearch(s);
                }}
                className="flex items-center gap-3 px-4 py-2.5 rounded-xl hover:bg-white/10 text-left text-sm text-white/80 hover:text-white transition-colors"
              >
                <Search size={14} className="text-white/40" />
                <span>{s}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Filter Chips */}
      <div className="flex items-center justify-center gap-2">
        {FILTERS.map((f) => {
          const Icon = f.icon;
          const isActive = filter === f.id;
          return (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold backdrop-blur-md transition-all ${
                isActive
                  ? "bg-white text-black shadow-md"
                  : "bg-white/5 hover:bg-white/10 text-white/70 border border-white/5"
              }`}
            >
              {Icon && <Icon size={13} />}
              <span>{f.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search Results */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-8 h-8 border-3 border-red-500/30 border-t-red-500 rounded-full animate-spin" />
          <p className="text-xs text-white/50">Searching...</p>
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-16 text-white/40 text-sm">
          {query ? "No results found." : "Type a query above to start searching."}
        </div>
      ) : (
        <div className="max-w-4xl mx-auto w-full flex flex-col gap-4">
          {results.map((item, idx) => {
            if (item.type === "channel") {
              return (
                <div
                  key={idx}
                  onClick={() => onSelectChannel && onSelectChannel(item.id || item.title)}
                  className="flex items-center gap-6 p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all cursor-pointer"
                >
                  <div className="w-20 h-20 rounded-full bg-neutral-800 overflow-hidden flex items-center justify-center font-bold text-xl text-white flex-shrink-0">
                    {item.thumbnail ? (
                      <img
                        src={item.thumbnail}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      item.title.charAt(0)
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-base font-bold text-white truncate">{item.title}</h3>
                    <p className="text-xs text-white/60 mt-0.5">{item.subscribers || "Channel"}</p>
                  </div>
                  <button className="px-5 py-2 rounded-full bg-white text-black text-xs font-bold hover:bg-white/90 transition-all flex-shrink-0">
                    Subscribe
                  </button>
                </div>
              );
            }

            return (
              <div
                key={idx}
                onClick={() => onSelectVideo(item.id)}
                className="flex flex-col sm:flex-row gap-4 p-3 rounded-2xl hover:bg-white/5 border border-transparent hover:border-white/5 transition-all cursor-pointer group"
              >
                {/* Thumbnail container */}
                <div className="relative w-full sm:w-64 aspect-video rounded-xl overflow-hidden bg-neutral-900 border border-white/10 flex-shrink-0 flex items-center justify-center">
                  <img
                    src={item.thumbnail || `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`;
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  {item.duration > 0 && (
                    <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-black/80 font-mono text-[10px] text-white">
                      {Math.floor(item.duration / 60)}:
                      {(item.duration % 60 < 10 ? "0" : "") + (item.duration % 60)}
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 flex flex-col justify-center min-w-0 py-1">
                  <h3 className="text-sm md:text-base font-semibold text-white/95 line-clamp-2 leading-snug group-hover:text-red-400 transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-xs text-white/60 mt-1.5 font-medium">{item.channel}</p>
                  <p className="text-[11px] text-white/40 mt-1">
                    {item.views && `${item.views}`} {item.uploaded && `• ${item.uploaded}`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
