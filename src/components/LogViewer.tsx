'use client';

import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTerminal, faSpinner, faStop, faPlay, faDownload } from '@fortawesome/free-solid-svg-icons';

interface LogViewerProps {
  allocId: string;
  taskName: string;
}

type LogType = 'stdout' | 'stderr';

/**
 * Decode Nomad's streaming log format.
 * Nomad wraps chunks in JSON: {"Data":"base64...","FileEvent":"","File":"alloc/logs/..."}
 */
function decodeNomadLogChunk(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    if (parsed.Data) return atob(parsed.Data);
  } catch { /* not JSON, return as-is */ }
  return raw;
}

/** Very basic ANSI escape code stripper (renders plain text cleanly) */
function stripAnsi(str: string): string {
  return str.replace(/\x1B\[[0-9;]*[mGKHF]/g, '');
}

export default function LogViewer({ allocId, taskName }: LogViewerProps) {
  const [lines, setLines] = useState<string[]>([]);
  const [logType, setLogType] = useState<LogType>('stdout');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const decoder = useRef(new TextDecoder());

  const stopStream = () => {
    readerRef.current?.cancel().catch(() => {});
    readerRef.current = null;
    setStreaming(false);
  };

  const startStream = async (type: LogType) => {
    stopStream();
    setLines([]);
    setError(null);
    setStreaming(true);

    try {
      const url = `/api/nomad/allocations/${allocId}/logs?task=${encodeURIComponent(taskName)}&type=${type}&follow=true&origin=start`;
      const res = await fetch(url);
      if (!res.ok || !res.body) throw new Error(await res.text());

      const reader = res.body.getReader();
      readerRef.current = reader;
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.current.decode(value, { stream: true });
        // Nomad streams newline-delimited JSON
        const parts = buffer.split('\n');
        buffer = parts.pop() ?? '';

        const newLines: string[] = [];
        for (const part of parts) {
          if (!part.trim()) continue;
          const decoded = decodeNomadLogChunk(part.trim());
          if (decoded) newLines.push(...stripAnsi(decoded).split('\n'));
        }
        if (newLines.length > 0) {
          setLines((prev) => {
            const next = [...prev, ...newLines];
            return next.slice(-5000); // keep last 5000 lines
          });
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setError(err.message);
      }
    } finally {
      setStreaming(false);
    }
  };

  // Auto-scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  // Start streaming on mount
  useEffect(() => {
    startStream(logType);
    return () => stopStream();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allocId, taskName]);

  const handleTypeChange = (type: LogType) => {
    setLogType(type);
    startStream(type);
  };

  const downloadLogs = () => {
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${taskName}-${logType}.log`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      style={{
        border: '1px solid rgba(0,0,0,0.08)',
        borderRadius: '10px',
        overflow: 'hidden',
        background: '#0f0f1a',
      }}
    >
      {/* Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px',
          background: 'rgba(255,255,255,0.04)',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
        }}
      >
        <FontAwesomeIcon icon={faTerminal} style={{ width: '12px', color: '#a78bfa' }} />
        <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)', flex: 1 }}>
          {taskName} — {logType}
          {streaming && (
            <span style={{ marginLeft: '8px', color: '#10b981' }}>● live</span>
          )}
        </span>

        {/* stdout/stderr toggle */}
        {(['stdout', 'stderr'] as LogType[]).map((t) => (
          <button
            key={t}
            onClick={() => handleTypeChange(t)}
            style={{
              padding: '3px 10px',
              borderRadius: '5px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.72rem',
              fontWeight: 600,
              background: logType === t ? (t === 'stderr' ? 'rgba(239,68,68,0.25)' : 'rgba(124,58,237,0.25)') : 'rgba(255,255,255,0.07)',
              color: logType === t ? (t === 'stderr' ? '#f87171' : '#c4b5fd') : 'rgba(255,255,255,0.4)',
              transition: 'background 0.15s',
            }}
          >
            {t}
          </button>
        ))}

        {/* Stream controls */}
        <button
          onClick={() => streaming ? stopStream() : startStream(logType)}
          title={streaming ? 'Stop streaming' : 'Resume streaming'}
          style={{
            padding: '3px 8px',
            borderRadius: '5px',
            border: 'none',
            cursor: 'pointer',
            background: 'rgba(255,255,255,0.07)',
            color: streaming ? '#f87171' : '#10b981',
          }}
        >
          <FontAwesomeIcon icon={streaming ? faStop : faPlay} style={{ width: '10px' }} />
        </button>

        <button
          onClick={downloadLogs}
          title="Download logs"
          style={{
            padding: '3px 8px',
            borderRadius: '5px',
            border: 'none',
            cursor: 'pointer',
            background: 'rgba(255,255,255,0.07)',
            color: 'rgba(255,255,255,0.4)',
          }}
        >
          <FontAwesomeIcon icon={faDownload} style={{ width: '10px' }} />
        </button>
      </div>

      {/* Log output */}
      <div
        style={{
          height: '340px',
          overflowY: 'auto',
          padding: '12px 16px',
          fontFamily: 'var(--font-jbmono, monospace)',
          fontSize: '0.75rem',
          lineHeight: '1.6',
          color: '#e2e8f0',
        }}
      >
        {error && (
          <div style={{ color: '#f87171', marginBottom: '8px' }}>⚠ {error}</div>
        )}
        {lines.length === 0 && !streaming && !error && (
          <span style={{ color: 'rgba(255,255,255,0.25)' }}>No output yet.</span>
        )}
        {lines.length === 0 && streaming && (
          <span style={{ color: 'rgba(255,255,255,0.25)' }}>
            <FontAwesomeIcon icon={faSpinner} spin style={{ width: '12px', marginRight: '6px' }} />
            Waiting for output…
          </span>
        )}
        {lines.map((line, i) => (
          <div key={i} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
            {line || '\u00A0'}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
