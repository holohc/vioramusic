import React, { useState } from 'react';
import { usePlayer } from '../context/PlayerContext';
import { RadioMode, RadioStation } from '../types';
import {
  Radio,
  Sparkles,
  Play,
  RefreshCw,
  ThumbsUp,
  ThumbsDown,
  Bookmark,
  Trash2,
  RotateCcw,
  Sliders,
  Disc3,
  Globe,
  Compass,
} from 'lucide-react';

const RADIO_MODES: { id: RadioMode; label: string; desc: string }[] = [
  { id: 'personal', label: 'My Personal Radio', desc: 'Tailored to your full listening DNA' },
  { id: 'tamil', label: 'Tamil Radio', desc: 'Prioritizes Tamil hits, melodies & indie' },
  { id: 'regional', label: 'Regional Discovery Radio', desc: 'Tamil, Malayalam, Telugu & Kannada' },
  { id: 'favorite_artists', label: 'Favorite Artists Radio', desc: 'Deep cuts from your top artists' },
  { id: 'mood', label: 'Mood-Based Radio', desc: 'Matches your current session energy' },
  { id: 'similar', label: 'Similar Songs Radio', desc: 'Sonic & tempo twins of what is playing' },
  { id: 'hidden_gems', label: 'Hidden Gems Radio', desc: 'Underrated tracks you have not heard' },
  { id: 'multilingual', label: 'Multilingual Radio', desc: 'Smart cross-language transitions' },
  { id: 'trending', label: 'Trending Within My Taste', desc: 'Popular tracks aligned with your profile' },
  { id: 'artist_journey', label: 'Artist Journey Radio', desc: 'Evolution of your favorite composers' },
  { id: 'new_discoveries', label: 'Completely New Discoveries', desc: '100% fresh artists & sounds' },
];

