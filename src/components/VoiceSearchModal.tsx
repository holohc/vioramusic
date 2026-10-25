import React, { useEffect, useState, useRef } from 'react';
import { Mic, MicOff, X, ArrowRight, Sparkles, RefreshCw } from 'lucide-react';

interface VoiceSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSearchSubmit: (transcript: string) => void;
}

export const VoiceSearchModal: React.FC<VoiceSearchModalProps> = ({ isOpen, onClose, onSearchSubmit }) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isSupported, setIsSupported] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      setErrorMessage(null);
    };

    recognition.onresult = (event: any) => {
      let current = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        current += event.results[i][0].transcript;
      }
      setTranscript(current);
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition error:', event.error);
      setIsListening(false);
      if (event.error === 'not-allowed') {
        setErrorMessage('Microphone access was denied. Please allow microphone permissions in your browser.');
      } else if (event.error === 'no-speech') {
        setErrorMessage('No speech was detected. Please try speaking again.');
      } else {
        setErrorMessage(`Voice input error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    if (isOpen && isSupported && recognitionRef.current) {
      setTranscript('');
      setErrorMessage(null);
      try {
        recognitionRef.current.start();
      } catch (e) {
        // already started
      }
    } else if (!isOpen && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
    }
  }, [isOpen, isSupported]);

  if (!isOpen) return null;

  const handleRestart = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
        setTranscript('');
        setErrorMessage(null);
        setTimeout(() => recognitionRef.current.start(), 150);
      } catch (e) {
        // ignore
      }
    }
  };

  const handleDone = () => {
    if (transcript.trim()) {
      onSearchSubmit(transcript.trim());
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#0f1118] border border-violet-500/20 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-violet-950/40 text-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center justify-center space-x-2 text-violet-400 text-xs font-semibold uppercase tracking-wider mb-3">
          <Sparkles className="w-4 h-4 animate-spin" style={{ animationDuration: '4s' }} />
          <span>Viora Voice Discovery</span>
        </div>

        <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">
          {isListening ? 'Listening to your voice...' : 'Speak your musical request'}
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400 max-w-sm mx-auto mb-6">
          Describe a song, lyric fragment, mood, artist, or era in Tamil, English, Hindi, or any language.
        </p>

        {/* Pulse / Waveform Orbit Animation */}
        <div className="relative flex items-center justify-center my-6">
          <div
            className={`w-28 h-28 rounded-full flex items-center justify-center transition-all duration-500 ${
              isListening
                ? 'bg-gradient-to-tr from-violet-600 to-cyan-500 shadow-lg shadow-violet-500/50 scale-105'
                : 'bg-zinc-800'
            }`}
          >
            {isListening && (
              <span className="absolute inset-0 rounded-full border border-violet-400/40 animate-ping opacity-75"></span>
            )}
            {isListening ? (
              <Mic className="w-10 h-10 text-white animate-pulse" />
            ) : (
              <MicOff className="w-10 h-10 text-zinc-400" />
            )}
          </div>
        </div>

        {/* Transcript Box & Editable input */}
        <div className="min-h-24 p-4 rounded-2xl bg-black/40 border border-white/5 text-left mb-6">
          <label className="text-[11px] text-zinc-500 block mb-1">Recognized request:</label>
          <input
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder={isListening ? 'Speak now...' : 'Or type your request here directly'}
            className="w-full bg-transparent text-white text-base font-medium outline-none placeholder:text-zinc-600"
          />
        </div>

        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs text-left">
            {errorMessage}
          </div>
        )}

        {!isSupported && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs text-left">
            Your browser does not natively support Speech Recognition. You can type your request directly above.
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-center space-x-3">
          <button
            onClick={handleRestart}
            className="flex items-center space-x-2 px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-medium transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Try Again</span>
          </button>
          <button
            onClick={handleDone}
            disabled={!transcript.trim()}
            className="flex items-center space-x-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-violet-900/30"
          >
            <span>Ask Viora</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
