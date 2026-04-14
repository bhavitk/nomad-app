'use client';

import { useState, useEffect } from 'react';
import { fetchBackend } from '@/lib/apiClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFolder, faFile, faLevelUpAlt, faSpinner } from '@fortawesome/free-solid-svg-icons';

interface FileBrowserProps {
  allocId: string;
}

function formatSize(bytes: number): string {
  if (!bytes || bytes === 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export default function FileBrowser({ allocId }: FileBrowserProps) {
  const [currentPath, setCurrentPath] = useState('/');
  const [files, setFiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string | null>(null);

  const fetchFiles = async (path: string) => {
    setLoading(true);
    setError(null);
    setFileContent(null);
    try {
      const data = await fetchBackend(`/api/nomad/allocations/${allocId}/fs?path=${encodeURIComponent(path)}`);
      setFiles(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const readFile = async (path: string) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(
        `/api/nomad/allocations/${allocId}/fs?action=cat&path=${encodeURIComponent(path)}`,
        {
          headers: {
            'x-nomad-url': localStorage.getItem('nomad_url') || 'http://localhost:4646',
            'x-consul-url': localStorage.getItem('consul_url') || 'http://localhost:8500',
          },
        },
      );
      if (!resp.ok) throw new Error(await resp.text());
      const text = await resp.text();
      setFileContent(text || '(Empty File)');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFiles(currentPath); }, [allocId, currentPath]);

  const handleNavigate = (file: any) => {
    if (file.IsDir) {
      const nextPath = currentPath === '/' ? `/${file.Name}/` : `${currentPath}${file.Name}/`;
      setCurrentPath(nextPath);
    } else {
      const nextPath = currentPath === '/' ? `/${file.Name}` : `${currentPath}${file.Name}`;
      readFile(nextPath);
    }
  };

  const handleNavigateUp = () => {
    if (currentPath === '/') return;
    const parts = currentPath.split('/').filter(Boolean);
    parts.pop();
    const nextPath = parts.length === 0 ? '/' : `/${parts.join('/')}/`;
    setCurrentPath(nextPath);
  };

  return (
    <div
      style={{
        borderRadius: '11px',
        overflow: 'hidden',
        border: '1px solid rgba(0,0,0,0.1)',
        background: 'rgba(255,255,255,0.6)',
      }}
    >
      {/* ── Path bar ── */}
      <div
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '9px 14px',
          background: 'rgba(0,0,0,0.03)',
          borderBottom: '1px solid rgba(0,0,0,0.07)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {currentPath !== '/' && (
            <button
              id="filebrowser-up-btn"
              onClick={handleNavigateUp}
              style={{
                display: 'flex', alignItems: 'center', gap: '4px',
                background: 'rgba(124,58,237,0.14)',
                border: '1px solid rgba(124,58,237,0.22)',
                borderRadius: '6px',
                color: '#a78bfa',
                cursor: 'pointer',
                padding: '3px 9px',
                fontSize: '0.74rem',
                fontWeight: 500,
                transition: 'all 0.15s',
              }}
            >
              <FontAwesomeIcon icon={faLevelUpAlt} style={{ width: '10px' }} />
              Up
            </button>
          )}
          <span
            style={{
              fontFamily: 'var(--font-jbmono, monospace)',
              fontSize: '0.74rem',
              color: '#7c3aed',
              letterSpacing: '0.02em',
            }}
          >
            {currentPath}
          </span>
        </div>
        {loading && (
          <FontAwesomeIcon icon={faSpinner} spin style={{ color: '#a855f7', width: '12px', height: '12px' }} />
        )}
      </div>

      {/* ── Content ── */}
      {error ? (
        <div
          style={{
            padding: '16px 14px',
            color: '#f87171', fontSize: '0.8125rem',
            background: 'rgba(239,68,68,0.05)',
          }}
        >
          {error}
        </div>
      ) : fileContent !== null ? (
        <div style={{ position: 'relative' }}>
          <div style={{ position: 'absolute', top: '10px', right: '12px', zIndex: 1 }}>
            <button
              id="filebrowser-close-btn"
              onClick={() => setFileContent(null)}
              style={{
                background: 'rgba(0,0,0,0.06)',
                border: '1px solid rgba(0,0,0,0.1)',
                color: 'rgba(15,23,42,0.65)',
                borderRadius: '6px',
                cursor: 'pointer',
                padding: '3px 10px',
                fontSize: '0.72rem',
                transition: 'all 0.15s',
              }}
            >
              ✕ Close
            </button>
          </div>
          <pre
            style={{
              margin: 0,
              padding: '16px',
              background: '#f6f8fa',
              color: '#24292f',
              fontSize: '0.74rem',
              overflowX: 'auto',
              maxHeight: '300px',
              overflowY: 'auto',
              whiteSpace: 'pre-wrap',
              fontFamily: 'var(--font-jbmono, monospace)',
              lineHeight: 1.65,
            }}
          >
            {fileContent}
          </pre>
        </div>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, maxHeight: '280px', overflowY: 'auto' }}>
          {files.map((f) => (
            <li
              key={f.Name}
              className="file-row"
              onClick={() => handleNavigate(f)}
            >
              <FontAwesomeIcon
                icon={f.IsDir ? faFolder : faFile}
                style={{
                  width: '14px', height: '14px',
                  color: f.IsDir ? '#f59e0b' : 'rgba(15,23,42,0.3)',
                  flexShrink: 0,
                }}
              />
              <span style={{ color: f.IsDir ? '#92400e' : 'rgba(15,23,42,0.72)', flex: 1, fontSize: '0.8125rem' }}>
                {f.Name}
              </span>
              {!f.IsDir && (
                <span
                  style={{
                    fontSize: '0.7rem',
                    color: 'rgba(15,23,42,0.35)',
                    fontFamily: 'var(--font-jbmono, monospace)',
                  }}
                >
                  {formatSize(f.Size)}
                </span>
              )}
            </li>
          ))}
          {files.length === 0 && !loading && (
            <li style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
              Directory is empty.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
