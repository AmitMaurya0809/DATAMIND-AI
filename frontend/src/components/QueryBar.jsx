import { useState, useEffect, useRef } from 'react';
import { useTranslation }              from 'react-i18next';
import useVoice  from '../hooks/useVoice';
import useStore  from '../store/useStore';
import FileUpload from './FileUpload';

export default function QueryBar({ value, onChange, onSubmit, isLoading }) {
  const { t }    = useTranslation();
  const { language, progress, error } = useStore();
  const voiceMap = { en:'en-US', hi:'hi-IN', fr:'fr-FR', es:'es-ES', de:'de-DE' };
  const { listening, transcript, supported, startListening } = useVoice(voiceMap[language] || 'en-US');
  const [showUpload, setShowUpload] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => { if (transcript) onChange(transcript); }, [transcript]);

  const handleKeyDown = e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !isLoading) onSubmit(value);
    }
  };

  return (
    <div style={{
      borderTop:'1px solid var(--border)', background:'var(--bg2)',
      padding:'10px 14px', flexShrink:0,
    }}>
      {/* Progress */}
      {isLoading && (
        <div style={{ marginBottom:'8px' }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'3px' }}>
            <span style={{ fontSize:'11px', color:'var(--text2)' }}>{progress.message || 'Processing...'}</span>
            <span style={{ fontSize:'11px', color:'var(--accent)' }}>{progress.pct || 0}%</span>
          </div>
          <div style={{ height:'2px', background:'var(--surface)', borderRadius:'1px', overflow:'hidden' }}>
            <div style={{
              height:'100%', width:`${progress.pct || 0}%`,
              background:'linear-gradient(90deg,var(--accent),var(--accent2))',
              transition:'width .3s ease',
            }} />
          </div>
        </div>
      )}

      {/* Error */}
      {error && !isLoading && (
        <div style={{
          marginBottom:'8px', padding:'7px 12px', borderRadius:'8px',
          background:'rgba(239,68,68,.08)', border:'1px solid rgba(239,68,68,.25)',
          color:'#fca5a5', fontSize:'12px', display:'flex', alignItems:'center', gap:'7px',
        }}>⚠️ {error}</div>
      )}

      {/* Upload modal */}
      {showUpload && (
        <FileUpload
          onClose={() => setShowUpload(false)}
          onQuerySuggestion={(q) => { onChange(q); setShowUpload(false); }}
        />
      )}

      {/* Input row */}
      <div style={{
        display:'flex', gap:'8px', alignItems:'flex-end',
        background:'var(--surface)', border:'1px solid var(--border2)',
        borderRadius:'12px', padding:'9px 12px', boxShadow:'var(--shadow)',
      }}>
        <button onClick={() => setShowUpload(true)} title="Upload CSV"
          style={{
            background:'none', border:'none', color:'var(--text3)',
            fontSize:'17px', padding:'3px', cursor:'pointer', flexShrink:0,
          }}
          onMouseOver={e => e.currentTarget.style.color='var(--accent)'}
          onMouseOut={e  => e.currentTarget.style.color='var(--text3)'}
        >📎</button>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={e => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('placeholder') || 'Ask anything about your data...'}
          disabled={isLoading}
          rows={1}
          style={{
            flex:1, background:'none', border:'none', outline:'none',
            color:'var(--text)', fontSize:'14px', resize:'none',
            lineHeight:1.5, maxHeight:'100px', overflowY:'auto', padding:'3px 0',
          }}
          onInput={e => {
            e.target.style.height = 'auto';
            e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px';
          }}
        />

        {supported && (
          <button onClick={startListening} title="Voice input"
            style={{
              background: listening ? 'rgba(239,68,68,.15)' : 'none',
              border: listening ? '1px solid rgba(239,68,68,.4)' : 'none',
              color: listening ? '#f87171' : 'var(--text3)',
              fontSize:'17px', padding:'4px 6px', borderRadius:'7px',
              cursor:'pointer', flexShrink:0, transition:'all .2s',
              animation: listening ? 'pulse 1s infinite' : 'none',
            }}>
            {listening ? '⏹' : '🎙️'}
          </button>
        )}

        <button onClick={() => value.trim() && !isLoading && onSubmit(value)}
          disabled={isLoading || !value.trim()}
          style={{
            background: isLoading || !value.trim()
              ? 'var(--surface2)'
              : 'linear-gradient(135deg,var(--accent),var(--accent2))',
            border:'none', color:'#fff', padding:'7px 16px',
            borderRadius:'9px', fontWeight:600, fontSize:'13px',
            cursor: isLoading || !value.trim() ? 'not-allowed' : 'pointer',
            transition:'all .2s', flexShrink:0, opacity: isLoading || !value.trim() ? 0.5 : 1,
            fontFamily:'inherit',
          }}>
          {isLoading
            ? <span style={{ display:'flex', alignItems:'center', gap:'5px' }}>
                <span style={{ animation:'spin 1s linear infinite', display:'inline-block' }}>⟳</span> Generating
              </span>
            : '↑ Generate'}
        </button>
      </div>

      <div style={{ textAlign:'center', marginTop:'6px' }}>
        <span style={{ fontSize:'11px', color:'var(--text3)' }}>
          Enter to generate · Shift+Enter for new line {supported ? '· 🎙 Voice' : ''} · Powered by Groq AI
        </span>
      </div>
    </div>
  );
}