export const AiRadioView: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    playTrack,
    radioMode,
    setRadioMode,
    radioBuffer,
    isDiscoveringRadio,
    currentRadioReason,
    tasteProfile,
    familiarityRatio,
    setFamiliarityRatio,
    sendRadioFeedback,
    regenerateRadio,
    resetTasteProfile,
  } = usePlayer();

  const [savedStations, setSavedStations] = useState<RadioStation[]>(() => {
    try {
      const raw = localStorage.getItem('viora_saved_radio_stations');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [stationNameInput, setStationNameInput] = useState('');

  const persistStations = (next: RadioStation[]) => {
    setSavedStations(next);
    try {
      localStorage.setItem('viora_saved_radio_stations', JSON.stringify(next));
    } catch {}
  };

  const handleSaveStation = () => {
    const modeObj = RADIO_MODES.find((m) => m.id === radioMode);
    const name = stationNameInput.trim() || modeObj?.label || 'My AI Radio';
    const newStation: RadioStation = {
      id: `station-${Date.now()}`,
      name,
      mode: radioMode,
      familiarityRatio,
      preferredLanguages: tasteProfile?.primary_languages || ['Tamil', 'English'],
      excludedArtists: [],
      excludedGenres: [],
      createdAt: new Date().toISOString(),
    };
    persistStations([newStation, ...savedStations]);
    setStationNameInput('');
  };

  const handleDeleteStation = (id: string) => {
    persistStations(savedStations.filter((s) => s.id !== id));
  };

  const activeModeInfo = RADIO_MODES.find((m) => m.id === radioMode) || RADIO_MODES[0];
  const predictedNext = radioBuffer[0];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-950/60 via-zinc-950 to-emerald-950/40 border border-white/10 p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-pixel uppercase tracking-wider text-emerald-300">
              <Radio className="w-3 h-3 animate-pulse" />
              <span>Viora AI Radio • Your Taste, Your Frequency</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              {activeModeInfo.label}
            </h1>
            <p className="text-sm text-zinc-400 max-w-xl">
              {activeModeInfo.desc}. Continuous predictive autoplay powered by Gemini &amp; Viora Taste Intelligence.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => regenerateRadio()}
              disabled={isDiscoveringRadio}
              className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-all min-h-[44px] disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isDiscoveringRadio ? 'animate-spin' : ''}`} />
              <span>Regenerate Radio</span>
            </button>

            <button
              onClick={() => resetTasteProfile()}
              className="flex items-center space-x-2 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 border border-white/10 text-xs transition-all min-h-[44px]"
              title="Reset AI Taste Profile"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Taste</span>
            </button>
          </div>
        </div>

        {/* Live Discovery Indicator */}
        {isDiscoveringRadio && (
          <div className="mt-4 flex items-center space-x-2 text-xs text-violet-300 font-medium animate-pulse">
            <Sparkles className="w-4 h-4" />
            <span>Viora AI is discovering your next song...</span>
          </div>
        )}

        {/* Now Playing & Why Recommended */}
        {currentTrack && (
          <div className="mt-6 pt-6 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="flex items-center space-x-4 min-w-0">
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                className="w-16 h-16 rounded-2xl object-cover border border-white/15 shadow-lg flex-shrink-0"
              />
              <div className="min-w-0">
                <span className="text-[10px] font-pixel uppercase tracking-wider text-emerald-400">
                  {isPlaying ? 'Now Playing on Radio' : 'Paused'}
                </span>
                <h3 className="text-base font-bold text-white truncate">{currentTrack.title}</h3>
                <p className="text-xs text-zinc-400 truncate">{currentTrack.artist}</p>
                {currentRadioReason && (
                  <p className="text-[11px] text-violet-300 mt-1 flex items-center space-x-1">
                    <Sparkles className="w-3 h-3 flex-shrink-0" />
                    <span className="truncate">{currentRadioReason}</span>
                  </p>
                )}
              </div>
            </div>

            {predictedNext && (
              <div className="p-3.5 rounded-2xl bg-black/40 border border-white/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-[9px] font-pixel uppercase tracking-wider text-zinc-400">
                    Predicted Next Song
                  </span>
                  <p className="text-sm font-semibold text-white truncate">{predictedNext.track.title}</p>
                  <p className="text-xs text-zinc-400 truncate">
                    {predictedNext.track.artist} • {predictedNext.language}
                  </p>
                </div>
                <button
                  onClick={() => playTrack(predictedNext.track)}
                  className="p-2.5 rounded-xl bg-white/10 hover:bg-white text-white hover:text-black transition-colors flex-shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
                  title="Play predicted next track now"
                >
                  <Play className="w-4 h-4 fill-current" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Taste Profile & Familiarity vs Discovery */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 rounded-2xl bg-zinc-950/70 border border-white/10 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-violet-400" />
              <h2 className="text-sm font-bold text-white">Familiarity vs. Discovery</h2>
            </div>
            <span className="text-xs font-pixel text-zinc-300">
              {Math.round(familiarityRatio * 100)}% Familiar / {Math.round((1 - familiarityRatio) * 100)}% New
            </span>
          </div>
          <input
            type="range"
            min={0.1}
            max={0.95}
            step={0.05}
            value={familiarityRatio}
            onChange={(e) => setFamiliarityRatio(parseFloat(e.target.value))}
            className="w-full accent-white cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-zinc-500">
            <span>More New Discoveries</span>
            <span>Balanced</span>
            <span>More Familiar Favorites</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-zinc-950/70 border border-white/10 space-y-3">
          <div className="flex items-center space-x-2">
            <Globe className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-white">Detected Taste DNA</h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(tasteProfile?.primary_languages || ['Tamil', 'English']).map((lang) => (
              <span
                key={lang}
                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium"
              >
                {lang}
              </span>
            ))}
            {(tasteProfile?.preferred_genres || ['Melody', 'Indie']).slice(0, 3).map((g) => (
              <span
                key={g}
                className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-zinc-300 text-xs"
              >
                {g}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 11 Radio Creation Modes */}
      <div className="space-y-3">
        <div className="flex items-center space-x-2">
          <Compass className="w-4 h-4 text-zinc-400" />
          <h2 className="text-base font-bold text-white">Radio Stations &amp; Modes</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {RADIO_MODES.map((m) => {
            const active = radioMode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => setRadioMode(m.id)}
                className={`text-left p-4 rounded-2xl border transition-all min-h-[44px] ${
                  active
                    ? 'bg-white text-black border-white shadow-lg'
                    : 'bg-zinc-950/60 text-zinc-200 border-white/10 hover:bg-white/5 hover:border-white/20'
                }`}
              >
                <div className="font-bold text-sm">{m.label}</div>
                <div className={`text-xs mt-0.5 ${active ? 'text-zinc-700' : 'text-zinc-400'}`}>
                  {m.desc}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Upcoming AI Recommendations Buffer */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Disc3 className="w-4 h-4 text-violet-400" />
            <h2 className="text-base font-bold text-white">
              Upcoming AI Radio Queue ({radioBuffer.length})
            </h2>
          </div>
        </div>

        {radioBuffer.length === 0 ? (
          <div className="p-8 rounded-2xl bg-zinc-950/50 border border-white/10 text-center text-sm text-zinc-400">
            Play any song or click &ldquo;Regenerate Radio&rdquo; to populate your predictive AI queue.
          </div>
        ) : (
          <div className="space-y-2">
            {radioBuffer.map((rec, idx) => (
              <div
                key={`${rec.track.id}-${idx}`}
                className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-zinc-950/60 border border-white/10 hover:bg-white/[0.04] transition-colors fast-list-item"
              >
                <div
                  onClick={() => playTrack(rec.track)}
                  className="flex items-center space-x-3 min-w-0 flex-1 cursor-pointer"
                >
                  <span className="text-xs font-pixel text-zinc-500 w-5 text-center">{idx + 1}</span>
                  <img
                    src={rec.track.coverUrl}
                    alt={rec.track.title}
                    className="w-11 h-11 rounded-xl object-cover flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <p className="text-sm font-semibold text-white truncate">{rec.track.title}</p>
                      <span className="text-[9px] font-pixel px-1.5 py-0.5 rounded bg-white/10 text-zinc-300">
                        {rec.language}
                      </span>
                      {rec.isDiscovery && (
                        <span className="text-[9px] font-pixel px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300">
                          NEW
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-400 truncate">
                      {rec.track.artist} • <span className="text-zinc-500">{rec.reason}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-1 flex-shrink-0">
                  <button
                    onClick={() => sendRadioFeedback(rec.track, 'like')}
                    className="p-2 rounded-xl text-zinc-400 hover:text-emerald-400 hover:bg-white/10 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Like recommendation"
                  >
                    <ThumbsUp className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => sendRadioFeedback(rec.track, 'dislike')}
                    className="p-2 rounded-xl text-zinc-400 hover:text-rose-400 hover:bg-white/10 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                    title="Not interested"
                  >
                    <ThumbsDown className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Save & Manage Custom Radio Stations */}
      <div className="p-5 rounded-2xl bg-zinc-950/70 border border-white/10 space-y-4">
        <h2 className="text-sm font-bold text-white">Saved Radio Stations</h2>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={stationNameInput}
            onChange={(e) => setStationNameInput(e.target.value)}
            placeholder="Name this station (e.g. Late Night Tamil)..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-white/40 min-h-[44px]"
          />
          <button
            onClick={handleSaveStation}
            className="flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition-colors min-h-[44px]"
          >
            <Bookmark className="w-4 h-4" />
            <span>Save Station</span>
          </button>
        </div>

        {savedStations.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
            {savedStations.map((st) => (
              <div
                key={st.id}
                className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10"
              >
                <button
                  onClick={() => {
                    setRadioMode(st.mode);
                    setFamiliarityRatio(st.familiarityRatio);
                  }}
                  className="text-left min-w-0 flex-1"
                >
                  <p className="text-sm font-semibold text-white truncate">{st.name}</p>
                  <p className="text-[11px] text-zinc-400 capitalize">{st.mode.replace('_', ' ')}</p>
                </button>
                <button
                  onClick={() => handleDeleteStation(st.id)}
                  className="p-2 text-zinc-400 hover:text-rose-400 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
                  title="Delete station"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
