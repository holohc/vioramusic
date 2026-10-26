import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import {
  Settings,
  Languages,
  Moon,
  Sun,
  Radio,
  Sliders,
  Download,
  Trash2,
  CheckCircle,
  ShieldCheck,
  AlertTriangle,
  Info,
  Flame,
  Sparkles,
  Play,
} from 'lucide-react';

interface SettingsViewProps {
  currentTheme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ currentTheme, onToggleTheme }) => {
  const { user, userProfile, updateProfile, deleteUserData } = useAuth();
  const { exportLibraryData, mostPlayedLanguages } = useLibrary();
  const { resolveAndPlay } = usePlayer();

  const [primaryLang, setPrimaryLang] = useState(userProfile?.primaryLanguage || 'Tamil');
  const [secondaryLangs, setSecondaryLangs] = useState(userProfile?.secondaryLanguages || 'English, Hindi');
  const [bgPlayback, setBgPlayback] = useState(userProfile?.backgroundPlayback ?? true);
  const [discoveryBias, setDiscoveryBias] = useState(userProfile?.discoveryBalance || 'balanced');
  const [genres, setGenres] = useState(userProfile?.favoriteGenres || 'Melody, Acoustic, Lo-Fi, Synthwave');
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Available base languages
  const baseLanguages = [
    { code: 'Tamil', label: 'Tamil (தமிழ்)' },
    { code: 'Hindi', label: 'Hindi (हिंदी)' },
    { code: 'Telugu', label: 'Telugu (తెలుగు)' },
    { code: 'Malayalam', label: 'Malayalam (മലയാളം)' },
    { code: 'English', label: 'English' },
    { code: 'Spanish', label: 'Spanish' },
    { code: 'Korean', label: 'Korean' },
    { code: 'Japanese', label: 'Japanese' },
    { code: 'Kannada', label: 'Kannada (ಕನ್ನಡ)' },
    { code: 'Punjabi', label: 'Punjabi (ਪੰਜਾਬੀ)' },
  ];

  // Dynamically reorder so user's most played languages appear first!
  const sortedLanguages = React.useMemo(() => {
    const topLangNames = mostPlayedLanguages.map((l) => l.language.toLowerCase());
    return [...baseLanguages].sort((a, b) => {
      const idxA = topLangNames.indexOf(a.code.toLowerCase());
      const idxB = topLangNames.indexOf(b.code.toLowerCase());
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.code.localeCompare(b.code);
    });
  }, [mostPlayedLanguages]);

  const handleApplyTopPlayedLanguages = () => {
    if (mostPlayedLanguages.length > 0) {
      const top1 = mostPlayedLanguages[0].language;
      const topOthers = mostPlayedLanguages.slice(1, 4).map((l) => l.language).join(', ');
      setPrimaryLang(top1);
      if (topOthers) {
        setSecondaryLangs(topOthers);
      }
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      primaryLanguage: primaryLang,
      secondaryLanguages: secondaryLangs,
      backgroundPlayback: bgPlayback,
      discoveryBalance: discoveryBias,
      favoriteGenres: genres,
    });

    // Update localStorage user languages to maintain synchronization across all views
    const secondaries = secondaryLangs.split(',').map((s) => s.trim()).filter(Boolean);
    const combinedLangs = Array.from(new Set([primaryLang, ...secondaries])).slice(0, 4);
    localStorage.setItem('viora_user_languages', JSON.stringify(combinedLangs));
    localStorage.setItem('viora_recent_language', primaryLang);

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleExportData = () => {
    const jsonStr = exportLibraryData();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `viora_music_data_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-10 max-w-4xl mx-auto pb-28">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2 text-violet-400 text-xs font-semibold uppercase tracking-wider">
          <Settings className="w-4 h-4" />
          <span>System & Intelligence Preferences</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
          Settings & Preferences
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Manage language defaults, listening history preferences, background audio, and cloud sync.
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center space-x-2 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs animate-in fade-in duration-200">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <div>
            <p className="font-semibold">Preferences saved successfully to Cloud Firestore!</p>
            <p className="text-[11px] text-emerald-400/80 mt-0.5">
              Songs from your most-played language ({primaryLang}) will now appear first in discovery and search.
            </p>
          </div>
        </div>
      )}

      {/* Main Settings Form */}
      <form onSubmit={handleSavePreferences} className="space-y-6">
        {/* Language & Cultural Settings */}
        <div className="p-6 rounded-3xl bg-[#10121b] border border-white/5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-white/5">
            <div className="flex items-center space-x-2.5">
              <Languages className="w-4 h-4 text-violet-400" />
              <h2 className="text-base font-bold text-white">Music Language Preferences</h2>
            </div>
            {mostPlayedLanguages.length > 0 && (
              <button
                type="button"
                onClick={handleApplyTopPlayedLanguages}
                className="flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/30 text-[11px] font-semibold transition-all"
                title="Automatically set primary and secondary languages to your most played"
              >
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span>Auto-Apply Top Played</span>
              </button>
            )}
          </div>

          {/* Top Played Languages Chips (User Requirement: prioritize highly played language) */}
          <div className="space-y-1.5">
            <div className="flex items-center space-x-2 text-xs text-zinc-400">
              <span className="font-semibold text-zinc-300">Your Listening Taste by Language:</span>
              <span className="text-[11px] text-zinc-500">(Calculated from play events and favorites)</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {mostPlayedLanguages.map((item, idx) => (
                <button
                  key={item.language}
                  type="button"
                  onClick={() => setPrimaryLang(item.language)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    primaryLang.toLowerCase() === item.language.toLowerCase()
                      ? 'bg-violet-600 border-violet-500 text-white shadow-md'
                      : 'bg-white/[0.03] border-white/5 text-zinc-300 hover:bg-white/[0.08]'
                  }`}
                >
                  {idx === 0 && <Flame className="w-3.5 h-3.5 text-amber-400" />}
                  <span>{item.language}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/10 text-zinc-400 font-mono">
                    {item.count} plays
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Primary Music Language (Highly played shown first)
              </label>
              <select
                value={primaryLang}
                onChange={(e) => setPrimaryLang(e.target.value)}
                className="w-full bg-[#181a26] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none cursor-pointer"
              >
                {sortedLanguages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Secondary Languages (Comma-separated)
              </label>
              <input
                type="text"
                value={secondaryLangs}
                onChange={(e) => setSecondaryLangs(e.target.value)}
                placeholder="e.g. English, Hindi, Telugu"
                className="w-full bg-[#181a26] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
              />
            </div>
          </div>
        </div>

        {/* Discovery and Taste Tuning */}
        <div className="p-6 rounded-3xl bg-[#10121b] border border-white/5 space-y-4">
          <div className="flex items-center space-x-2.5 pb-2 border-b border-white/5">
            <Sliders className="w-4 h-4 text-cyan-400" />
            <h2 className="text-base font-bold text-white">Recommendation & Discovery Tuning</h2>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Discovery vs Familiarity Balance
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'familiar', label: 'Familiar Classics', desc: 'Focus on beloved songs' },
                { id: 'balanced', label: 'Balanced Blend', desc: 'Mix of favorites & new' },
                { id: 'exploratory', label: 'Deep Exploration', desc: 'Cross-genre & deep cuts' },
              ].map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setDiscoveryBias(item.id)}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    discoveryBias === item.id
                      ? 'bg-violet-950/40 border-violet-500/50 text-white'
                      : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:text-white'
                  }`}
                >
                  <p className="text-xs font-bold text-zinc-200">{item.label}</p>
                  <p className="text-[10px] text-zinc-500 mt-0.5">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1">
              Favorite Genres
            </label>
            <input
              type="text"
              value={genres}
              onChange={(e) => setGenres(e.target.value)}
              placeholder="e.g. Melody, Acoustic, Lo-Fi, Synthwave, Classical"
              className="w-full bg-[#181a26] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
            />
          </div>
        </div>

        {/* Playback Capabilities & Background Audio Disclosure */}
        <div className="p-6 rounded-3xl bg-[#10121b] border border-white/5 space-y-4">
          <div className="flex items-center space-x-2.5 pb-2 border-b border-white/5">
            <Radio className="w-4 h-4 text-indigo-400" />
            <h2 className="text-base font-bold text-white">Playback Architecture & Background Audio</h2>
          </div>

          <div className="flex items-start justify-between space-x-4">
            <div className="space-y-1">
              <label htmlFor="bgAudio" className="text-xs font-bold text-zinc-200 cursor-pointer">
                Enable Background Playback for Supported Sources
              </label>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Enabled for Mode B authorized direct audio streams with browser MediaSession and lock-screen controls.
              </p>
            </div>
            <input
              type="checkbox"
              id="bgAudio"
              checked={bgPlayback}
              onChange={(e) => setBgPlayback(e.target.checked)}
              className="w-5 h-5 rounded accent-violet-600 mt-1 cursor-pointer"
            />
          </div>

          {/* Honest Provider Constraints Disclosure */}
          <div className="p-3.5 rounded-2xl bg-zinc-950 border border-white/5 text-xs text-zinc-400 space-y-1">
            <div className="flex items-center space-x-1.5 font-semibold text-zinc-300">
              <Info className="w-4 h-4 text-cyan-400" />
              <span>Provider Notice: YouTube vs Background Audio</span>
            </div>
            <p className="text-[11px] leading-relaxed text-zinc-400">
              YouTube IFrame terms strictly mandate that video playback remains visible and unextracted. Background playback
              and lock-screen controls are fully operational on Mode B authorized audio tracks.
            </p>
          </div>
        </div>

        {/* Visual Appearance / Theme */}
        <div className="p-6 rounded-3xl bg-[#10121b] border border-white/5 flex items-center justify-between">
          <div className="space-y-1">
            <h2 className="text-sm font-bold text-white">Visual Interface Theme</h2>
            <p className="text-xs text-zinc-400">
              Viora default obsidian dark mode with violet aura, or optional high-contrast light theme.
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/10 text-xs font-medium transition-colors"
          >
            {currentTheme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Light Theme</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-violet-400" />
                <span>Dark Theme</span>
              </>
            )}
          </button>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-violet-900/40 transition-all"
          >
            Save Preferences
          </button>
        </div>
      </form>

      {/* Crafted by Viora Industries Showcase */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-[#101322] to-[#0c0e18] border border-violet-500/20 shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 to-cyan-400 p-0.5 flex items-center justify-center shadow-md shadow-violet-950/50">
              <div className="w-full h-full bg-[#0c0d16] rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-violet-400" />
              </div>
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-white tracking-tight flex items-center space-x-2">
                <span>Crafted by Viora Industries</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-950/80 text-violet-300 border border-violet-500/30 font-mono">
                  v4.2 Pro
                </span>
              </h2>
              <p className="text-[11px] text-zinc-400">
                Pioneering the next era of high-fidelity intelligent audio streaming
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1.5 hover:border-violet-500/30 transition-colors">
            <div className="flex items-center space-x-2 text-violet-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse"></span>
              <span>Viora Neural Engine</span>
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Deep musical intelligence powering real-time taste modeling, lyric identification, and proactive next-track prefetching.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1.5 hover:border-cyan-500/30 transition-colors">
            <div className="flex items-center space-x-2 text-cyan-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
              <span>Continuous Audio Stream</span>
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Zero-lag background playback with minimized bandwidth consumption, lock-screen MediaSession integration, and instant controls.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1.5 hover:border-emerald-500/30 transition-colors">
            <div className="flex items-center space-x-2 text-emerald-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>Cloud Taste Vault</span>
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Real-time cross-device synchronization of favorites, playlists, and listening patterns with robust security rules.
            </p>
          </div>
        </div>

        <div className="pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-500">
          <span>Engineered with precision • Viora Industries, 2026</span>
          <span className="text-violet-400 font-medium">All Systems Operational</span>
        </div>
      </div>

      {/* Data Ownership & Deletion */}
      <div className="p-6 rounded-3xl bg-[#14121a] border border-rose-500/20 space-y-4">
        <h2 className="text-base font-bold text-white">Your Data & Privacy Controls</h2>
        <p className="text-xs text-zinc-400 leading-relaxed">
          You have full ownership of your listening history, favorites, and playlists. You can export a copy of all
          data or permanently remove your profile and records from Cloud Firestore.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleExportData}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-200 border border-white/10 text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export Library JSON</span>
          </button>

          {confirmDelete ? (
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={deleteUserData}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors"
              >
                Confirm Delete All Records
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-2.5 rounded-xl bg-white/5 text-zinc-400 text-xs"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-rose-600/10 hover:bg-rose-600/20 text-rose-400 border border-rose-500/30 text-xs font-semibold transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete My Data</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
