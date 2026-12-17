import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

function autocorrect(text) {
  if (!text) return text;
  let s = text
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,!?;:])/g, '$1')
    .replace(/([.,!?;:])(?=\S)/g, '$1 ');

  const fixes = {
    'recieved': 'received', 'seperate': 'separate', 'occured': 'occurred',
    'definately': 'definitely', 'wierd': 'weird', 'alot': 'a lot',
    'losen': 'loosen', 'roueter': 'router', 'routor': 'router',
    'engin': 'engine', 'custmer': 'customer', 'custormer': 'customer',
  };
  Object.entries(fixes).forEach(([bad, good]) => {
    s = s.replace(new RegExp(`\\b${bad}\\b`, 'gi'), good);
  });

  s = s.replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
  s = s.replace(/\bi\b/g, 'I');
  return s;
}

export default function VoiceTextarea({ value, onChange, placeholder, rows = 4, disabled, minLength }) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recRef = useRef(null);
  const baseValueRef = useRef('');

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setSupported(false); return undefined; }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';

    rec.onresult = (e) => {
      let interim = '';
      let final = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) final += t;
        else interim += t;
      }
      const merged = `${baseValueRef.current}${final ? (baseValueRef.current ? ' ' : '') + final : ''}${interim ? ' ' + interim : ''}`;
      onChange(autocorrect(merged));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    return () => { try { rec.stop(); } catch { /* ignore */ } };
  }, [onChange]);

  const start = () => {
    if (!recRef.current) return;
    baseValueRef.current = value || '';
    try { recRef.current.start(); setListening(true); } catch { /* already */ }
  };
  const stop = () => {
    try { recRef.current?.stop(); } catch { /* ignore */ }
    setListening(false);
  };

  return (
    <div>
      <div className="relative">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={(e) => onChange(autocorrect(e.target.value))}
          rows={rows}
          disabled={disabled}
          minLength={minLength}
          placeholder={placeholder || 'Type or tap the mic to dictate…'}
          className="w-full rounded-lg border border-gray-300 bg-gray-50 p-2.5 pr-12 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
        />
        {supported && !disabled && (
          <button
            type="button"
            onClick={listening ? stop : start}
            aria-label={listening ? 'Stop dictation' : 'Start dictation'}
            className={`absolute right-2 top-2 rounded-full p-2 transition ${
              listening
                ? 'bg-red-500 text-white animate-pulse'
                : 'bg-white text-gray-600 shadow hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-300'
            }`}
          >
            {listening ? <MicOff size={16} /> : <Mic size={16} />}
          </button>
        )}
      </div>
      {listening && (
        <p className="mt-1 flex items-center gap-1 text-xs text-red-500">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-red-500" />
          Listening… speak clearly
        </p>
      )}
      {!supported && (
        <p className="mt-1 text-xs text-gray-400">Voice dictation is not supported in this browser.</p>
      )}
    </div>
  );
}