import { useState, useRef, useCallback, useEffect } from 'react';

export default function useVoice(lang = 'en-US') {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [supported, setSupported] = useState(false);
  const recRef = useRef(null);

  useEffect(() => {
    setSupported(!!(window.SpeechRecognition || window.webkitSpeechRecognition));
  }, []);

  const startListening = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;

    if (recRef.current) {
      recRef.current.stop();
      recRef.current = null;
      setListening(false);
      return;
    }

    recRef.current = new SR();
    recRef.current.lang = lang;
    recRef.current.continuous = false;
    recRef.current.interimResults = true;

    recRef.current.onstart = () => setListening(true);
    recRef.current.onresult = (e) => {
      const t = Array.from(e.results).map(r => r[0].transcript).join('');
      setTranscript(t);
    };
    recRef.current.onend = () => {
      setListening(false);
      recRef.current = null;
    };
    recRef.current.onerror = () => {
      setListening(false);
      recRef.current = null;
    };
    recRef.current.start();
  }, [lang]);

  const stopListening = useCallback(() => {
    if (recRef.current) {
      recRef.current.stop();
      recRef.current = null;
      setListening(false);
    }
  }, []);

  const clearTranscript = useCallback(() => setTranscript(''), []);

  return { listening, transcript, supported, startListening, stopListening, clearTranscript };
}
