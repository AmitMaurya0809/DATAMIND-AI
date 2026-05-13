// frontend/src/components/FileUpload.jsx
// FIXED: correctly passes backendSessionId (data.sessionId) to store so
// subsequent queries go to the right in-memory/disk database.

import { useState, useRef } from 'react';
import axios from 'axios';
import useStore from '../store/useStore';

const API = import.meta.env.VITE_API_URL || '';

export default function FileUpload({ onClose }) {
  const { sessionId, setCsvData } = useStore();
  const [dragging,  setDragging]  = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress,  setProgress]  = useState(0);
  const [error,     setError]     = useState(null);
  const [preview,   setPreview]   = useState(null);
  const inputRef = useRef(null);

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please upload a CSV file (.csv)');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError('File too large — max 50MB');
      return;
    }

    setUploading(true);
    setError(null);
    setProgress(15);

    const form = new FormData();
    form.append('file', file);
    form.append('sessionId', sessionId);

    try {
      setProgress(30);
      const { data } = await axios.post(`${API}/api/upload`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (e.total) setProgress(Math.round((e.loaded / e.total) * 50) + 30);
        },
      });
      setProgress(100);

      // ─────────────────────────────────────────────────────────────────────
      // CRITICAL FIX: use data.sessionId (what the BACKEND stored the DB under)
      // NOT the frontend sessionId — they may be different!
      // ─────────────────────────────────────────────────────────────────────
      const backendSessionId = data.sessionId;
      console.log('[FileUpload] Upload success:', {
        filename: data.filename,
        rows: data.rowCount,
        cols: data.columns,
        backendSessionId,
      });

      setCsvData(
        data.filename,            // shown in header badge
        data.schema,              // schema string for LLM
        backendSessionId,         // ← this is what ALL future queries must use
        data.columns || []        // column chips in preview
      );

      setPreview(data);
    } catch (err) {
      console.error('[FileUpload] Error:', err);
      setError(err.response?.data?.error || 'Upload failed. Is the backend running on :4000?');
      setProgress(0);
    } finally {
      setUploading(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0,
        background: 'rgba(0,0,0,0.72)',
        backdropFilter: 'blur(6px)',
        zIndex: 1000,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '1rem',
        animation: 'fadeIn 0.2s ease',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: 'var(--bg2)',
          border: '1px solid var(--border)',
          borderRadius: '18px',
          padding: '1.75rem',
          width: '100%',
          maxWidth: '480px',
          boxShadow: '0 24px 64px rgba(0,0,0,0.55)',
          animation: 'bounceIn 0.25s ease',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
          <div>
            <h3 style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--text)', marginBottom: '3px' }}>
              📊 Upload Your Data
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text3)' }}>
              Any CSV file — auto-analyzed instantly
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: 'var(--text3)', fontSize: '20px', cursor: 'pointer', lineHeight: 1, padding: '2px' }}
          >✕</button>
        </div>

        {/* Upload area OR success preview */}
        {!preview ? (
          <>
            <div
              onDragOver={e => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => !uploading && inputRef.current?.click()}
              style={{
                border: `2px dashed ${dragging ? 'var(--accent)' : 'var(--border2)'}`,
                borderRadius: '12px',
                padding: '2.5rem 1.5rem',
                textAlign: 'center',
                cursor: uploading ? 'default' : 'pointer',
                background: dragging ? 'rgba(59,130,246,0.05)' : 'var(--surface)',
                transition: 'all 0.2s',
              }}
            >
              <div style={{ fontSize: '44px', marginBottom: '0.75rem' }}>
                {uploading ? '⏳' : dragging ? '📂' : '☁️'}
              </div>

              {uploading ? (
                <>
                  <p style={{ fontWeight: 600, color: 'var(--text)', marginBottom: '14px', fontSize: '14px' }}>
                    Parsing your CSV...
                  </p>
                  {/* Progress bar */}
                  <div style={{ height: '7px', background: 'var(--border)', borderRadius: '4px', overflow: 'hidden', margin: '0 1rem' }}>
                    <div style={{
                      height: '100%',
                      width: `${progress}%`,
                      background: 'linear-gradient(90deg, var(--accent), var(--accent2))',
                      borderRadius: '4px',
                      transition: 'width 0.3s ease',
                    }} />
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--text3)', marginTop: '8px' }}>
                    {progress}% — loading rows into database...
                  </p>
                </>
              ) : (
                <>
                  <p style={{ fontWeight: 600, color: 'var(--text)', marginBottom: '6px', fontSize: '14px' }}>
                    {dragging ? 'Drop it here!' : 'Drag & drop CSV, or click to browse'}
                  </p>
                  <p style={{ fontSize: '12px', color: 'var(--text3)' }}>
                    Up to 50MB · Sales · HR · Finance · Vehicles · Any data
                  </p>
                </>
              )}
            </div>
            <input
              ref={inputRef}
              type="file"
              accept=".csv"
              style={{ display: 'none' }}
              onChange={e => handleFile(e.target.files[0])}
            />
          </>
        ) : (
          /* ── Success state ── */
          <div>
            {/* Green success card */}
            <div style={{
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.28)',
              borderRadius: '12px',
              padding: '1rem 1.25rem',
              marginBottom: '1rem',
            }}>
              <div style={{ color: 'var(--green)', fontWeight: 700, fontSize: '14.5px', marginBottom: '10px' }}>
                ✅ {preview.filename} — ready!
              </div>
              <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '12px' }}>
                <span style={{ fontSize: '13px', color: 'var(--text2)' }}>
                  📊 <strong style={{ color: 'var(--text)' }}>{preview.rowCount?.toLocaleString()}</strong> rows
                </span>
                <span style={{ fontSize: '13px', color: 'var(--text2)' }}>
                  📋 <strong style={{ color: 'var(--text)' }}>{preview.columns?.length}</strong> columns
                </span>
              </div>

              {/* Column chips */}
              <p style={{ fontSize: '10px', color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.8px', fontWeight: 700, marginBottom: '7px' }}>
                Detected columns
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                {(preview.columns || []).map(col => (
                  <span key={col} style={{
                    background: 'var(--surface2)',
                    border: '1px solid var(--border)',
                    color: 'var(--text2)',
                    padding: '2px 10px',
                    borderRadius: '20px',
                    fontSize: '11.5px',
                    fontFamily: 'monospace',
                  }}>{col}</span>
                ))}
              </div>
            </div>

            {/* Smart example queries */}
            <div style={{ background: 'var(--surface)', borderRadius: '10px', padding: '12px 14px', marginBottom: '1rem' }}>
              <p style={{ fontSize: '11px', color: 'var(--text3)', fontWeight: 700, marginBottom: '7px', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                🚀 Try asking:
              </p>
              {getExampleQueries(preview.columns || []).map((q, i) => (
                <p key={i} style={{ fontSize: '12px', color: 'var(--accent)', lineHeight: 1.8 }}>→ "{q}"</p>
              ))}
            </div>

            {/* CTA button */}
            <button
              onClick={onClose}
              style={{
                width: '100%',
                background: 'linear-gradient(135deg, var(--accent), var(--accent2))',
                border: 'none',
                color: '#fff',
                padding: '13px',
                borderRadius: '11px',
                fontWeight: 700,
                fontSize: '15px',
                cursor: 'pointer',
                boxShadow: '0 4px 20px rgba(59,130,246,0.3)',
                transition: 'opacity 0.15s',
              }}
              onMouseOver={e => e.currentTarget.style.opacity = '0.9'}
              onMouseOut={e => e.currentTarget.style.opacity = '1'}
            >
              Start Analyzing →
            </button>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div style={{
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.3)',
            borderRadius: '8px',
            padding: '10px 14px',
            marginTop: '10px',
            fontSize: '13px',
            color: '#f87171',
          }}>
            ⚠️ {error}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Smart example queries from column names ──────────────────────────────
function getExampleQueries(columns) {
  const c = columns.map(x => x.toLowerCase());
  const has = kw => c.some(col => col.includes(kw));

  if (has('model') && has('price')) return [
    'Show average price by model — which is most expensive?',
    'Compare fuel efficiency (mpg) across all fuel types',
    'Show vehicle count by transmission type',
  ];
  if (has('revenue') || has('sales') || has('amount')) return [
    'Show total revenue by region',
    'What are the top 5 products by sales?',
    'Show monthly revenue trend',
  ];
  if (has('salary') || has('department')) return [
    'Show average salary by department',
    'Which department has the most employees?',
    'Show top earners across all departments',
  ];
  if (has('product') || has('category')) return [
    `Show ${c[0]} distribution`,
    `What is the average ${c[2] || c[1] || 'value'}?`,
    `Top 10 by ${c[1] || c[0]}`,
  ];
  return [
    `Show distribution of ${columns[0] || 'category'}`,
    `What is the average ${columns[2] || columns[1] || 'value'}?`,
    `Compare top 10 by ${columns[1] || columns[0]}`,
  ];
}
