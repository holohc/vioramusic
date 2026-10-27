import { apiFetch } from "../utils/apiClient";
import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { Track } from '../types';
import {
  Sparkles,
  Send,
  Mic,
  Bot,
  User as UserIcon,
  Play,
  Plus,
  Heart,
  ExternalLink,
  Globe,
  HelpCircle,
  RefreshCw,
  Radio,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  identifiedTracks?: Array<{
    title: string;
    artist: string;
    filmOrAlbum?: string;
    year?: string;
    language?: string;
    versionType?: string;
    explanation?: string;
    youtubeSearchQuery: string;
    youtubeVideoId?: string;
    coverUrl?: string;
    provider?: string;
    audioUrl?: string;
  }>;
  groundingSources?: Array<{ title: string; url: string }>;
  needsClarification?: boolean;
  clarificationOptions?: string[];
  suggestedActions?: string[];
}

interface VioraChatViewProps {
  initialPrompt?: string;
  onOpenVoiceSearch: () => void;
}

export const VioraChatView: React.FC<VioraChatViewProps> = ({ initialPrompt, onOpenVoiceSearch }) => {
  const { userProfile } = useAuth();
  const { playTrack, addToQueue } = usePlayer();
  const { toggleFavorite, isFavorite, addRecentSearch } = useLibrary();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content: `Hello! I'm Viora, your intelligent personal music companion powered by Gemini.
I specialize in finding songs through natural conversation—whether you remember a partial lyric, an approximate year, composer, singer, or a specific version like an original master recording instead of a cover.

How can I help you find your sound today?`,
      suggestedActions: [
        'Emotional Tamil melody from early 2000s (female singer)',
        'Original version of Munbe Vaa, not a cover',
        'Study playlist with rainy lofi beats',
        'Songs matching midnight drive',
      ],
    },
  ]);

  const [input, setInput] = useState(initialPrompt || '');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      handleSend(initialPrompt);
    }
  }, [initialPrompt]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || loading) return;

    const userMsgId = `usr_${Date.now()}`;
    const newMessages: ChatMessage[] = [
      ...messages,
      { id: userMsgId, role: 'user', content: text },
    ];

    setMessages(newMessages);
    setInput('');
    setLoading(true);

    addRecentSearch(text, 'Viora AI Chat');

    try {
      // Map messages for Gemini API
      const apiPayload = newMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await apiFetch('/api/viora/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiPayload,
          userContext: {
            primaryLanguage: userProfile?.primaryLanguage,
            secondaryLanguages: userProfile?.secondaryLanguages,
            favoriteGenres: userProfile?.favoriteGenres,
            favoriteArtists: userProfile?.favoriteArtists,
          },
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const data = await res.json();

      const assistantMsg: ChatMessage = {
        id: `asst_${Date.now()}`,
        role: 'assistant',
        content: data.reply,
        identifiedTracks: data.identifiedTracks,
        groundingSources: data.groundingSources,
        needsClarification: data.needsClarification,
        clarificationOptions: data.clarificationOptions,
        suggestedActions: data.suggestedActions,
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (error: any) {
      console.error('Viora chat response error:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          content:
            'I encountered a temporary connection issue while querying music intelligence. Please verify your connection or try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handlePlayIdentifiedTrack = (t: any) => {
    const trackObj: Track = {
      id: t.youtubeVideoId ? `yt-${t.youtubeVideoId}` : `tr-${Date.now()}`,
      title: t.title,
      artist: t.artist,
      album: t.filmOrAlbum,
      year: t.year,
      language: t.language || userProfile?.primaryLanguage || 'Tamil',
      genre: 'Music',
      moods: ['Viora Match'],
      coverUrl: t.coverUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
      duration: 240,
      provider: t.provider === 'licensed_audio' ? 'licensed_audio' : 'youtube',
      providerId: t.youtubeVideoId || 'e83VfF_v04U',
      audioUrl: t.audioUrl,
      versionType: t.versionType as any,
    };

    playTrack(trackObj);
  };

  const handleAddIdentifiedToQueue = (t: any) => {
    const trackObj: Track = {
      id: t.youtubeVideoId ? `yt-${t.youtubeVideoId}` : `tr-${Date.now()}`,
      title: t.title,
      artist: t.artist,
      album: t.filmOrAlbum,
      year: t.year,
      language: t.language || 'Tamil',
      genre: 'Music',
      moods: ['Viora Match'],
      coverUrl: t.coverUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
      duration: 240,
      provider: t.provider === 'licensed_audio' ? 'licensed_audio' : 'youtube',
      providerId: t.youtubeVideoId || 'e83VfF_v04U',
      audioUrl: t.audioUrl,
      versionType: t.versionType as any,
    };
    addToQueue(trackObj);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] max-w-5xl mx-auto pb-4">
      {/* Header bar */}
      <div className="flex items-center justify-between pb-4 border-b border-white/5">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 to-cyan-400 p-0.5 flex items-center justify-center shadow-lg shadow-violet-900/40">
            <div className="w-full h-full bg-[#0d0f17] rounded-[14px] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-violet-400" />
            </div>
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
              <span>Viora Music Intelligence</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30 font-mono">
                Crafted by Viora Industries • Acoustic AI
              </span>
            </h1>
            <p className="text-xs text-zinc-400">
              Natural language song identification, version disambiguation, and explainable recommendations.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setMessages([
              {
                id: 'new-session',
                role: 'assistant',
                content: 'Refreshed! Tell Viora what song, lyrics, mood, or artist you want to discover.',
              },
            ]);
          }}
          className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
          title="Clear & restart conversation"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 overflow-y-auto py-6 space-y-6 pr-2">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start space-x-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.role === 'assistant' && (
              <div className="w-8 h-8 rounded-full bg-violet-600/30 border border-violet-500/30 flex items-center justify-center flex-shrink-0 text-violet-300">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div className={`max-w-2xl space-y-3 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              {/* Message Bubble */}
              <div
                className={`p-4 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-violet-600 text-white rounded-tr-none shadow-md'
                    : 'bg-[#12141e] border border-white/10 text-zinc-200 rounded-tl-none shadow-xl'
                }`}
              >
                <p className="whitespace-pre-line">{msg.content}</p>
              </div>

              {/* Clarification prompt banner if ambiguous */}
              {msg.needsClarification && msg.clarificationOptions && msg.clarificationOptions.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs space-y-2">
                  <div className="flex items-center space-x-1.5 font-semibold">
                    <HelpCircle className="w-4 h-4" />
                    <span>Please choose which version or track you meant:</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {msg.clarificationOptions.map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(`I meant: ${opt}`)}
                        className="px-3 py-1.5 rounded-xl bg-amber-950/60 hover:bg-amber-900 border border-amber-500/40 text-amber-100 text-xs font-medium transition-colors"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Identified / Recommended Track Cards */}
              {msg.identifiedTracks && msg.identifiedTracks.length > 0 && (
                <div className="space-y-2.5 pt-1 w-full">
                  <p className="text-xs uppercase tracking-wider font-semibold text-zinc-400">
                    Identified Matches:
                  </p>
                  <div className="grid grid-cols-1 gap-2.5">
                    {msg.identifiedTracks.map((t, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3.5 rounded-2xl bg-[#161824] border border-violet-500/20 hover:border-violet-500/40 transition-colors shadow-lg"
                      >
                        <div className="flex items-center space-x-3 truncate mb-2 sm:mb-0">
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-zinc-900 flex-shrink-0">
                            <img
                              src={
                                t.coverUrl ||
                                'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80'
                              }
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="truncate">
                            <div className="flex items-center space-x-2">
                              <h4 className="text-sm font-bold text-white truncate">{t.title}</h4>
                              {t.versionType && (
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 font-mono">
                                  {t.versionType}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-400 truncate">
                              {t.artist} {t.filmOrAlbum ? `• ${t.filmOrAlbum}` : ''}{' '}
                              {t.year ? `(${t.year})` : ''}
                            </p>
                            {t.explanation && (
                              <p className="text-[11px] text-violet-300/80 italic mt-0.5">
                                "{t.explanation}"
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center space-x-2 self-end sm:self-center">
                          <button
                            onClick={() => handlePlayIdentifiedTrack(t)}
                            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold shadow-md shadow-violet-900/40 transition-all"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Play</span>
                          </button>
                          <button
                            onClick={() => handleAddIdentifiedToQueue(t)}
                            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs transition-colors"
                            title="Add to queue"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          {t.youtubeVideoId && (
                            <a
                              href={`https://www.youtube.com/watch?v=${t.youtubeVideoId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white text-xs transition-colors"
                              title="Open YouTube"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Grounding Sources / Citations */}
              {msg.groundingSources && msg.groundingSources.length > 0 && (
                <div className="flex items-center flex-wrap gap-2 pt-1 text-[11px] text-zinc-400">
                  <div className="flex items-center space-x-1 text-zinc-500">
                    <Globe className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Search Grounding Sources:</span>
                  </div>
                  {msg.groundingSources.slice(0, 3).map((src, i) => (
                    <a
                      key={i}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 text-cyan-300 underline truncate max-w-xs transition-colors"
                    >
                      {src.title}
                    </a>
                  ))}
                </div>
              )}

              {/* Suggested Follow-ups */}
              {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {msg.suggestedActions.map((act, i) => (
                    <button
                      key={i}
                      onClick={() => handleSend(act)}
                      className="text-xs px-3 py-1 rounded-xl bg-white/[0.04] hover:bg-violet-950/40 hover:text-violet-300 border border-white/5 text-zinc-400 transition-colors"
                    >
                      {act}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-violet-600 flex items-center justify-center flex-shrink-0 text-white font-bold text-xs">
                {userProfile?.displayName?.charAt(0) || 'U'}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center space-x-3 text-zinc-400 text-xs">
            <div className="w-8 h-8 rounded-full bg-violet-600/30 flex items-center justify-center animate-pulse text-violet-400">
              <Bot className="w-4 h-4" />
            </div>
            <div className="flex items-center space-x-2 bg-[#12141e] border border-white/10 px-4 py-3 rounded-2xl">
              <span className="w-2 h-2 rounded-full bg-violet-400 animate-ping"></span>
              <span>Viora is researching song catalogs with Google Search grounding...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <div className="pt-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="relative flex items-center rounded-2xl bg-[#10121c] border border-white/10 focus-within:border-violet-500/50 shadow-2xl p-2 transition-colors"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe any song: era, language, lyrics, singer gender, or mood..."
            disabled={loading}
            className="flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder:text-zinc-500 outline-none"
          />

          <button
            type="button"
            onClick={onOpenVoiceSearch}
            className="p-2.5 rounded-xl text-zinc-400 hover:text-violet-300 hover:bg-white/5 transition-colors mr-1"
            title="Voice input"
          >
            <Mic className="w-4 h-4" />
          </button>

          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white transition-all shadow-md shadow-violet-900/40"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
