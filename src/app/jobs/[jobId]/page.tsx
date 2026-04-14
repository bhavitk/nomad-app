'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchBackend } from '@/lib/apiClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlay, faStop, faTrash, faArrowLeft, faSpinner,
  faServer, faHeartbeat, faFolder,
} from '@fortawesome/free-solid-svg-icons';
import FileBrowser from '@/components/FileBrowser';
import ConsulHealth from '@/components/ConsulHealth';

export default function JobDetailPage() {
  const { jobId } = useParams() as { jobId: string };
  const router = useRouter();

  const [job, setJob] = useState<any>(null);
  const [allocations, setAllocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchJobData = async (mounted: boolean = true) => {
    try {
      const jobData = await fetchBackend(`/api/nomad/jobs/${jobId}`);
      if (mounted) setJob(jobData);

      const allocsData = await fetchBackend(`/api/nomad/jobs/${jobId}/allocations`);
      if (mounted && Array.isArray(allocsData)) {
        allocsData.sort((a, b) => b.CreateTime - a.CreateTime);
        setAllocations(allocsData || []);
      }
    } catch (err: any) {
      if (mounted) setError(err.message);
    } finally {
      if (mounted) setLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    fetchJobData(mounted);
    const interval = setInterval(() => fetchJobData(mounted), 10000);
    return () => { mounted = false; clearInterval(interval); };
  }, [jobId]);

  const handleAction = async (action: 'stop' | 'purge' | 'start') => {
    if (!confirm(`Are you sure you want to ${action} job ${jobId}?`)) return;
    setActionLoading(true);
    try {
      if (action === 'stop') {
        await fetchBackend(`/api/nomad/jobs/${jobId}`, { method: 'DELETE' });
      } else if (action === 'purge') {
        await fetchBackend(`/api/nomad/jobs/${jobId}?purge=true`, { method: 'DELETE' });
        router.push('/jobs');
        return;
      } else if (action === 'start') {
        await fetchBackend(`/api/nomad/jobs/${jobId}`, { method: 'POST' });
      }
      await fetchJobData(true);
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusDisplay = (j: any) => {
    if (j.Stop) return 'stopped';
    const baseStatus = j.Status.toLowerCase();
    if (baseStatus === 'running' && j.ConsulHealth) {
      if (j.ConsulHealth === 'critical') return 'failing';
      if (j.ConsulHealth === 'warning') return 'degraded';
    }
    return baseStatus;
  };

  /* ── Loading / error guards ── */
  if (loading && !job) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '96px 0', gap: '16px' }}>
        <FontAwesomeIcon icon={faSpinner} spin style={{ color: '#a855f7', width: '32px', height: '32px' }} />
        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Loading job…</span>
      </div>
    );
  }
  if (error && !job) {
    return (
      <div className="glass-card" style={{ padding: '24px', margin: '24px 0', borderColor: 'rgba(239,68,68,0.25)', color: '#f87171' }}>
        Error loading job: {error}
      </div>
    );
  }
  if (!job) return null;

  const latestAlloc = allocations[0];
  const isRunning = job.Status === 'running' && !job.Stop;
  const displayStatus = getStatusDisplay(job);

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* ── Header card ── */}
      <div className="glass-card" style={{ padding: '26px', position: 'relative', overflow: 'hidden' }}>
        {/* Top gradient border */}
        <div
          style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: '2px',
            background: 'linear-gradient(90deg, #7c3aed, #a855f7, #e879f9)',
          }}
        />

        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
          {/* Left: back + title + meta */}
          <div>
            <button
              id="job-back-btn"
              onClick={() => router.push('/jobs')}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--text-muted)', fontSize: '0.8125rem',
                padding: 0, marginBottom: '14px',
                transition: 'color 0.18s',
              }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#7c3aed'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)'; }}
            >
              <FontAwesomeIcon icon={faArrowLeft} style={{ width: '11px' }} />
              Back to Jobs
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <h1
                className="gradient-text"
                style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, letterSpacing: '-0.025em' }}
              >
                {job.Name}
              </h1>
              {/* Live dot */}
              <div style={{ position: 'relative', width: '10px', height: '10px', flexShrink: 0 }}>
                <span
                  className="animate-ping"
                  style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#a855f7', opacity: 0.7 }}
                />
                <span style={{ position: 'relative', display: 'block', width: '100%', height: '100%', borderRadius: '50%', background: '#a855f7' }} />
              </div>
            </div>

            {/* Meta tags */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontFamily: 'var(--font-jbmono, monospace)',
                  fontSize: '0.74rem',
                  padding: '3px 9px',
                  borderRadius: '6px',
                  background: 'rgba(0,0,0,0.05)',
                  border: '1px solid rgba(0,0,0,0.09)',
                  color: 'rgba(15,23,42,0.7)',
                }}
              >
                {job.ID}
              </span>
              <span
                style={{
                  fontSize: '0.74rem', padding: '3px 9px', borderRadius: '6px',
                  background: 'rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.08)',
                  color: 'var(--text-muted)', textTransform: 'capitalize',
                }}
              >
                {job.Type}
              </span>
              <span className={`status-pill status-${displayStatus}`}>
                <span className="dot" />{displayStatus}
              </span>
            </div>
          </div>

          {/* Right: action buttons */}
          <div style={{ display: 'flex', gap: '10px', flexShrink: 0 }}>
            {isRunning ? (
              <button
                id="job-stop-btn"
                onClick={() => handleAction('stop')}
                disabled={actionLoading}
                className="btn-warning"
                style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem' }}
              >
                <FontAwesomeIcon icon={actionLoading ? faSpinner : faStop} spin={actionLoading} style={{ width: '13px', height: '13px' }} />
                Stop Job
              </button>
            ) : (
              <>
                <button
                  id="job-start-btn"
                  onClick={() => handleAction('start')}
                  disabled={actionLoading}
                  className="btn-success"
                  style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem' }}
                >
                  <FontAwesomeIcon icon={actionLoading ? faSpinner : faPlay} spin={actionLoading} style={{ width: '13px', height: '13px' }} />
                  Start Job
                </button>
                <button
                  id="job-purge-btn"
                  onClick={() => handleAction('purge')}
                  disabled={actionLoading}
                  className="btn-danger"
                  style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem' }}
                >
                  <FontAwesomeIcon icon={actionLoading ? faSpinner : faTrash} spin={actionLoading} style={{ width: '13px', height: '13px' }} />
                  Purge
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Content grid ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px', alignItems: 'start' }}>

        {/* Left: Allocation + File Browser */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h2
            style={{
              fontSize: '0.8125rem', fontWeight: 600, margin: '0 0 20px',
              display: 'flex', alignItems: 'center', gap: '10px',
              color: 'var(--text-muted)',
            }}
          >
            <div
              style={{
                width: '28px', height: '28px', borderRadius: '7px',
                background: 'rgba(124,58,237,0.18)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <FontAwesomeIcon icon={faServer} style={{ width: '13px', height: '13px', color: '#a78bfa' }} />
            </div>
            Latest Allocation
          </h2>

          {latestAlloc ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {/* Alloc metadata chips */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                <div className="data-chip">
                  <div className="data-chip-label">Allocation ID</div>
                  <div
                    className="data-chip-value"
                    style={{ fontFamily: 'var(--font-jbmono, monospace)', fontSize: '0.7rem', wordBreak: 'break-all' }}
                  >
                    {latestAlloc.ID}
                  </div>
                </div>
                <div className="data-chip">
                  <div className="data-chip-label">Task Group</div>
                  <div className="data-chip-value">{latestAlloc.TaskGroup}</div>
                </div>
                <div className="data-chip">
                  <div className="data-chip-label">Client Status</div>
                  <div
                    className="data-chip-value"
                    style={{
                      textTransform: 'capitalize',
                      color: latestAlloc.ClientStatus === 'running' ? '#10b981' : 'var(--text-primary)',
                    }}
                  >
                    {latestAlloc.ClientStatus}
                  </div>
                </div>
              </div>

              {/* File Browser */}
              <div>
                <div
                  style={{
                    fontSize: '0.72rem', fontWeight: 600,
                    color: 'var(--text-muted)',
                    textTransform: 'uppercase', letterSpacing: '0.09em',
                    marginBottom: '10px',
                    display: 'flex', alignItems: 'center', gap: '6px',
                  }}
                >
                  <FontAwesomeIcon icon={faFolder} style={{ width: '11px' }} />
                  Allocation File Explorer
                </div>
                <FileBrowser allocId={latestAlloc.ID} />
              </div>
            </div>
          ) : (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
              No allocations found for this job.
            </div>
          )}
        </div>

        {/* Right: Consul Health */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h2
            style={{
              fontSize: '0.8125rem', fontWeight: 600, margin: '0 0 20px',
              display: 'flex', alignItems: 'center', gap: '10px',
              color: 'var(--text-muted)',
            }}
          >
            <div
              style={{
                width: '28px', height: '28px', borderRadius: '7px',
                background: 'rgba(16,185,129,0.14)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <FontAwesomeIcon icon={faHeartbeat} style={{ width: '13px', height: '13px', color: '#10b981' }} />
            </div>
            Consul Health
          </h2>
          <ConsulHealth job={job} />
        </div>
      </div>
    </div>
  );
}
