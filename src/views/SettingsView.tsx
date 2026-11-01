import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLibrary } from '../context/LibraryContext';
import { usePlayer } from '../context/PlayerContext';
import { testNotificationControls } from '../utils/mediaNotifications';
import { PWAInstallButton } from '../components/PWAInstallButton';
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
  Pause,
  Bell,
  Clock,
  Smartphone,
  HardDrive,
  RefreshCw,
  Shuffle,
  Volume2,
} from 'lucide-react';

interface SettingsViewProps {
  currentTheme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ currentTheme, onToggleTheme }) => {
  const { user, userProfile, updateProfile, deleteUserData } = useAuth();
  const { exportLibraryData, mostPlayedLanguages } = useLibrary();
  const {
    currentTrack,
    isPlaying,
    shuffleMode,
    setShuffleMode,
    sleepTimer,
    startSleepTimer,
    cancelSleepTimer,
    activeMoodPattern,
  } = usePlayer();

  const [primaryLang, setPrimaryLang] = useState(userProfile?.primaryLanguage || 'Tamil');
  const [secondaryLangs, setSecondaryLangs] = useState(userProfile?.secondaryLanguages || 'English, Hindi');
  const [bgPlayback, setBgPlayback] = useState(userProfile?.backgroundPlayback ?? true);
  const [discoveryBias, setDiscoveryBias] = useState(userProfile?.discoveryBalance || 'balanced');
  const [genres, setGenres] = useState(userProfile?.favoriteGenres || 'Melody, Acoustic, Lo-Fi, Synthwave');
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [testNotifStatus, setTestNotifStatus] = useState<string | null>(null);
  const [cacheClearNotice, setCacheClearNotice] = useState(false);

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

  // Dynamically reorder so user's most played languages appear first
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

    const secondaries = secondaryLangs.split(',').map((s) => s.trim()).filter(Boolean);
    const combinedLangs = Array.from(new Set([primaryLang, ...secondaries])).slice(0, 4);
    localStorage.setItem('viora_user_languages', JSON.stringify(combinedLangs));
    localStorage.setItem('viora_recent_language', primaryLang);

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleTestNotification = async () => {
    setTestNotifStatus('Testing lock-screen & notification controls...');
    const ok = await testNotificationControls(currentTrack || undefined);
    if (ok) {
      setTestNotifStatus('Notification posted! Check your Android notification shade or lock screen.');
    } else {
      setTestNotifStatus('Notification permission was dismissed or blocked in browser settings.');
    }
    setTimeout(() => setTestNotifStatus(null), 5000);
  };

  const handleClearCache = async () => {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      setCacheClearNotice(true);
      setTimeout(() => setCacheClearNotice(false), 3500);
    } catch (e) {
      console.warn('Cache clear error:', e);
    }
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
    <div className="space-y-8 max-w-4xl mx-auto pb-32 pt-2 px-2 sm:px-0">
      {/* Header */}
      <div>
        <div className="flex items-center space-x-2 text-zinc-400 text-xs font-semibold uppercase tracking-wider">
          <Settings className="w-4 h-4 text-white" />
          <span>Application Settings</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mt-1">
          Settings & Control Hub
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Configure background playback, lock-screen media controls, smart shuffle, sleep timer, and cloud storage.
        </p>
      </div>

      {savedNotice && (
        <div className="flex items-center space-x-2.5 p-4 rounded-2xl bg-white/10 border border-white/20 text-white text-xs animate-in fade-in duration-200">
          <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <div>
            <p className="font-semibold">Preferences saved successfully!</p>
            <p className="text-[11px] text-zinc-300 mt-0.5">
              Your playback and language preferences have been synchronized across sessions.
            </p>
          </div>
        </div>
      )}

      {/* 1. Background Audio Playback & Lock-Screen Media Controls */}
      <section className="p-6 rounded-3xl bg-[#0a0c13] border border-white/10 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center space-x-2.5">
            <Radio className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-white">Background Audio & Lock-Screen Playback</h2>
              <p className="text-[11px] text-zinc-400">
                MediaSession API, Wake Lock, and background notification controls for Android & Desktop.
              </p>
            </div>
          </div>
          <span className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>ACTIVE</span>
          </span>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
            <p className="font-semibold text-white flex items-center space-x-1.5">
              <Smartphone className="w-3.5 h-3.5 text-zinc-300" />
              <span>Android Lock Screen</span>
            </p>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Artwork, song title, scrubber, and play/pause/skip buttons stay active when phone screen is locked.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
            <p className="font-semibold text-white flex items-center space-x-1.5">
              <Bell className="w-3.5 h-3.5 text-zinc-300" />
              <span>Notification Shade</span>
            </p>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Integrated quick controls in Android notification center and desktop system tray.
            </p>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
            <p className="font-semibold text-white flex items-center space-x-1.5">
              <Volume2 className="w-3.5 h-3.5 text-zinc-300" />
              <span>Headset & Bluetooth</span>
            </p>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              Hardware play, pause, next, and previous buttons on Bluetooth earbuds and car stereos work seamlessly.
            </p>
          </div>
        </div>

        {/* Test Notification Trigger */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white/[0.02] border border-white/10">
          <div>
            <p className="text-xs font-semibold text-white">Test Lock-Screen Controls</p>
            <p className="text-[11px] text-zinc-400">
              Fire a test notification to verify your lock screen controls right now.
            </p>
          </div>
          <button
            type="button"
            onClick={handleTestNotification}
            className="flex items-center justify-center space-x-2 px-4 py-2 rounded-xl bg-white text-black hover:bg-zinc-200 text-xs font-semibold transition-colors flex-shrink-0"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>Send Test Notification</span>
          </button>
        </div>

        {testNotifStatus && (
          <p className="text-xs text-zinc-300 font-mono bg-white/[0.05] p-3 rounded-xl border border-white/10">
            {testNotifStatus}
          </p>
        )}

        {/* Background Audio Toggle */}
        <div className="flex items-start justify-between space-x-4 pt-1">
          <div className="space-y-0.5">
            <label htmlFor="bgAudio" className="text-xs font-bold text-white cursor-pointer">
              Enable Background Audio Keepalive Engine
            </label>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Maintains an inaudible audio keepalive channel so mobile browsers don't suspend playback when minimized.
            </p>
          </div>
          <input
            type="checkbox"
            id="bgAudio"
            checked={bgPlayback}
            onChange={(e) => setBgPlayback(e.target.checked)}
            className="w-5 h-5 rounded accent-white mt-1 cursor-pointer"
          />
        </div>
      </section>

      {/* 2. Smart Shuffle & Mood Patterns */}
      <section className="p-6 rounded-3xl bg-[#0a0c13] border border-white/10 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center space-x-2.5">
            <Shuffle className="w-5 h-5 text-violet-400" />
            <div>
              <h2 className="text-sm font-bold text-white">Smart Shuffle & Listening Intelligence</h2>
              <p className="text-[11px] text-zinc-400">
                Prioritizes tracks matching your listener history, top replays, and active mood patterns.
              </p>
            </div>
          </div>
          <span className="text-[10px] px-2.5 py-1 rounded-full bg-white/10 text-white font-mono">
            {shuffleMode.toUpperCase()}
          </span>
        </div>

        <div>
          <label className="text-xs font-semibold text-zinc-300 block mb-2">
            Default Playlist Shuffle Algorithm
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              {
                id: 'smart' as const,
                label: 'Smart Shuffle (Recommended)',
                desc: 'Clusters mood, listener history & time of day',
              },
              {
                id: 'standard' as const,
                label: 'Standard Random',
                desc: 'Pure unbiased permutation',
              },
              {
                id: 'off' as const,
                label: 'Sequential Order',
                desc: 'Play queue in exact order',
              },
            ].map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => setShuffleMode(item.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  shuffleMode === item.id
                    ? 'bg-white/15 border-white/30 text-white shadow-md'
                    : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <p className="text-xs font-bold text-white">{item.label}</p>
                <p className="text-[10px] text-zinc-400 mt-1">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {shuffleMode === 'smart' && (
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <span className="text-zinc-300">Active Detected Listening Pattern:</span>
            </div>
            <span className="font-mono text-white font-bold">{activeMoodPattern}</span>
          </div>
        )}

        {/* Discovery Balance */}
        <div>
          <label className="text-xs font-semibold text-zinc-300 block mb-2">
            Recommendation & Discovery Balance
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { id: 'familiar', label: 'Familiar Classics', desc: 'Focus on favorite and replayed songs' },
              { id: 'balanced', label: 'Balanced Blend', desc: 'Equal mix of beloved tracks & discoveries' },
              { id: 'exploratory', label: 'Deep Exploration', desc: 'Broaden to cross-genre deep cuts' },
            ].map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => setDiscoveryBias(item.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all ${
                  discoveryBias === item.id
                    ? 'bg-white/15 border-white/30 text-white'
                    : 'bg-white/[0.02] border-white/5 text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <p className="text-xs font-bold text-white">{item.label}</p>
                <p className="text-[10px] text-zinc-400 mt-0.5">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Sleep Timer */}
      <section className="p-6 rounded-3xl bg-[#0a0c13] border border-white/10 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center space-x-2.5">
            <Clock className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-bold text-white">Sleep Timer</h2>
              <p className="text-[11px] text-zinc-400">
                Automatically stop audio with smooth volume fade-out when falling asleep.
              </p>
            </div>
          </div>
          {sleepTimer.active ? (
            <span className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/20 text-xs font-mono">
              <Clock className="w-3.5 h-3.5 animate-pulse mr-1" />
              <span>{Math.ceil(sleepTimer.remainingSeconds / 60)}m left</span>
            </span>
          ) : (
            <span className="text-[10px] px-2.5 py-1 rounded-full bg-white/5 text-zinc-500 font-mono">
              OFF
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {[
            { mins: 0, label: 'Off' },
            { mins: 15, label: '15 Min' },
            { mins: 30, label: '30 Min' },
            { mins: 45, label: '45 Min' },
            { mins: 60, label: '1 Hour' },
            { mins: 90, label: '90 Min' },
          ].map((preset) => {
            const isSelected =
              (preset.mins === 0 && !sleepTimer.active) ||
              (sleepTimer.active && sleepTimer.durationMinutes === preset.mins);

            return (
              <button
                type="button"
                key={preset.mins}
                onClick={() => {
                  if (preset.mins === 0) {
                    cancelSleepTimer();
                  } else {
                    startSleepTimer(preset.mins, true);
                  }
                }}
                className={`py-2.5 px-3 rounded-2xl text-xs font-semibold border transition-all text-center ${
                  isSelected
                    ? 'bg-white text-black border-white shadow-md'
                    : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {sleepTimer.active && (
          <div className="flex items-center justify-between p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
            <span className="text-xs text-zinc-300">
              Audio will smoothly fade volume in the final 60 seconds and pause.
            </span>
            <button
              type="button"
              onClick={cancelSleepTimer}
              className="text-xs font-semibold text-rose-400 hover:text-rose-300 transition-colors"
            >
              Cancel Timer
            </button>
          </div>
        )}
      </section>

      {/* 4. Language & Regional Preferences */}
      <form onSubmit={handleSavePreferences} className="space-y-6">
        <section className="p-6 rounded-3xl bg-[#0a0c13] border border-white/10 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center space-x-2.5">
              <Languages className="w-5 h-5 text-cyan-400" />
              <div>
                <h2 className="text-sm font-bold text-white">Music Language Preferences</h2>
                <p className="text-[11px] text-zinc-400">
                  Select which languages appear first in your home discovery and search.
                </p>
              </div>
            </div>
            {mostPlayedLanguages.length > 0 && (
              <button
                type="button"
                onClick={handleApplyTopPlayedLanguages}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-xs font-medium transition-all"
              >
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span>Auto-Apply Top Played</span>
              </button>
            )}
          </div>

          {/* Top Played Languages Chips */}
          {mostPlayedLanguages.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-300">Your Listening Taste by Language:</p>
              <div className="flex flex-wrap gap-2">
                {mostPlayedLanguages.map((item, idx) => (
                  <button
                    key={item.language}
                    type="button"
                    onClick={() => setPrimaryLang(item.language)}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                      primaryLang.toLowerCase() === item.language.toLowerCase()
                        ? 'bg-white text-black border-white shadow-md'
                        : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {idx === 0 && <Flame className="w-3.5 h-3.5 text-amber-500" />}
                    <span>{item.language}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-black/30 font-mono">
                      {item.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                Primary Discovery Language
              </label>
              <select
                value={primaryLang}
                onChange={(e) => setPrimaryLang(e.target.value)}
                className="w-full bg-[#12141e] border border-white/10 rounded-2xl px-3.5 py-2.5 text-xs text-white outline-none cursor-pointer"
              >
                {sortedLanguages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
                Secondary Languages (Comma-separated)
              </label>
              <input
                type="text"
                value={secondaryLangs}
                onChange={(e) => setSecondaryLangs(e.target.value)}
                placeholder="e.g. English, Hindi, Telugu"
                className="w-full bg-[#12141e] border border-white/10 rounded-2xl px-3.5 py-2.5 text-xs text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-zinc-300 block mb-1.5">
              Favorite Genres
            </label>
            <input
              type="text"
              value={genres}
              onChange={(e) => setGenres(e.target.value)}
              placeholder="e.g. Melody, Acoustic, Lo-Fi, Synthwave, Classical"
              className="w-full bg-[#12141e] border border-white/10 rounded-2xl px-3.5 py-2.5 text-xs text-white outline-none"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-white text-black hover:bg-zinc-200 text-xs font-bold transition-all shadow-md"
            >
              Save Preferences
            </button>
          </div>
        </section>
      </form>

      {/* 5. Progressive Web App & Offline Device Storage */}
      <section className="p-6 rounded-3xl bg-[#0a0c13] border border-white/10 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center space-x-2.5">
            <HardDrive className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="text-sm font-bold text-white">App Installation & Offline Storage</h2>
              <p className="text-[11px] text-zinc-400">
                Install as a native home-screen app and manage offline cached shell assets.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/10">
          <div>
            <p className="text-xs font-semibold text-white">Viora+Music Progressive Web App</p>
            <p className="text-[11px] text-zinc-400">
              Install for instant fullscreen launch, hardware media keys, and offline app shell.
            </p>
          </div>
          <PWAInstallButton variant="sidebar" />
        </div>

        <div className="flex items-center justify-between pt-2">
          <div>
            <p className="text-xs font-semibold text-white">App Shell Cache</p>
            <p className="text-[11px] text-zinc-400">
              Clear cached scripts and icons if you suspect stale updates.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearCache}
            className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white border border-white/10 text-xs transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Cache</span>
          </button>
        </div>

        {cacheClearNotice && (
          <p className="text-xs text-emerald-400 font-mono bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
            Offline cache cleared! Next page load will pull pristine application shell.
          </p>
        )}
      </section>

      {/* 6. Cloud Account & Data Ownership */}
      <section className="p-6 rounded-3xl bg-[#0a0c13] border border-white/10 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center space-x-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-sm font-bold text-white">Cloud Account & Data Ownership</h2>
              <p className="text-[11px] text-zinc-400">
                {user ? `Signed in as ${user.email}` : 'Guest Session (Local Storage)'}
              </p>
            </div>
          </div>
        </div>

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
      </section>
    </div>
  );
};
