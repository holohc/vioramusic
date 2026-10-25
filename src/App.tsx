import React, { useState } from 'react';
import { ViewType } from './types';
import { AuthProvider } from './context/AuthContext';
import { LibraryProvider } from './context/LibraryContext';
import { PlayerProvider } from './context/PlayerContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { PlayerBar } from './components/PlayerBar';
import { FullPlayerModal } from './components/FullPlayerModal';
import { VideoPlayerContainer } from './components/VideoPlayerContainer';
import { VoiceSearchModal } from './components/VoiceSearchModal';

// Views
import { HomeView } from './views/HomeView';
import { SearchView } from './views/SearchView';
import { VioraChatView } from './views/VioraChatView';
import { DiscoverView } from './views/DiscoverView';
import { MoodsView } from './views/MoodsView';
import { LibraryView } from './views/LibraryView';
import { SleepTimerView } from './views/SleepTimerView';
import { SettingsView } from './views/SettingsView';

function AppContent() {
  const [currentView, setCurrentView] = useState<ViewType>('home');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [voiceSearchOpen, setVoiceSearchOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Shared state for transferring prompt to Viora or Search
  const [vioraInitialPrompt, setVioraInitialPrompt] = useState<string>('');
  const [searchInitialQuery, setSearchInitialQuery] = useState<string>('');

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

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-[#08090d] text-[#f1f3f9]' : 'bg-zinc-50 text-zinc-900'} font-sans flex flex-col`}>
      {/* Sidebar Navigation */}
      <Sidebar
        currentView={currentView}
        onNavigate={(view) => setCurrentView(view)}
        isOpenMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Navbar */}
        <Navbar
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenVoiceSearch={() => setVoiceSearchOpen(true)}
          onNavigate={(view) => setCurrentView(view)}
        />

        {/* View Router */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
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
            />
          )}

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

      {/* Persistent Bottom Player Bar */}
      <PlayerBar />

      {/* Interactive Video Player Container (Minimized Bar, Theater, or Fullscreen) */}
      <VideoPlayerContainer />

      {/* Full-Screen Player Drawer Modal */}
      <FullPlayerModal />

      {/* Voice Search Modal */}
      <VoiceSearchModal
        isOpen={voiceSearchOpen}
        onClose={() => setVoiceSearchOpen(false)}
        onSearchSubmit={handleVoiceSearchSubmit}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LibraryProvider>
        <PlayerProvider>
          <AppContent />
        </PlayerProvider>
      </LibraryProvider>
    </AuthProvider>
  );
}
