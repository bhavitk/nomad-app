'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faSave, faArrowLeft, faSpinner, faSearch, faToggleOn, faToggleOff,
} from '@fortawesome/free-solid-svg-icons';
import dynamic from 'next/dynamic';

const CodeEditor = dynamic(() => import('@/components/CodeEditor'), { ssr: false });

interface PlanResult {
  Diff?: unknown;
  Annotations?: { DesiredTGUpdates: Record<string, { Place: number; Destroy: number }> };
  Warnings?: string;
  FailedTGAllocs?: Record<string, unknown>;
}

export default function EditJobPage() {
  const { jobId } = useParams() as { jobId: string };
  const router = useRouter();

  const [jobJson, setJobJson] = useState<unknown>(null);
  const [spec, setSpec] = useState('');
  const [mode, setMode] = useState<'json'>('json'); // HCL reverse-parse not always supported; default to JSON
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [planResult, setPlanResult] = useState<PlanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showDiff, setShowDiff] = useState(false);
  const [originalSpec, setOriginalSpec] = useState('');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/nomad/jobs/${jobId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Failed to load job');
        setJobJson(data);
        const formatted = JSON.stringify(data, null, 2);
        setSpec(formatted);
        setOriginalSpec(formatted);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load job');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [jobId]);

  const handlePlan = async () => {
    setError(null);
    setPlanResult(null);
    setPlanLoading(true);
    try {
      let parsed: unknown;
      try { parsed = JSON.parse(spec); }
      catch { throw new Error('Invalid JSON — please fix syntax errors before planning.'); }

      const res = await fetch(`/api/nomad/jobs/${jobId}/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job: parsed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Plan failed');
      setPlanResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Plan failed');
    } finally {
      setPlanLoading(false);
    }
  };

  const handleSave = async () => {
    setError(null);
    setSaving(true);
    try {
      let parsed: unknown;
      try { parsed = JSON.parse(spec); }
      catch { throw new Error('Invalid JSON — please fix syntax errors before saving.'); }

      const res = await fetch(`/api/nomad/jobs/${jobId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job: parsed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Save failed');
      setSuccess(true);
      setTimeout(() => router.push(`/jobs/${jobId}`), 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '96px 0', gap: '16px' }}>
        <FontAwesomeIcon icon={faSpinner} spin style={{ color: '#a855f7', width: '32px', height: '32px' }} />
        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Loading job spec…</span>
      </div>
    );
  }

  if (error && !jobJson) {
    return (
      <div className="glass-card" style={{ padding: '24px', color: '#f87171' }}>
        Error: {error}
      </div>
    );
  }

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <button
            onClick={() => router.push(`/jobs/${jobId}`)}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.8125rem', padding: 0, marginBottom: '10px' }}
          >
            <FontAwesomeIcon icon={faArrowLeft} style={{ width: '11px' }} />
            Back to Job
          </button>
          <h1 className="gradient-text" style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0 }}>
            Edit Job
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '5px', fontSize: '0.875rem' }}>
            Editing <code style={{ fontFamily: 'var(--font-jbmono, monospace)', background: 'rgba(0,0,0,0.06)', padding: '2px 6px', borderRadius: '4px' }}>{jobId}</code>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '34px' }}>
          <button
            onClick={() => setShowDiff(!showDiff)}
            style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '10px 16px', fontSize: '0.875rem', background: 'rgba(0,0,0,0.05)', border: '1px solid rgba(0,0,0,0.1)', borderRadius: '10px', cursor: 'pointer', color: 'var(--text-secondary)' }}
          >
            <FontAwesomeIcon icon={showDiff ? faToggleOn : faToggleOff} style={{ width: '14px', color: showDiff ? '#7c3aed' : 'var(--text-muted)' }} />
            Show Diff
          </button>
          <button
            onClick={handlePlan}
            disabled={planLoading}
            className="btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '10px 16px', fontSize: '0.875rem' }}
          >
            <FontAwesomeIcon icon={planLoading ? faSpinner : faSearch} spin={planLoading} style={{ width: '13px' }} />
            Plan
          </button>
          <button
            onClick={handleSave}
            disabled={saving || success}
            className="btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '10px 18px', fontSize: '0.875rem' }}
          >
            <FontAwesomeIcon icon={saving ? faSpinner : faSave} spin={saving} style={{ width: '13px' }} />
            {success ? 'Saved!' : 'Save & Apply'}
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: '0.875rem' }}>
          ⚠ {error}
        </div>
      )}
      {success && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: '#10b981', fontSize: '0.875rem' }}>
          ✓ Job updated successfully! Redirecting…
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: showDiff ? '1fr 1fr' : '1fr 300px', gap: '24px', alignItems: 'start' }}>
        {/* Editor */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '14px' }}>
            Job Specification (JSON)
          </div>
          <CodeEditor
            value={spec}
            onChange={setSpec}
            language="json"
            height="580px"
          />
        </div>

        {/* Diff / Plan panel */}
        {showDiff ? (
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '14px' }}>
              Original (read-only)
            </div>
            <CodeEditor
              value={originalSpec}
              language="json"
              readOnly
              height="580px"
            />
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {planResult && (
              <div className="glass-card" style={{ padding: '20px' }}>
                <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '12px' }}>
                  Plan Result
                </div>
                {planResult.Warnings && (
                  <div style={{ padding: '8px 12px', borderRadius: '7px', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', color: '#f59e0b', fontSize: '0.78rem', marginBottom: '10px' }}>
                    ⚠ {planResult.Warnings}
                  </div>
                )}
                {planResult.Annotations?.DesiredTGUpdates && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {Object.entries(planResult.Annotations.DesiredTGUpdates).map(([tg, u]) => (
                      <div key={tg} style={{ fontSize: '0.8rem', padding: '8px 12px', borderRadius: '7px', background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.15)' }}>
                        <span style={{ fontWeight: 600 }}>{tg}</span>
                        <div style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-jbmono, monospace)', fontSize: '0.74rem', marginTop: '2px' }}>
                          +{u.Place} place  −{u.Destroy} destroy
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="glass-card" style={{ padding: '20px' }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '10px' }}>Tips</div>
              <ul style={{ fontSize: '0.8rem', color: 'var(--text-muted)', paddingLeft: '16px', lineHeight: 1.7, margin: 0 }}>
                <li>Run <strong>Plan</strong> first to preview changes without applying them.</li>
                <li>The editor shows raw Nomad JSON — all fields are editable.</li>
                <li>Toggle <strong>Show Diff</strong> to compare against the original spec side-by-side.</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
