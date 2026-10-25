import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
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
} from 'lucide-react';

interface SettingsViewProps {
  currentTheme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ currentTheme, onToggleTheme }) => {
  const { user, userProfile, updateProfile, deleteUserData } = useAuth();
  const { exportLibraryData } = useLibrary();

  const [primaryLang, setPrimaryLang] = useState(userProfile?.primaryLanguage || 'Tamil');
  const [secondaryLangs, setSecondaryLangs] = useState(userProfile?.secondaryLanguages || 'English, Hindi');
  const [bgPlayback, setBgPlayback] = useState(userProfile?.backgroundPlayback ?? true);
  const [discoveryBias, setDiscoveryBias] = useState(userProfile?.discoveryBalance || 'balanced');
  const [genres, setGenres] = useState(userProfile?.favoriteGenres || 'Melody, Acoustic, Lo-Fi, Synthwave');
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      primaryLanguage: primaryLang,
      secondaryLanguages: secondaryLangs,
      backgroundPlayback: bgPlayback,
      discoveryBalance: discoveryBias,
      favoriteGenres: genres,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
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
          Settings & Privacy
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Manage language defaults, playback parameters, data ownership, and privacy controls.
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center space-x-2 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
          <CheckCircle className="w-4 h-4 flex-shrink-0" />
          <span>Preferences saved successfully to your cloud profile!</span>
        </div>
      )}

      {/* Main Settings Form */}
      <form onSubmit={handleSavePreferences} className="space-y-6">
        {/* Language & Cultural Settings */}
        <div className="p-6 rounded-3xl bg-[#10121b] border border-white/5 space-y-4">
          <div className="flex items-center space-x-2.5 pb-2 border-b border-white/5">
            <Languages className="w-4 h-4 text-violet-400" />
            <h2 className="text-base font-bold text-white">Music Language Preferences</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1">
                Primary Music Language
              </label>
              <select
                value={primaryLang}
                onChange={(e) => setPrimaryLang(e.target.value)}
                className="w-full bg-[#181a26] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none cursor-pointer"
              >
                <option value="Tamil">Tamil (தமிழ்)</option>
                <option value="Hindi">Hindi (हिंदी)</option>
                <option value="Telugu">Telugu (తెలుగు)</option>
                <option value="Malayalam">Malayalam (മലയാളം)</option>
                <option value="English">English</option>
                <option value="Spanish">Spanish</option>
                <option value="Korean">Korean</option>
                <option value="Japanese">Japanese</option>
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

      {/* Connected Provider Status Check */}
      <div className="p-6 rounded-3xl bg-[#10121b] border border-white/5 space-y-3">
        <div className="flex items-center space-x-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4" />
          <span>Active Service Integrations</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="flex items-center space-x-2 text-emerald-400 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>Gemini 3.8 Flash</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              Search Grounding + Music Assistant
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="flex items-center space-x-2 text-emerald-400 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>Firebase Firestore</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              Zero-Trust ABAC Security Rules
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="flex items-center space-x-2 text-emerald-400 font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>YouTube IFrame API</span>
            </div>
            <p className="text-[11px] text-zinc-400 mt-1">
              Official Embedded Video Player
            </p>
          </div>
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
