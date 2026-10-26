import React, { useState, useEffect, useMemo } from 'react';
import { Sliders, Sparkles, Volume2, RotateCcw, X, Check } from 'lucide-react';
import { Track } from '../types';

export interface EQBand {
  freq: string;
  label: string;
  gain: number; // -12 to +12 dB
}

export type EQPreset =
  | 'auto'
  | 'bass_boost'
  | 'vocal_clarity'
  | 'electronic_edm'
  | 'acoustic_warmth'
  | 'lofi_vintage'
  | 'classical'
  | 'custom';

interface VisualEqualizerProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  compact?: boolean;
}

export const GENRE_PRESETS: Record<string, { label: string; bands: number[]; description: string }> = {
  auto: {
    label: 'Gemini Auto Genre',
    bands: [0, 0, 0, 0, 0],
    description: 'Dynamic profile dynamically configured by Gemini for this specific song & genre',
  },
  bass_boost: {
    label: 'Deep Bass Booster',
    bands: [7, 5, 1, 0, -1],
    description: 'Pumped sub-bass and kick drums for energetic listening',
  },
  vocal_clarity: {
    label: 'Vocal Presence',
    bands: [-2, 1, 5, 4, 2],
    description: 'Brings voices, poetry, and acoustic lyrics forward with crisp focus',
  },
  electronic_edm: {
    label: 'Club / Electronic',
    bands: [6, 4, -1, 3, 6],
    description: 'Punchy low-end and sparkling highs for EDM & synth tracks',
  },
  acoustic_warmth: {
    label: 'Acoustic & Melody',
    bands: [2, 3, 4, 2, 1],
    description: 'Organic warmth for Carnatic, classical, unplugged, and film melodies',
  },
  lofi_vintage: {
    label: 'Lo-Fi Chillout',
    bands: [4, 3, 1, -2, -4],
    description: 'Warm vinyl texture with rolled-off treble for relaxed focus',
  },
  classical: {
    label: 'Concert Hall',
    bands: [3, 2, 2, 3, 4],
    description: 'Expansive dynamic acoustics for orchestral and ambient soundscapes',
  },
  custom: {
    label: 'Custom Tuning',
    bands: [0, 0, 0, 0, 0],
    description: 'Fine-tune each frequency band to your personal acoustic preference',
  },
};

