import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Sparkles, Volume2 } from 'lucide-react';
import { parseVoiceCommand, type ParsedVoiceCommand } from '../utils/voiceParser';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface VoiceControlPanelProps {
  onExecuteParsedCommand: (parsed: ParsedVoiceCommand) => void;
}

const SAMPLE_VOICE_COMMANDS = [
  'Volume up',
  'Channel 24',
  'Switch to HDMI 1',
  'Open Netflix',
  'Mute',
  'Power off',
];

export function VoiceControlPanel({ onExecuteParsedCommand }: VoiceControlPanelProps) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lastParsed, setLastParsed] = useState<ParsedVoiceCommand | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechApiAvailable =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).SpeechRecognition ||
        (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const runSpokenPhrase = (phrase: string) => {
    setTranscript(phrase);
    const parsed = parseVoiceCommand(phrase);
    setLastParsed(parsed);
    if (parsed.matched) {
      onExecuteParsedCommand(parsed);
    }
  };

  const toggleMicrophone = () => {
    setMicError(null);

    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    if (!speechApiAvailable) {
      setMicError('Browser speech recognition is unavailable in this environment. Type or tap a sample voice phrase below.');
      return;
    }

    try {
      const win = window as unknown as {
        SpeechRecognition?: new () => SpeechRecognitionLike;
        webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      };
      const RecognitionCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (!RecognitionCtor) {
        setMicError('Speech recognition is unavailable.');
        return;
      }

      const recognition = new RecognitionCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const lastIdx = event.results.length - 1;
        const result = event.results[lastIdx];
        const spoken = result[0]?.transcript ?? '';
        setTranscript(spoken);
        if (result.isFinal && spoken.trim()) {
          runSpokenPhrase(spoken);
        }
      };

      recognition.onerror = (evt) => {
        if (evt.error === 'not-allowed' || evt.error === 'service-not-allowed') {
          setMicError('Microphone permission denied. Allow mic access or test a command below.');
        } else if (evt.error !== 'aborted') {
          setMicError(`Voice capture error (${evt.error}). Try again or use a preset phrase.`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setTranscript('');
      setIsListening(true);
      recognition.start();
    } catch {
      setMicError('Could not start microphone capture. Test with a voice phrase below.');
      setIsListening(false);
    }
  };

  const handleManualVoiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transcript.trim()) return;
    runSpokenPhrase(transcript);
  };

  return (
    <section className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#13161B] p-4">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-orange-500" />
          <h2 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Voice Remote Control
          </h2>
        </div>
        <button
          type="button"
          onClick={toggleMicrophone}
          className={`px-3 h-8 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all shrink-0 ${
            isListening
              ? 'bg-red-500 text-white shadow-md shadow-red-500/25'
              : 'bg-orange-500 hover:bg-orange-600 text-white'
          }`}
        >
          {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          <span>{isListening ? 'Listening...' : 'Speak'}</span>
        </button>
      </div>

      <form onSubmit={handleManualVoiceSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder={isListening ? 'Listening for TV command...' : 'Say or type: "Volume up", "Channel 12"...'}
          aria-label="Voice command transcript"
          className="flex-1 min-w-0 h-10 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0B0D10] text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
        />
        <button
          type="submit"
          disabled={!transcript.trim()}
          className="h-10 px-3 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-100 dark:bg-[#1B2028] text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:bg-zinc-200 dark:hover:bg-white/10 disabled:opacity-40 shrink-0"
        >
          Run
        </button>
      </form>

      {micError && (
        <p className="mt-2 text-xs text-amber-600 dark:text-amber-400 leading-relaxed">
          {micError}
        </p>
      )}

      {lastParsed && (
        <div
          className={`mt-2.5 px-3 py-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
            lastParsed.matched
              ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300'
          }`}
        >
          <span className="font-medium truncate">{lastParsed.summary}</span>
          {lastParsed.matched && (
            <span className="font-mono text-[11px] shrink-0">
              {lastParsed.actions.join(' → ')}
            </span>
          )}
        </div>
      )}

      {/* Quick Test Phrases */}
      <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-white/5">
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 mb-2">
          <Sparkles className="w-3 h-3" />
          <span>Quick voice phrases</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {SAMPLE_VOICE_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => runSpokenPhrase(cmd)}
              className="text-left px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0E1116] hover:border-orange-500/50 text-xs text-zinc-700 dark:text-zinc-300 truncate transition-colors"
            >
              "{cmd}"
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
