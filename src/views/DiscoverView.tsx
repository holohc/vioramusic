import { apiFetch } from "../utils/apiClient";
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { TrackCard } from '../components/TrackCard';
import { TrackItem } from '../components/TrackItem';
import { VERIFIED_CATALOG } from '../../server/musicCatalog';
import { Track } from '../types';
import { Compass, Sparkles, Sliders, RefreshCw, Radio, Flame, Zap } from 'lucide-react';

export const DiscoverView: React.FC = () => {
  const { userProfile, updateProfile } = useAuth();
  const { playTrack } = usePlayer();

  const [discoveryBias, setDiscoveryBias] = useState(userProfile?.discoveryBalance || 'balanced');
  const [smartRecommendations, setSmartRecommendations] = useState<any[]>([]);
  const [loadingSmart, setLoadingSmart] = useState(false);
  const [soundCloudTracks, setSoundCloudTracks] = useState<Track[]>([]);

  useEffect(() => {
    apiFetch('/api/soundcloud/discover')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.tracks)) {
          setSoundCloudTracks(data.tracks);
        }
      })
      .catch(() => {});
  }, []);

  // Retrospective spotlights
  const rahmanClassics = VERIFIED_CATALOG.filter((t) => t.artist.includes('A.R. Rahman'));
  const loFiSoundscapes = VERIFIED_CATALOG.filter(
    (t) => t.genre.toLowerCase().includes('lo-fi') || t.genre.toLowerCase().includes('ambient')
  );
  const workoutElectronic = VERIFIED_CATALOG.filter(
    (t) => t.moods.includes('Workout') || t.genre.toLowerCase().includes('electronic')
  );

  const fetchSmartRecommendations = async () => {
    setLoadingSmart(true);
    try {
      const res = await apiFetch('/api/viora/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'Deep Discovery & Uncharted Melodies',
          discoveryBalance: discoveryBias,
          primaryLanguage: userProfile?.primaryLanguage || 'Tamil',
          secondaryLanguages: userProfile?.secondaryLanguages || 'English, Hindi',
          favoriteGenres: userProfile?.favoriteGenres,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setSmartRecommendations(data.recommendations || []);
      }
    } catch (e) {
      console.warn('Smart recommendation error:', e);
    } finally {
      setLoadingSmart(false);
    }
  };

  const handleBiasChange = (bias: string) => {
    setDiscoveryBias(bias);
    updateProfile({ discoveryBalance: bias });
  };

  return (
    <div className="space-y-10 max-w-7xl mx-auto pb-24">
      {/* Header with Discovery vs Familiarity Dial */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#121422] to-[#090b12] border border-white/10 shadow-2xl">
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center space-x-2 text-violet-400 text-xs font-semibold uppercase tracking-wider">
            <Compass className="w-4 h-4" />
            <span>Viora Sound Radar</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Curated Discovery & Audio Horizons
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Fine-tune your personal recommendation profile between comfort-familiar hits and unexpected deep-catalog gems.
          </p>
        </div>

        {/* Discovery Balance Control */}
        <div className="p-4 rounded-2xl bg-black/40 border border-white/5 space-y-3 min-w-[280px]">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center space-x-1.5 text-zinc-300 font-medium">
              <Sliders className="w-3.5 h-3.5 text-violet-400" />
              <span>Discovery Bias</span>
            </span>
            <span className="text-violet-400 font-mono font-bold capitalize">{discoveryBias}</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-white/5 text-[11px]">
            {['familiar', 'balanced', 'exploratory'].map((b) => (
              <button
                key={b}
                onClick={() => handleBiasChange(b)}
                className={`py-1.5 rounded-lg capitalize transition-colors ${
                  discoveryBias === b ? 'bg-violet-600 text-white font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {b}
              </button>
            ))}
          </div>

          <button
            onClick={fetchSmartRecommendations}
            disabled={loadingSmart}
            className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl bg-white/5 hover:bg-violet-900/30 text-zinc-300 hover:text-violet-300 border border-white/10 text-xs font-medium transition-all"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingSmart ? 'animate-spin' : ''}`} />
            <span>Generate Smart Curation</span>
          </button>
        </div>
      </div>

      {/* Gemini Smart Recommendations (if generated) */}
      {smartRecommendations.length > 0 && (
        <section className="space-y-4 p-6 rounded-3xl bg-violet-950/20 border border-violet-500/30">
          <div className="flex items-center space-x-2 text-violet-300">
            <Sparkles className="w-5 h-5 text-violet-400" />
            <h2 className="text-lg font-bold">Viora AI Personalized Discovery Picks</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {smartRecommendations.map((rec, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-2xl bg-[#11131e] border border-white/5"
              >
                <div className="truncate pr-2">
                  <h4 className="text-sm font-semibold text-white truncate">{rec.title}</h4>
                  <p className="text-xs text-zinc-400 truncate">{rec.artist} {rec.filmOrAlbum ? `• ${rec.filmOrAlbum}` : ''}</p>
                  <p className="text-[11px] text-violet-300/80 italic mt-0.5 truncate">{rec.reason}</p>
                </div>
                <button
                  onClick={() => {
                    playTrack({
                      id: `rec-${i}`,
                      title: rec.title,
                      artist: rec.artist,
                      album: rec.filmOrAlbum,
                      year: rec.year,
                      language: rec.language || 'Tamil',
                      genre: rec.genre || 'Melody',
                      moods: [rec.mood || 'Discovery'],
                      coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
                      duration: 240,
                      provider: 'youtube',
                      providerId: 'e83VfF_v04U',
                    });
                  }}
                  className="px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors"
                >
                  Play
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Spotlights: Composer Masterpieces */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">A.R. Rahman Melody Retrospective</h2>
            <p className="text-xs text-zinc-400 mt-0.5">Iconic orchestrations and soul-stirring vocal performances.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {rahmanClassics.map((track, i) => (
            <TrackItem key={`rahman-${track.id}-${i}`} track={track} index={i} playlistContext={rahmanClassics} />
          ))}
        </div>
      </section>

      {/* Spotlights: Lo-Fi Study & Ambient Calm */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <Radio className="w-4 h-4 text-cyan-400" />
              <h2 className="text-xl font-bold text-white tracking-tight">Lo-Fi Study & Ambient Calming Waves</h2>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">Continuous peaceful audio streams for studying, reading, or resting.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {loFiSoundscapes.map((track, i) => (
            <TrackCard key={`lofi-${track.id}-${i}`} track={track} playlistContext={loFiSoundscapes} />
          ))}
        </div>
      </section>

      {/* Spotlights: High Energy Workout & Night Drive */}
      <section className="space-y-4">
        <div>
          <div className="flex items-center space-x-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">High Energy & Night Drive Pulses</h2>
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">Rhythmic electronic and synthwave tracks to keep momentum flowing.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {workoutElectronic.map((track, i) => (
            <TrackCard key={`workout-${track.id}-${i}`} track={track} playlistContext={workoutElectronic} />
          ))}
        </div>
      </section>

      {/* SoundCloud Discover Section */}
      {soundCloudTracks.length > 0 && (
        <section className="space-y-4">
          <div>
            <div className="flex items-center space-x-2">
              <Radio className="w-4 h-4 text-orange-400" />
              <h2 className="text-xl font-bold text-white tracking-tight">SoundCloud Discover</h2>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Trending &amp; fresh releases from SoundCloud — play in mini-player, queue, or save to your library.
            </p>
          </div>

          <div className="space-y-2">
            {soundCloudTracks.map((track, idx) => (
              <TrackItem
                key={track.id}
                track={track}
                index={idx}
                playlistContext={soundCloudTracks}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
