'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlay, faArrowLeft, faSpinner, faPlus, faTimes,
  faUpload, faSearch, faCode,
} from '@fortawesome/free-solid-svg-icons';
import dynamic from 'next/dynamic';

const CodeEditor = dynamic(() => import('@/components/CodeEditor'), { ssr: false });

const DEFAULT_HCL = `job "example" {
  datacenters = ["dc1"]
  type        = "service"

  group "web" {
    count = 1

    network {
      port "http" {
        to = 8080
      }
    }

    task "server" {
      driver = "docker"

      config {
        image = "nginx:latest"
        ports = ["http"]
      }

      resources {
        cpu    = 200
        memory = 256
      }
    }
  }
}
`;

interface Variable {
  key: string;
  value: string;
}

interface PlanResult {
  Diff?: unknown;
  CreatedEvals?: unknown[];
  Annotations?: { DesiredTGUpdates: Record<string, { Place: number; Destroy: number }> };
  Warnings?: string;
  FailedTGAllocs?: Record<string, unknown>;
}

export default function NewJobPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [hcl, setHcl] = useState(DEFAULT_HCL);
  const [mode, setMode] = useState<'hcl' | 'json'>('hcl');
  const [variables, setVariables] = useState<Variable[]>([{ key: '', value: '' }]);
  const [loading, setLoading] = useState(false);
  const [planResult, setPlanResult] = useState<PlanResult | null>(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const variablesString = variables
    .filter((v) => v.key.trim())
    .map((v) => `${v.key} = "${v.value}"`)
    .join('\n');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setHcl(ev.target?.result as string ?? '');
      setMode(file.name.endsWith('.json') ? 'json' : 'hcl');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setHcl(ev.target?.result as string ?? '');
    reader.readAsText(file);
  };

  const handlePlan = async () => {
    setError(null);
    setPlanResult(null);
    setPlanLoading(true);
    try {
      // First parse HCL to get the job JSON
      const parseRes = await fetch('/api/nomad/jobs/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hcl, variables: variablesString }),
      });
      const parseData = await parseRes.json();
      if (!parseRes.ok) throw new Error(parseData.error ?? 'Parse failed');

      // Then plan
      const jobId = parseData.ID ?? parseData.Name ?? 'unknown';
      const planRes = await fetch(`/api/nomad/jobs/${jobId}/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job: parseData }),
      });
      const planData = await planRes.json();
      if (!planRes.ok) throw new Error(planData.error ?? 'Plan failed');
      setPlanResult(planData);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Plan failed');
    } finally {
      setPlanLoading(false);
    }
  };

  const handleSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      const body = mode === 'hcl'
        ? { hcl, variables: variablesString }
        : { job: JSON.parse(hcl) };

      const res = await fetch('/api/nomad/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Submission failed');
      setSuccess(true);
      setTimeout(() => router.push('/jobs'), 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  const addVariable = () => setVariables([...variables, { key: '', value: '' }]);
  const removeVariable = (i: number) => setVariables(variables.filter((_, idx) => idx !== i));
  const updateVariable = (i: number, field: 'key' | 'value', val: string) => {
    setVariables(variables.map((v, idx) => idx === i ? { ...v, [field]: val } : v));
  };

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <button
            onClick={() => router.push('/jobs')}
            style={{
              display: 'flex', alignItems: 'center', gap: '6px',
              background: 'none', border: 'none', cursor: 'pointer',
              color: 'var(--text-muted)', fontSize: '0.8125rem',
              padding: 0, marginBottom: '10px',
            }}
          >
            <FontAwesomeIcon icon={faArrowLeft} style={{ width: '11px' }} />
            Back to Jobs
          </button>
          <h1 className="gradient-text" style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0 }}>
            Run a New Job
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '5px', fontSize: '0.875rem' }}>
            Paste or upload an HCL / JSON job spec and submit it to Nomad.
          </p>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '34px' }}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".hcl,.nomad,.json,.tf"
            style={{ display: 'none' }}
            onChange={handleFileUpload}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '10px 16px', fontSize: '0.875rem' }}
          >
            <FontAwesomeIcon icon={faUpload} style={{ width: '13px' }} />
            Upload File
          </button>
          <button
            onClick={handlePlan}
            disabled={planLoading || !hcl.trim()}
            className="btn-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '10px 16px', fontSize: '0.875rem' }}
          >
            <FontAwesomeIcon icon={planLoading ? faSpinner : faSearch} spin={planLoading} style={{ width: '13px' }} />
            Plan
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || !hcl.trim() || success}
            className="btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '7px', padding: '10px 18px', fontSize: '0.875rem' }}
          >
            <FontAwesomeIcon icon={loading ? faSpinner : faPlay} spin={loading} style={{ width: '13px' }} />
            {success ? 'Submitted!' : 'Submit Job'}
          </button>
        </div>
      </div>

      {/* Error/success banners */}
      {error && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: '0.875rem' }}>
          ⚠ {error}
        </div>
      )}
      {success && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: '#10b981', fontSize: '0.875rem' }}>
          ✓ Job submitted successfully! Redirecting…
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '24px', alignItems: 'start' }}>
        {/* Editor */}
        <div className="glass-card" style={{ padding: '24px' }}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          {/* Mode toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <FontAwesomeIcon icon={faCode} style={{ width: '14px', color: '#a78bfa' }} />
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', flex: 1 }}>
              Job Specification
            </span>
            {(['hcl', 'json'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{
                  padding: '4px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  background: mode === m ? 'rgba(124,58,237,0.15)' : 'rgba(0,0,0,0.04)',
                  color: mode === m ? '#7c3aed' : 'var(--text-muted)',
                  textTransform: 'uppercase',
                }}
              >
                {m}
              </button>
            ))}
          </div>

          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
            Drag &amp; drop a <code>.hcl</code> / <code>.nomad</code> / <code>.json</code> file here, or paste below.
          </p>

          <CodeEditor
            value={hcl}
            onChange={setHcl}
            language={mode}
            height="520px"
          />
        </div>

        {/* Variables + Plan panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Variables card */}
          <div className="glass-card" style={{ padding: '20px' }}>
            <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '14px' }}>
              HCL Variables
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {variables.map((v, i) => (
                <div key={i} style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="text"
                    placeholder="key"
                    value={v.key}
                    onChange={(e) => updateVariable(i, 'key', e.target.value)}
                    className="glass-input"
                    style={{ flex: 1, padding: '7px 10px', fontSize: '0.8rem', borderRadius: '7px', fontFamily: 'var(--font-jbmono, monospace)' }}
                  />
                  <input
                    type="text"
                    placeholder="value"
                    value={v.value}
                    onChange={(e) => updateVariable(i, 'value', e.target.value)}
                    className="glass-input"
                    style={{ flex: 1, padding: '7px 10px', fontSize: '0.8rem', borderRadius: '7px', fontFamily: 'var(--font-jbmono, monospace)' }}
                  />
                  <button
                    onClick={() => removeVariable(i)}
                    style={{
                      background: 'none', border: 'none', cursor: 'pointer',
                      color: 'rgba(239,68,68,0.6)', padding: '4px',
                      borderRadius: '5px',
                    }}
                  >
                    <FontAwesomeIcon icon={faTimes} style={{ width: '11px' }} />
                  </button>
                </div>
              ))}
              <button
                onClick={addVariable}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  background: 'rgba(124,58,237,0.07)',
                  border: '1px dashed rgba(124,58,237,0.2)',
                  borderRadius: '7px',
                  cursor: 'pointer',
                  padding: '7px 12px',
                  fontSize: '0.8rem',
                  color: '#7c3aed',
                  marginTop: '2px',
                }}
              >
                <FontAwesomeIcon icon={faPlus} style={{ width: '11px' }} />
                Add Variable
              </button>
            </div>
          </div>

          {/* Plan result */}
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
                      <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{tg}</span>
                      <div style={{ color: 'var(--text-muted)', marginTop: '2px', fontFamily: 'var(--font-jbmono, monospace)', fontSize: '0.74rem' }}>
                        +{u.Place} place  −{u.Destroy} destroy
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {planResult.FailedTGAllocs && Object.keys(planResult.FailedTGAllocs).length > 0 && (
                <div style={{ padding: '8px 12px', borderRadius: '7px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: '0.78rem', marginTop: '8px' }}>
                  ⚠ Some task groups could not be placed.
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
