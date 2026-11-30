import React, { useState } from "react";
import { ShieldCheck, Video, Sparkles, Moon, Laptop, LogIn, LogOut, KeyRound, Check, AlertCircle } from "lucide-react";

export default function SettingsVideosView({ userProfile, onLogin, onLogout }) {
  const [sponsorblockEnabled, setSponsorblockEnabled] = useState(true);
  const [ambientGlowEnabled, setAmbientGlowEnabled] = useState(true);
  const [defaultQuality, setDefaultQuality] = useState("auto");
  const [showCookieInput, setShowCookieInput] = useState(false);
  const [cookieInput, setCookieInput] = useState("");
  const [cookieStatus, setCookieStatus] = useState(null);
  const [skipCategories, setSkipCategories] = useState({
    sponsor: true,
    selfpromo: true,
    interaction: true,
    intro: true,
    outro: false,
    music_offtopic: true,
  });

  const toggleCategory = (cat) => {
    setSkipCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar flex flex-col gap-8 max-w-4xl mx-auto w-full">
      <div className="border-b border-white/10 pb-4">
        <h1 className="text-xl font-bold text-white tracking-tight">Settings</h1>
        <p className="text-xs text-white/50 mt-1">Configure playback, SponsorBlock, and visual appearance.</p>
      </div>

      {/* Account Section */}
      <div className="bg-white/5 rounded-2xl p-5 border border-white/5 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-600/20 text-red-400 flex items-center justify-center">
            <LogIn size={16} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Google & YouTube Account</h2>
            <p className="text-xs text-white/50">Sign in to sync your subscriptions, playlists, and history.</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-2 border-t border-white/5">
          <div className="flex items-center justify-between">
            {userProfile?.isLoggedIn ? (
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-neutral-800 overflow-hidden">
                  {userProfile.photo && <img src={userProfile.photo} alt="" className="w-full h-full object-cover" />}
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">{userProfile.name}</p>
                  <p className="text-[11px] text-white/40">{userProfile.email || "Active Session"}</p>
                </div>
              </div>
            ) : (
              <span className="text-xs text-white/50">Not signed in</span>
            )}

            <div className="flex items-center gap-2">
              {!userProfile?.isLoggedIn && (
                <button
                  onClick={() => setShowCookieInput(!showCookieInput)}
                  className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white/80 border border-white/10 text-xs font-semibold transition-all flex items-center gap-1.5"
                >
                  <KeyRound size={13} />
                  <span>Import Cookie</span>
                </button>
              )}
              {userProfile?.isLoggedIn ? (
                <button
                  onClick={onLogout}
                  className="px-4 py-1.5 rounded-xl bg-red-600/20 text-red-400 hover:bg-red-600/30 text-xs font-semibold transition-all"
                >
                  Sign Out
                </button>
              ) : (
                <button
                  onClick={onLogin}
                  className="px-4 py-1.5 rounded-xl bg-white text-black hover:bg-white/90 text-xs font-bold transition-all shadow-md"
                >
                  Sign In with Google
                </button>
              )}
            </div>
          </div>

          {/* Expandable Cookie Import Box */}
          {showCookieInput && !userProfile?.isLoggedIn && (
            <div className="p-3.5 rounded-xl bg-black/40 border border-white/10 flex flex-col gap-2.5 animate-fade-in">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-white">Manual Cookie Session Import</p>
                <span className="text-[10px] text-white/40">Paste raw cookie string from YouTube</span>
              </div>
              <textarea
                value={cookieInput}
                onChange={(e) => setCookieInput(e.target.value)}
                placeholder="e.g. VISITOR_INFO1_LIVE=...; SAPISID=...; SSID=..."
                rows={2}
                className="w-full bg-neutral-900 border border-white/10 rounded-lg p-2 text-[11px] text-white font-mono placeholder:text-white/20 focus:outline-none focus:border-red-500/50 resize-none"
              />
              <div className="flex items-center justify-between">
                {cookieStatus && (
                  <p className={`text-[11px] font-medium flex items-center gap-1 ${cookieStatus.ok ? "text-green-400" : "text-red-400"}`}>
                    {cookieStatus.ok ? <Check size={12} /> : <AlertCircle size={12} />}
                    <span>{cookieStatus.msg}</span>
                  </p>
                )}
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    onClick={() => {
                      setShowCookieInput(false);
                      setCookieInput("");
                      setCookieStatus(null);
                    }}
                    className="px-3 py-1 text-xs text-white/50 hover:text-white transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={async () => {
                      if (!cookieInput.trim()) return;
                      setCookieStatus({ ok: true, msg: "Connecting..." });
                      const res = await window.api?.auth?.importCookie(cookieInput.trim());
                      if (res?.ok) {
                        setCookieStatus({ ok: true, msg: "Signed in successfully!" });
                        setTimeout(() => setShowCookieInput(false), 1200);
                      } else {
                        setCookieStatus({ ok: false, msg: res?.error || "Failed to parse cookie." });
                      }
                    }}
                    className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md"
                  >
                    Save & Sign In
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Video & Playback */}
      <div className="bg-white/5 rounded-2xl p-5 border border-white/5 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center">
            <Video size={16} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Playback & Streaming</h2>
            <p className="text-xs text-white/50">Preferred resolutions and ambient video reflection.</p>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-2 border-t border-white/5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-white">Default Video Resolution</p>
              <p className="text-[11px] text-white/40">Initial stream quality selection</p>
            </div>
            <select
              value={defaultQuality}
              onChange={(e) => setDefaultQuality(e.target.value)}
              className="bg-neutral-800 border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
            >
              <option value="auto">Auto (Adaptive)</option>
              <option value="2160p">4K (2160p)</option>
              <option value="1440p">2K (1440p)</option>
              <option value="1080p">1080p (Full HD)</option>
              <option value="720p">720p (HD)</option>
              <option value="480p">480p (Data Saver)</option>
            </select>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div>
              <p className="text-xs font-medium text-white">Ambient Canvas Glow</p>
              <p className="text-[11px] text-white/40">Real-time cinematic lighting reflection around video player</p>
            </div>
            <input
              type="checkbox"
              checked={ambientGlowEnabled}
              onChange={(e) => setAmbientGlowEnabled(e.target.checked)}
              className="w-4 h-4 accent-red-600 rounded cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* SponsorBlock Settings */}
      <div className="bg-white/5 rounded-2xl p-5 border border-white/5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-green-600/20 text-green-400 flex items-center justify-center">
              <ShieldCheck size={16} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">SponsorBlock</h2>
              <p className="text-xs text-white/50">Automatically skip sponsored segments, intros, and non-music sections.</p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={sponsorblockEnabled}
            onChange={(e) => setSponsorblockEnabled(e.target.checked)}
            className="w-4 h-4 accent-red-600 rounded cursor-pointer"
          />
        </div>

        {sponsorblockEnabled && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/5">
            {[
              { id: "sponsor", label: "Sponsors & Paid Promotions" },
              { id: "selfpromo", label: "Self-Promotion & Merch" },
              { id: "interaction", label: "Subscribe Reminders" },
              { id: "intro", label: "Intros & Title Cards" },
              { id: "outro", label: "Outros & Credits" },
              { id: "music_offtopic", label: "Non-Music parts in Music Videos" },
            ].map((cat) => (
              <label
                key={cat.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
              >
                <span className="text-xs text-white/80">{cat.label}</span>
                <input
                  type="checkbox"
                  checked={skipCategories[cat.id]}
                  onChange={() => toggleCategory(cat.id)}
                  className="w-3.5 h-3.5 accent-red-600 rounded"
                />
              </label>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
