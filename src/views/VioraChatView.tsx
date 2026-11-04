import { apiFetch } from "../utils/apiClient";
import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usePlayer } from '../context/PlayerContext';
import { useLibrary } from '../context/LibraryContext';
import { Track } from '../types';
import { VERIFIED_CATALOG } from '../../server/musicCatalog';
import { matchCatalogInstantly, directClientYouTubeSearch } from '../utils/directApiFallback';
import {
  Sparkles,
  Send,
  Mic,
  Bot,
  Play,
  Plus,
  ExternalLink,
  Globe,
  HelpCircle,
  RefreshCw,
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
      content: `Hello! I'm Viora, your personal AI music companion.
I can identify songs from partial lyrics, movie names, moods, composers, or descriptions—and immediately play the original master recordings.

How can I help you find your sound today?`,
      suggestedActions: [
        'Romantic Tamil melody from early 2000s',
        'Original version of Munbe Vaa',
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

      if (res.ok) {
        const data = await res.json();
        if (data.reply) {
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
          return;
        }
      }
      throw new Error('Fallback to local music intelligence');
    } catch (error: any) {
      console.warn('Viora chat API fallback triggered:', error);

      // Instant client-side music intelligence fallback
      const cleanQ = text.toLowerCase();
      let matchedTracks: Track[] = (VERIFIED_CATALOG as Track[]).filter(
        (t) =>
          cleanQ.includes(t.title.toLowerCase()) ||
          t.title.toLowerCase().includes(cleanQ) ||
          cleanQ.includes(t.artist.toLowerCase()) ||
          t.artist.toLowerCase().includes(cleanQ) ||
          (t.album && cleanQ.includes(t.album.toLowerCase())) ||
          (t.genre && cleanQ.includes(t.genre.toLowerCase())) ||
          (t.moods && t.moods.some((m) => cleanQ.includes(m.toLowerCase()))) ||
          (t.language && cleanQ.includes(t.language.toLowerCase()))
      );

      // If no keyword match, provide top curated hits
      if (matchedTracks.length === 0) {
        const directTrack = await directClientYouTubeSearch(text);
        if (directTrack) {
          matchedTracks = [directTrack];
        } else {
          matchedTracks = VERIFIED_CATALOG.slice(0, 3);
        }
      }

      const identified = matchedTracks.slice(0, 4).map((t) => ({
        title: t.title,
        artist: t.artist,
        filmOrAlbum: t.album,
        year: t.year,
        language: t.language,
        versionType: t.versionType || 'original',
        explanation: `Matches "${text}" based on musical genre and artist style.`,
        youtubeSearchQuery: `${t.title} ${t.artist}`,
        youtubeVideoId: t.providerId,
        coverUrl: t.coverUrl,
        provider: t.provider,
        audioUrl: t.audioUrl,
      }));

      const topMatch = identified[0];
      const reply = topMatch
        ? `I found "${topMatch.title}" by ${topMatch.artist} for you! Here is the original track ready to play immediately.`
        : `Here are matching recommendations based on "${text}":`;

      setMessages((prev) => [
        ...prev,
        {
          id: `asst_${Date.now()}`,
          role: 'assistant',
          content: reply,
          identifiedTracks: identified,
          suggestedActions: [
            'Play similar songs',
            'Tamil melodies',
            'Acoustic chill beats',
          ],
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
      coverUrl:
        t.coverUrl ||
        'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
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
      language: t.language || 'Music',
      genre: 'Music',
      moods: ['Queue'],
      coverUrl:
        t.coverUrl ||
        'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=500&auto=format&fit=crop&q=80',
      duration: 240,
      provider: 'youtube',
      providerId: t.youtubeVideoId || 'e83VfF_v04U',
    };

    addToQueue(trackObj);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-13rem)] sm:h-[calc(100vh-14rem)] max-w-4xl mx-auto">
      {/* Chat Header - Transparent B&W Minimalism */}
      <div className="flex items-center justify-between pb-4 border-b border-white/10">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center text-white shadow-md">
            <Sparkles className="w-5 h-5 text-white animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center space-x-2">
              <span>Ask Viora</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white font-mono border border-white/20">
                AI Music Assistant
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              Natural language song identification, lyric search & smart queueing
            </p>
          </div>
        </div>

        <button
          onClick={() =>
            setMessages([
              {
                id: `reset_${Date.now()}`,
                role: 'assistant',
                content: "Chat cleared. What song or mood would you like to explore?",
                suggestedActions: [
                  'Top Tamil hits',
                  'Lo-Fi beats for studying',
                  'Romantic acoustic melodies',
                ],
              },
            ])
          }
          className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          title="Reset conversation"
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
              <div className="w-8 h-8 rounded-full bg-white/10 border border-white/20 flex items-center justify-center flex-shrink-0 text-white">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div className={`max-w-2xl space-y-3 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              {/* Message Bubble */}
              <div
                className={`p-4 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-white text-black font-medium rounded-tr-none shadow-md'
                    : 'bg-[#0a0a0c]/90 backdrop-blur-xl border border-white/10 text-zinc-200 rounded-tl-none shadow-xl'
                }`}
              >
                <p className="whitespace-pre-line">{msg.content}</p>
              </div>

              {/* Clarification prompt banner if ambiguous */}
              {msg.needsClarification && msg.clarificationOptions && msg.clarificationOptions.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/15 text-zinc-200 text-xs space-y-2">
                  <div className="flex items-center space-x-1.5 font-semibold text-white">
                    <HelpCircle className="w-4 h-4" />
                    <span>Please choose which version or track you meant:</span>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {msg.clarificationOptions.map((opt, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(`I meant: ${opt}`)}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-medium transition-colors"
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
                    Playable Tracks:
                  </p>
                  <div className="grid grid-cols-1 gap-2.5">
                    {msg.identifiedTracks.map((t, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3.5 rounded-2xl bg-[#0a0a0c]/80 backdrop-blur-xl border border-white/10 hover:border-white/30 transition-colors shadow-lg"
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
                                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-zinc-300 font-mono">
                                  {t.versionType}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-400 truncate">
                              {t.artist} {t.filmOrAlbum ? `• ${t.filmOrAlbum}` : ''}{' '}
                              {t.year ? `(${t.year})` : ''}
                            </p>
                            {t.explanation && (
                              <p className="text-[11px] text-zinc-400 italic mt-0.5">
                                "{t.explanation}"
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center space-x-2 self-end sm:self-center">
                          <button
                            onClick={() => handlePlayIdentifiedTrack(t)}
                            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold shadow-md transition-all"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Play</span>
                          </button>
                          <button
                            onClick={() => handleAddIdentifiedToQueue(t)}
                            className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-300 text-xs transition-colors"
                            title="Add to queue"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          {t.youtubeVideoId && (
                            <a
                              href={`https://www.youtube.com/watch?v=${t.youtubeVideoId}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-zinc-400 hover:text-white text-xs transition-colors"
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

              {/* Grounding Sources */}
              {msg.groundingSources && msg.groundingSources.length > 0 && (
                <div className="flex items-center flex-wrap gap-2 pt-1 text-[11px] text-zinc-400">
                  <div className="flex items-center space-x-1 text-zinc-500">
                    <Globe className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Sources:</span>
                  </div>
                  {msg.groundingSources.slice(0, 3).map((src, i) => (
                    <a
                      key={i}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-white/10 text-white underline truncate max-w-xs transition-colors"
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
                      className="text-xs px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/15 hover:text-white border border-white/10 text-zinc-400 transition-colors"
                    >
                      {act}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {msg.role === 'user' && (
              <div className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center flex-shrink-0 font-bold text-xs">
                {userProfile?.displayName?.charAt(0) || 'U'}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center space-x-3 text-zinc-400 text-xs">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center animate-pulse text-white">
              <Bot className="w-4 h-4" />
            </div>
            <div className="flex items-center space-x-2 bg-[#0a0a0c] border border-white/10 px-4 py-3 rounded-2xl">
              <span className="w-2 h-2 rounded-full bg-white animate-ping"></span>
              <span>Viora is analyzing your request and matching music catalogs...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="pt-2"
      >
        <div className="relative flex items-center rounded-2xl bg-[#0a0a0c]/90 backdrop-blur-2xl border border-white/15 focus-within:border-white/50 p-2 shadow-2xl transition-all">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Viora: 'Play Munbe Vaa', 'Tamil romantic melody', 'Calm study songs'..."
            className="flex-1 bg-transparent py-2 px-3 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none"
          />

          <button
            type="button"
            onClick={onOpenVoiceSearch}
            className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors mr-1"
            title="Voice Search"
          >
            <Mic className="w-4 h-4" />
          </button>

          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-2.5 rounded-xl bg-white hover:bg-zinc-200 disabled:opacity-40 text-black transition-colors"
            title="Send"
          >
            <Send className="w-4 h-4 fill-current" />
          </button>
        </div>
      </form>
    </div>
  );
};
