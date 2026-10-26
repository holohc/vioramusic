import React, { useState, useEffect } from 'react';
import { Globe, Check, Sparkles, X, Languages } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export interface LanguageOption {
  id: string;
  name: string;
  nativeName: string;
  popularGenre: string;
  flagEmoji: string;
}

export const AVAILABLE_LANGUAGES: LanguageOption[] = [
  { id: 'Tamil', name: 'Tamil', nativeName: 'தமிழ்', popularGenre: 'Anirudh & Rahman Hits', flagEmoji: '🎵' },
  { id: 'English', name: 'English', nativeName: 'Global', popularGenre: 'Pop, Hip-Hop & Synth', flagEmoji: '🌐' },
  { id: 'Hindi', name: 'Hindi', nativeName: 'हिंदी', popularGenre: 'Bollywood Melodies & Indie', flagEmoji: '✨' },
  { id: 'Telugu', name: 'Telugu', nativeName: 'తెలుగు', popularGenre: 'Tollywood Beats & Melody', flagEmoji: '🔥' },
  { id: 'Malayalam', name: 'Malayalam', nativeName: 'മലയാളം', popularGenre: 'Sufi, Folk & Acoustic', flagEmoji: '🌿' },
  { id: 'Punjabi', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', popularGenre: 'Bhangra & Urban Hip-Hop', flagEmoji: '⚡' },
  { id: 'Kannada', name: 'Kannada', nativeName: 'ಕನ್ನಡ', popularGenre: 'Coastal Melodies & Rock', flagEmoji: '🌊' },
  { id: 'Spanish', name: 'Spanish', nativeName: 'Español', popularGenre: 'Reggaeton & Latin Beats', flagEmoji: '💃' },
  { id: 'Korean', name: 'Korean', nativeName: '한국어', popularGenre: 'K-Pop & Emotional Ballads', flagEmoji: '🌸' },
  { id: 'Japanese', name: 'Japanese', nativeName: '日本語', popularGenre: 'J-Rock, City Pop & Anime', flagEmoji: '⛩️' },
  { id: 'French', name: 'French', nativeName: 'Français', popularGenre: 'Chanson & Electro Pop', flagEmoji: '🥐' },
  { id: 'Arabic', name: 'Arabic', nativeName: 'العربية', popularGenre: 'Mahraganat & Tarab', flagEmoji: '🌙' },
];

interface LanguageOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (languages: string[]) => void;
  isInitialSetup?: boolean;
}

export const LanguageOnboardingModal: React.FC<LanguageOnboardingModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  isInitialSetup = false,
}) => {
  const { userProfile, updateProfile } = useAuth();

  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(() => {
    const saved = localStorage.getItem('viora_user_languages');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // ignore
      }
    }
    if (userProfile?.secondaryLanguages) {
      const split = userProfile.secondaryLanguages.split(',').map((s) => s.trim()).filter(Boolean);
      if (split.length > 0) return split.slice(0, 4);
    }
    return ['Tamil', 'English', 'Hindi', 'Telugu'];
  });

  const toggleLanguage = (langId: string) => {
    if (selectedLanguages.includes(langId)) {
      // Don't let user deselect below 1
      if (selectedLanguages.length > 1) {
        setSelectedLanguages(selectedLanguages.filter((l) => l !== langId));
      }
    } else {
      if (selectedLanguages.length < 4) {
        setSelectedLanguages([...selectedLanguages, langId]);
      } else {
        // Replace the last one if already 4
        setSelectedLanguages([...selectedLanguages.slice(1), langId]);
      }
    }
  };

  const handleSave = async () => {
    const list = selectedLanguages.length === 4 ? selectedLanguages : selectedLanguages.concat(['Tamil', 'English', 'Hindi', 'Telugu']).slice(0, 4);
    localStorage.setItem('viora_user_languages', JSON.stringify(list));
    localStorage.setItem('viora_languages_configured', 'true');
    localStorage.setItem('viora_recent_language', list[0]);

    try {
      await updateProfile({
        primaryLanguage: list[0],
        secondaryLanguages: list.join(', '),
      });
    } catch (e) {
      console.warn('Failed to save profile languages in Firebase:', e);
    }

    if (onSaved) onSaved(list);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-[#0c0e18] border border-white/10 rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 text-zinc-200">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <div className="p-2 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30">
                <Languages className="w-5 h-5" />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                Pick Your 4 Music Languages
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-400">
              Viora adapts your search list, recommended songs, and smart autoplay to these 4 languages.
            </p>
          </div>

          {!isInitialSetup && (
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* English Interface Notice */}
        <div className="flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-violet-950/40 border border-violet-500/20 text-xs text-violet-300">
          <Globe className="w-4 h-4 text-violet-400 flex-shrink-0" />
          <span>
            <strong>Note:</strong> App interface stays in English. Your selected 4 languages purely power music discovery, song resolution & autoplay.
          </span>
        </div>

        {/* Counter Badge */}
        <div className="flex items-center justify-between text-xs font-medium">
          <span className="text-zinc-400">
            Selected Languages:{' '}
            <span className="text-white font-bold">{selectedLanguages.join(', ')}</span>
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-full font-mono font-semibold ${
              selectedLanguages.length === 4
                ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-500/30'
                : 'bg-violet-950/80 text-violet-300 border border-violet-500/30'
            }`}
          >
            {selectedLanguages.length} / 4 Selected
          </span>
        </div>

        {/* Languages Selection Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto pr-1">
          {AVAILABLE_LANGUAGES.map((lang) => {
            const isSelected = selectedLanguages.includes(lang.id);
            return (
              <button
                key={lang.id}
                type="button"
                onClick={() => toggleLanguage(lang.id)}
                className={`relative p-3 rounded-2xl text-left border transition-all ${
                  isSelected
                    ? 'bg-gradient-to-br from-violet-600/30 to-indigo-600/30 border-violet-400 text-white shadow-lg shadow-violet-950/50'
                    : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/5 text-zinc-300 hover:border-white/10'
                }`}
              >
                <div className="flex items-start justify-between mb-1">
                  <span className="text-lg">{lang.flagEmoji}</span>
                  <div
                    className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${
                      isSelected ? 'bg-violet-500 text-white' : 'border border-white/20'
                    }`}
                  >
                    {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
                </div>
                <p className="text-sm font-bold truncate text-white">{lang.name}</p>
                <p className="text-xs text-violet-300 font-medium truncate">{lang.nativeName}</p>
                <p className="text-[10px] text-zinc-500 truncate mt-1">{lang.popularGenre}</p>
              </button>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs">
          <p className="text-zinc-500 text-[11px]">
            You can change your 4 languages anytime from the Navbar or Settings.
          </p>
          <button
            onClick={handleSave}
            disabled={selectedLanguages.length === 0}
            className="flex items-center space-x-1.5 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold shadow-lg shadow-violet-950/50 transition-all disabled:opacity-40"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Save Preferences</span>
          </button>
        </div>
      </div>
    </div>
  );
};