export const VisualEqualizer: React.FC<VisualEqualizerProps> = ({ currentTrack, isPlaying, compact = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<EQPreset>(() => {
    return (localStorage.getItem('viora_eq_preset') as EQPreset) || 'auto';
  });

  const [customBands, setCustomBands] = useState<number[]>(() => {
    const saved = localStorage.getItem('viora_eq_custom');
    return saved ? JSON.parse(saved) : [0, 0, 0, 0, 0];
  });

  // Animated bar heights state
  const [animatedHeights, setAnimatedHeights] = useState<number[]>([40, 60, 50, 70, 45, 80, 55, 65]);

  // Determine active genre profile
  const detectedGenre = useMemo(() => {
    if (!currentTrack) return 'Music';
    const text = `${currentTrack.genre} ${currentTrack.language} ${currentTrack.title} ${currentTrack.moods.join(' ')}`.toLowerCase();
    if (text.includes('electronic') || text.includes('edm') || text.includes('dance') || text.includes('synth')) return 'EDM';
    if (text.includes('rock') || text.includes('metal')) return 'Rock';
    if (text.includes('hip hop') || text.includes('rap') || text.includes('trap')) return 'Hip-Hop';
    if (text.includes('melody') || text.includes('carnatic') || text.includes('film') || text.includes('tamil') || text.includes('telugu') || text.includes('acoustic')) return 'Melody & Film';
    if (text.includes('lofi') || text.includes('lo-fi') || text.includes('chill') || text.includes('calm')) return 'Lo-Fi';
    if (text.includes('classical') || text.includes('instrumental')) return 'Classical';
    return 'Pop';
  }, [currentTrack]);

  // Compute effective gains for the 5 bands
  const effectiveGains = useMemo(() => {
    if (selectedPreset === 'custom') {
      return customBands;
    }
    if (selectedPreset === 'auto') {
      switch (detectedGenre) {
        case 'EDM':
          return [6, 4, -1, 3, 5];
        case 'Rock':
          return [3, 4, 3, 5, 2];
        case 'Hip-Hop':
          return [7, 5, 0, 2, 4];
        case 'Melody & Film':
          return [2, 3, 5, 3, 2];
        case 'Lo-Fi':
          return [4, 3, 1, -2, -3];
        case 'Classical':
          return [2, 2, 3, 3, 4];
        default:
          return [3, 2, 3, 3, 3];
      }
    }
    return GENRE_PRESETS[selectedPreset]?.bands || [0, 0, 0, 0, 0];
  }, [selectedPreset, customBands, detectedGenre]);

  // Frequency animation loop when playing
  useEffect(() => {
    if (!isPlaying) {
      setAnimatedHeights([20, 25, 20, 30, 25, 20, 25, 20]);
      return;
    }

    const interval = setInterval(() => {
      setAnimatedHeights((_prev) => {
        return [0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
          const bandIndex = Math.min(4, Math.floor(idx * (5 / 8)));
          const gainBonus = effectiveGains[bandIndex] * 2.5;
          const baseline = 35 + gainBonus;
          const variance = 15 + Math.random() * 50;
          return Math.max(12, Math.min(96, baseline + variance * (Math.random() > 0.3 ? 1 : 0.4)));
        });
      });
    }, 120);

    return () => clearInterval(interval);
  }, [isPlaying, effectiveGains]);

  const handleBandChange = (index: number, val: number) => {
    const updated = [...customBands];
    updated[index] = val;
    setCustomBands(updated);
    setSelectedPreset('custom');
    localStorage.setItem('viora_eq_preset', 'custom');
    localStorage.setItem('viora_eq_custom', JSON.stringify(updated));
  };

  const selectPreset = (preset: EQPreset) => {
    setSelectedPreset(preset);
    localStorage.setItem('viora_eq_preset', preset);
  };

  const resetEQ = () => {
    setCustomBands([0, 0, 0, 0, 0]);
    setSelectedPreset('auto');
    localStorage.setItem('viora_eq_preset', 'auto');
    localStorage.setItem('viora_eq_custom', JSON.stringify([0, 0, 0, 0, 0]));
  };

  const FREQ_LABELS = [
    { freq: '60 Hz', label: 'Sub' },
    { freq: '250 Hz', label: 'Bass' },
    { freq: '1 kHz', label: 'Mid' },
    { freq: '4 kHz', label: 'Presence' },
    { freq: '14 kHz', label: 'Air' },
  ];

  return (
    <>
      {/* Equalizer Trigger Pill / Animated Waveform in Player Bar */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={`group relative flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl border transition-all ${
          isOpen
            ? 'bg-violet-950/70 border-violet-500/50 text-violet-300 shadow-lg shadow-violet-900/30'
            : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/5 text-zinc-300 hover:border-violet-500/30'
        }`}
        title={`Viora Interactive EQ (${selectedPreset === 'auto' ? `Auto: ${detectedGenre}` : GENRE_PRESETS[selectedPreset]?.label})`}
      >
        {/* Animated Visualizer Bars */}
        <div className="flex items-end space-x-0.5 h-4 w-6 sm:w-8 justify-center overflow-hidden">
          {animatedHeights.slice(0, compact ? 4 : 8).map((h, i) => (
            <span
              key={i}
              className={`w-0.5 sm:w-1 rounded-full transition-all duration-150 ${
                isPlaying
                  ? 'bg-gradient-to-t from-violet-500 via-cyan-400 to-emerald-300'
                  : 'bg-zinc-600'
              }`}
              style={{
                height: `${h}%`,
                opacity: isPlaying ? 0.9 : 0.4,
              }}
            />
          ))}
        </div>

        <span className="hidden sm:inline-block text-[11px] font-mono tracking-tight text-zinc-400 group-hover:text-white transition-colors">
          EQ
        </span>

        {selectedPreset === 'auto' && (
          <span className="hidden md:inline-flex items-center text-[9px] px-1.5 py-0.2 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30 font-medium">
            {detectedGenre}
          </span>
        )}
      </button>

      {/* Interactive Modal / Popover */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-[#0e101a] border border-white/10 rounded-3xl shadow-2xl p-6 sm:p-7 space-y-6 text-zinc-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-violet-900/40">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center space-x-2">
                    <span>Interactive Visual Equalizer</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-950 text-violet-300 border border-violet-500/30 font-mono">
                      Gemini Adaptive
                    </span>
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Active Song Genre:{' '}
                    <span className="text-cyan-300 font-semibold">{detectedGenre}</span> •{' '}
                    {currentTrack?.title || 'Audio Stream'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Live Frequency Spectrum Visualization */}
            <div className="p-4 rounded-2xl bg-[#08090e] border border-white/5 space-y-2">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  Live Response Spectrum
                </span>
                <span className="text-[11px] text-violet-400 font-medium flex items-center space-x-1">
                  <Sparkles className="w-3 h-3" />
                  <span>
                    {selectedPreset === 'auto'
                      ? `Gemini AI: ${detectedGenre} Tuning`
                      : GENRE_PRESETS[selectedPreset]?.label}
                  </span>
                </span>
              </div>

              {/* 12-bar animated graphic visualizer */}
              <div className="h-24 w-full flex items-end justify-between px-2 pt-2 gap-1.5 bg-[#0b0d14] rounded-xl border border-white/5 overflow-hidden">
                {animatedHeights.concat([50, 65, 45, 60]).map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col justify-end items-center h-full">
                    <div
                      className={`w-full rounded-t transition-all duration-150 ${
                        isPlaying
                          ? 'bg-gradient-to-t from-violet-600 via-cyan-400 to-emerald-400'
                          : 'bg-zinc-700'
                      }`}
                      style={{
                        height: `${h}%`,
                        opacity: isPlaying ? 0.95 : 0.35,
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Presets Grid */}
            <div className="space-y-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Acoustic Presets:
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(GENRE_PRESETS) as EQPreset[]).map((key) => {
                  const preset = GENRE_PRESETS[key];
                  const isSelected = selectedPreset === key;
                  return (
                    <button
                      key={key}
                      onClick={() => selectPreset(key)}
                      className={`px-3 py-2 rounded-xl text-xs text-left transition-all border ${
                        isSelected
                          ? 'bg-violet-600/30 border-violet-500 text-white shadow-md shadow-violet-950/40 font-semibold'
                          : 'bg-white/[0.03] border-white/5 text-zinc-400 hover:text-white hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="truncate">{preset.label}</span>
                        {isSelected && <Check className="w-3 h-3 text-cyan-400 flex-shrink-0" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5-Band Interactive Gain Sliders */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Frequency Band Adjustment (+/- 12 dB):
                </span>
                <button
                  onClick={resetEQ}
                  className="flex items-center space-x-1 text-[11px] text-zinc-400 hover:text-cyan-400 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset to Auto</span>
                </button>
              </div>

              <div className="grid grid-cols-5 gap-3 p-4 rounded-2xl bg-[#08090e] border border-white/5">
                {FREQ_LABELS.map((item, idx) => {
                  const gain = effectiveGains[idx] || 0;
                  return (
                    <div key={item.freq} className="flex flex-col items-center space-y-2">
                      <span className="text-[11px] font-mono font-semibold text-white">
                        {gain > 0 ? `+${gain}` : gain} dB
                      </span>
                      {/* Vertical Slider */}
                      <div className="h-28 flex items-center justify-center py-1">
                        <input
                          type="range"
                          min={-12}
                          max={12}
                          step={1}
                          value={gain}
                          onChange={(e) => handleBandChange(idx, parseInt(e.target.value, 10))}
                          className="h-24 w-1.5 appearance-none bg-zinc-800 rounded-lg cursor-pointer accent-violet-400"
                          style={{
                            writingMode: 'vertical-lr',
                            direction: 'rtl',
                          }}
                        />
                      </div>
                      <div className="text-center">
                        <p className="text-[11px] font-bold text-zinc-300">{item.label}</p>
                        <p className="text-[9px] font-mono text-zinc-500">{item.freq}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs text-zinc-400">
              <p className="text-[11px] text-zinc-500">
                Adjustments apply in real-time across both YouTube & Audio streams.
              </p>
              <button
                onClick={() => setIsOpen(false)}
                className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold transition-all shadow-lg shadow-violet-900/40"
              >
                Apply & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
