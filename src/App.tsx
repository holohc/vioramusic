import React, { useState, useEffect } from 'react';
import { ViewType } from './types';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LibraryProvider } from './context/LibraryContext';
import { DownloadProvider } from './context/DownloadContext';
import { PlayerProvider } from './context/PlayerContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { PlayerBar } from './components/PlayerBar';
import { FullPlayerModal } from './components/FullPlayerModal';
import { VideoPlayerContainer } from './components/VideoPlayerContainer';
import { VoiceSearchModal } from './components/VoiceSearchModal';
import { LanguageOnboardingModal } from './components/LanguageOnboardingModal';
import { GlobalKeyboardShortcuts } from './components/GlobalKeyboardShortcuts';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';

// Views
import { HomeView } from './views/HomeView';
import { SearchView } from './views/SearchView';
import { AiRadioView } from './views/AiRadioView';
import { VioraChatView } from './views/VioraChatView';
import { DiscoverView } from './views/DiscoverView';
import { MoodsView } from './views/MoodsView';
import { LibraryView } from './views/LibraryView';
import { SleepTimerView } from './views/SleepTimerView';
import { SettingsView } from './views/SettingsView';

function AppContent() {
  const { userProfile } = useAuth();
  const [currentView, setCurrentView] = useState<ViewType>('home');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [voiceSearchOpen, setVoiceSearchOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Shared state for transferring prompt to Viora or Search
  const [vioraInitialPrompt, setVioraInitialPrompt] = useState<string>('');
  const [searchInitialQuery, setSearchInitialQuery] = useState<string>('');

  // 4 Music Languages Configuration
  const [userLanguages, setUserLanguages] = useState<string[]>(() => {
    const saved = localStorage.getItem('viora_user_languages');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // ignore
      }
    }
    return ['Tamil', 'English', 'Hindi', 'Telugu'];
  });

  // Check if onboarding modal should show for new user
  const [languageModalOpen, setLanguageModalOpen] = useState<boolean>(() => {
    return !localStorage.getItem('viora_languages_configured');
  });

  // Sync profile languages from Firestore if user logs in
  useEffect(() => {
    if (userProfile?.secondaryLanguages) {
      const split = userProfile.secondaryLanguages.split(',').map((s) => s.trim()).filter(Boolean);
      if (split.length > 0) {
        setUserLanguages(split.slice(0, 4));
        localStorage.setItem('viora_user_languages', JSON.stringify(split.slice(0, 4)));
        localStorage.setItem('viora_languages_configured', 'true');
      }
    }
  }, [userProfile?.secondaryLanguages]);

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    if (nextTheme === 'light') {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }
  };

  const handleTriggerVioraPrompt = (prompt?: string) => {
    setVioraInitialPrompt(prompt || '');
    setCurrentView('viora');
  };

  const handleVoiceSearchSubmit = (transcript: string) => {
    setVioraInitialPrompt(transcript);
    setCurrentView('viora');
  };

  const handleLanguagesSaved = (langs: string[]) => {
    setUserLanguages(langs);
  };

  return (
    <div className={`min-h-[100dvh] ${theme === 'dark' ? 'bg-[#050507] text-[#f4f4f5]' : 'bg-zinc-50 text-zinc-900'} font-sans flex flex-col selection:bg-white selection:text-black`}>
      {/* Offline Status Network Fallback Indicator */}
      <OfflineIndicator />

      {/* Global Keyboard Shortcut Listener (Spacebar play/pause, Arrow keys next/prev/seek/vol, V voice) */}
      <GlobalKeyboardShortcuts onOpenVoiceSearch={() => setVoiceSearchOpen(true)} />

      {/* Sidebar Navigation */}
      <Sidebar
        currentView={currentView}
        onNavigate={(view) => setCurrentView(view)}
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-[100dvh]">
        {/* Advanced Navbar */}
        <Navbar
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenVoiceSearch={() => setVoiceSearchOpen(true)}
          onNavigate={(view) => setCurrentView(view)}
          onOpenLanguageModal={() => setLanguageModalOpen(true)}
          userLanguages={userLanguages}
        />

        {/* View Router */}
        <main className="flex-1 p-4 sm:p-8 pb-44 sm:pb-36 lg:pb-28 max-w-7xl w-full mx-auto fast-list-item">
          {currentView === 'home' && (
            <HomeView
              onNavigate={(view) => setCurrentView(view)}
              onOpenVoiceSearch={() => setVoiceSearchOpen(true)}
              onTriggerVioraPrompt={handleTriggerVioraPrompt}
            />
          )}

          {currentView === 'search' && (
            <SearchView
              initialQuery={searchInitialQuery}
              onOpenVoiceSearch={() => setVoiceSearchOpen(true)}
              onNavigateToViora={handleTriggerVioraPrompt}
              userLanguages={userLanguages}
            />
          )}

          {currentView === 'radio' && <AiRadioView />}

          {currentView === 'viora' && (
            <VioraChatView
              initialPrompt={vioraInitialPrompt}
              onOpenVoiceSearch={() => setVoiceSearchOpen(true)}
            />
          )}

          {currentView === 'discover' && <DiscoverView />}

          {currentView === 'moods' && (
            <MoodsView onNavigateToViora={handleTriggerVioraPrompt} />
          )}

          {currentView === 'library' && (
            <LibraryView initialTab="playlists" onNavigateToViora={handleTriggerVioraPrompt} />
          )}

          {currentView === 'playlists' && (
            <LibraryView initialTab="playlists" onNavigateToViora={handleTriggerVioraPrompt} />
          )}

          {currentView === 'recently_played' && (
            <LibraryView initialTab="recently_played" onNavigateToViora={handleTriggerVioraPrompt} />
          )}

          {currentView === 'most_played' && (
            <LibraryView initialTab="most_played" onNavigateToViora={handleTriggerVioraPrompt} />
          )}

          {currentView === 'favorites' && (
            <LibraryView initialTab="favorites" onNavigateToViora={handleTriggerVioraPrompt} />
          )}

          {currentView === 'sleep_timer' && <SleepTimerView />}

          {currentView === 'settings' && (
            <SettingsView currentTheme={theme} onToggleTheme={toggleTheme} />
          )}
        </main>
      </div>

      {/* Persistent Bottom Player Bar with AudioSeekBar & VisualEqualizer */}
      <PlayerBar />

      {/* Dedicated Mobile Bottom Navigation (Convenient 1-tap navigation for mobile screens) */}
      <MobileBottomNav currentView={currentView} onNavigate={(view) => setCurrentView(view)} />

      {/* Interactive Video Player Container (Hidden by default, plays audio smoothly) */}
      <VideoPlayerContainer />

      {/* Full-Screen Player Drawer Modal */}
      <FullPlayerModal />

      {/* Voice Search Modal */}
      <VoiceSearchModal
        isOpen={voiceSearchOpen}
        onClose={() => setVoiceSearchOpen(false)}
        onSearchSubmit={handleVoiceSearchSubmit}
      />

      {/* 4 Music Languages Selection Modal */}
      <LanguageOnboardingModal
        isOpen={languageModalOpen}
        onClose={() => setLanguageModalOpen(false)}
        onSaved={handleLanguagesSaved}
        isInitialSetup={!localStorage.getItem('viora_languages_configured')}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LibraryProvider>
        <DownloadProvider>
          <PlayerProvider>
            <AppContent />
          </PlayerProvider>
        </DownloadProvider>
      </LibraryProvider>
    </AuthProvider>
  );
}
