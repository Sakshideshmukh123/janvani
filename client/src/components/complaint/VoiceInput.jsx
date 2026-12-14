import { Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../i18n/LanguageContext.jsx';

const SPEECH_LANG = { en: 'en-IN', mr: 'mr-IN', hi: 'hi-IN' };

const SpeechRecognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/**
 * Microphone button using the browser's Web Speech API (no audio leaves the browser via our server).
 * Final transcripts are appended to the existing text through onTranscript.
 */
export function VoiceInput({ language, onTranscript, onListeningChange }) {
  const { t } = useI18n();
  const [listening, setListening] = useState(false);
  const [error, setError] = useState(null);
  const [interim, setInterim] = useState('');
  const recognitionRef = useRef(null);

  useEffect(() => () => recognitionRef.current?.abort(), []);
  useEffect(() => onListeningChange?.(listening), [listening, onListeningChange]);

  if (!SpeechRecognition) {
    return <p className="text-xs text-muted">{t('report.voiceUnsupported')}</p>;
  }

  const start = () => {
    setError(null);
    const recognition = new SpeechRecognition();
    recognition.lang = SPEECH_LANG[language] ?? 'en-IN';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalText = '';
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      if (finalText) onTranscript(finalText.trim());
      setInterim(interimText);
    };
    recognition.onerror = (event) => {
      if (event.error !== 'aborted' && event.error !== 'no-speech') setError(t('report.voiceError'));
    };
    recognition.onend = () => {
      setListening(false);
      setInterim('');
    };
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  const stop = () => recognitionRef.current?.stop();

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <button
        type="button"
        onClick={listening ? stop : start}
        aria-pressed={listening}
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors ${
          listening ? 'border-p1-line bg-p1-bg text-p1' : 'border-line-strong bg-surface text-ink hover:bg-canvas'
        }`}
      >
        {listening ? <Square className="size-3.5 fill-current" aria-hidden /> : <Mic className="size-4" aria-hidden />}
        {listening ? t('report.stop') : t('report.speak')}
      </button>
      {listening && (
        <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted" aria-live="polite">
          <span className="size-2 shrink-0 animate-pulse rounded-full bg-p1" aria-hidden />
          <span className="truncate">{interim || t('report.listening')}</span>
        </span>
      )}
      {error && <span className="text-[13px] text-p1">{error}</span>}
    </div>
  );
}
