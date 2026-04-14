'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchBackend } from '@/lib/apiClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faPlay, faStop, faTrash, faArrowLeft, faSpinner,
  faServer, faHeartbeat, faFolder, faPen, faTerminal,
  faChevronDown, faChevronUp, faClock,
} from '@fortawesome/free-solid-svg-icons';
import dynamic from 'next/dynamic';
import FileBrowser from '@/components/FileBrowser';
import ConsulHealth from '@/components/ConsulHealth';

const LogViewer = dynamic(() => import('@/components/LogViewer'), { ssr: false });

/* ── helpers ── */
function fmtTime(ns: number) {
  if (!ns) return '—';
  const ms = Math.floor(ns / 1_000_000);
  return new Date(ms).toLocaleString();
}

function AllocStatusDot({ status }: { status: string }) {
  const color =
    status === 'running' ? '#10b981' :
    status === 'complete' ? '#a855f7' :
    status === 'failed' ? '#ef4444' : 'rgba(15,23,42,0.3)';
  return <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: color, display: 'inline-block', marginRight: '6px', flexShrink: 0 }} />;
}

export default function JobDetailPage() {
  const { jobId } = useParams() as { jobId: string };
  const router = useRouter();
  const qc = useQueryClient();

  const [actionLoading, setActionLoading] = useState(false);
  const [selectedAllocId, setSelectedAllocId] = useState<string | null>(null);
  const [selectedTask, setSelectedTask] = useState<string | null>(null);
  const [showLogs, setShowLogs] = useState(false);
  const [showAllAllocs, setShowAllAllocs] = useState(false);

  /* ── data ── */
  const { data: job, isLoading: jobLoading, error: jobError } = useQuery<any>({
    queryKey: ['job', jobId],
    queryFn: () => fetchBackend(`/api/nomad/jobs/${jobId}`),
    refetchInterval: 10_000,
  });

  const { data: allocations = [] } = useQuery<any[]>({
    queryKey: ['job-allocs', jobId],
    queryFn: async () => {
      const data = await fetchBackend(`/api/nomad/jobs/${jobId}/allocations`);
      if (Array.isArray(data)) data.sort((a: any, b: any) => b.CreateTime - a.CreateTime);
      return data ?? [];
    },
    refetchInterval: 10_000,
    enabled: !!job,
  });

  /* ── actions ── */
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
      } else {
        await fetchBackend(`/api/nomad/jobs/${jobId}`, { method: 'POST' });
      }
      qc.invalidateQueries({ queryKey: ['job', jobId] });
      qc.invalidateQueries({ queryKey: ['job-allocs', jobId] });
    } catch (err: any) {
      alert(`Action failed: ${err.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusDisplay = (j: any) => {
    if (!j) return 'unknown';
    if (j.Stop) return 'stopped';
    const baseStatus = j.Status?.toLowerCase();
    if (baseStatus === 'running' && j.ConsulHealth) {
      if (j.ConsulHealth === 'critical') return 'failing';
      if (j.ConsulHealth === 'warning') return 'degraded';
    }
    return baseStatus ?? 'unknown';
  };

  /* ── guards ── */
  if (jobLoading && !job) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '96px 0', gap: '16px' }}>
        <FontAwesomeIcon icon={faSpinner} spin style={{ color: '#a855f7', width: '32px', height: '32px' }} />
        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Loading job…</span>
      </div>
    );
  }
  if (jobError && !job) {
    return (
      <div className="glass-card" style={{ padding: '24px', margin: '24px 0', borderColor: 'rgba(239,68,68,0.25)', color: '#f87171' }}>
        Error loading job: {(jobError as Error).message}
      </div>
    );
  }
  if (!job) return null;

  const latestAlloc = allocations[0];
  const isRunning = job.Status === 'running' && !job.Stop;
  const displayStatus = getStatusDisplay(job);

  /* task names from latest alloc */
  const taskNames: string[] = latestAlloc?.TaskStates
    ? Object.keys(latestAlloc.TaskStates)
    : latestAlloc?.TaskGroup
      ? [latestAlloc.TaskGroup]
      : [];

  const openLogsFor = (allocId: string, taskName: string) => {
    setSelectedAllocId(allocId);
    setSelectedTask(taskName);
    setShowLogs(true);
  };

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* ── Header card ── */}
      <div className="glass-card" style={{ padding: '26px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg, #7c3aed, #a855f7, #e879f9)' }} />

        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '16px' }}>
          {/* Left */}
          <div>
            <button
              id="job-back-btn"
              onClick={() => router.push('/jobs')}
              style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.8125rem', padding: 0, marginBottom: '14px', transition: 'color 0.18s' }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#7c3aed'; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)'; }}
            >
              <FontAwesomeIcon icon={faArrowLeft} style={{ width: '11px' }} />
              Back to Jobs
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <h1 className="gradient-text" style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, letterSpacing: '-0.025em' }}>
                {job.Name}
              </h1>
              <div style={{ position: 'relative', width: '10px', height: '10px', flexShrink: 0 }}>
                <span className="animate-ping" style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: '#a855f7', opacity: 0.7 }} />
                <span style={{ position: 'relative', display: 'block', width: '100%', height: '100%', borderRadius: '50%', background: '#a855f7' }} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontFamily: 'var(--font-jbmono, monospace)', fontSize: '0.74rem', padding: '3px 9px', borderRadius: '6px', background: 'rgba(0,0,0,0.05)', border: '1px solid rgba(0,0,0,0.09)', color: 'rgba(15,23,42,0.7)' }}>
                {job.ID}
              </span>
              <span style={{ fontSize: '0.74rem', padding: '3px 9px', borderRadius: '6px', background: 'rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.08)', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                {job.Type}
              </span>
              <span className={`status-pill status-${displayStatus}`}>
                <span className="dot" />{displayStatus}
              </span>
            </div>
          </div>

          {/* Right: action buttons */}
          <div style={{ display: 'flex', gap: '10px', flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button
              id="job-edit-btn"
              onClick={() => router.push(`/jobs/${jobId}/edit`)}
              className="btn-secondary"
              style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem' }}
            >
              <FontAwesomeIcon icon={faPen} style={{ width: '13px' }} />
              Edit Job
            </button>

            {isRunning ? (
              <button
                id="job-stop-btn"
                onClick={() => handleAction('stop')}
                disabled={actionLoading}
                className="btn-warning"
                style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem' }}
              >
                <FontAwesomeIcon icon={actionLoading ? faSpinner : faStop} spin={actionLoading} style={{ width: '13px' }} />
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
                  <FontAwesomeIcon icon={actionLoading ? faSpinner : faPlay} spin={actionLoading} style={{ width: '13px' }} />
                  Start Job
                </button>
                <button
                  id="job-purge-btn"
                  onClick={() => handleAction('purge')}
                  disabled={actionLoading}
                  className="btn-danger"
                  style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem' }}
                >
                  <FontAwesomeIcon icon={actionLoading ? faSpinner : faTrash} spin={actionLoading} style={{ width: '13px' }} />
                  Purge
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Content grid ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px', alignItems: 'start' }}>

        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* Latest Allocation + Logs + File Browser */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <h2 style={{ fontSize: '0.8125rem', fontWeight: 600, margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)' }}>
              <div style={{ width: '28px', height: '28px', borderRadius: '7px', background: 'rgba(124,58,237,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FontAwesomeIcon icon={faServer} style={{ width: '13px', color: '#a78bfa' }} />
              </div>
              Latest Allocation
            </h2>

            {latestAlloc ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  <div className="data-chip">
                    <div className="data-chip-label">Allocation ID</div>
                    <div className="data-chip-value" style={{ fontFamily: 'var(--font-jbmono, monospace)', fontSize: '0.7rem', wordBreak: 'break-all' }}>
                      {latestAlloc.ID}
                    </div>
                  </div>
                  <div className="data-chip">
                    <div className="data-chip-label">Task Group</div>
                    <div className="data-chip-value">{latestAlloc.TaskGroup}</div>
                  </div>
                  <div className="data-chip">
                    <div className="data-chip-label">Client Status</div>
                    <div className="data-chip-value" style={{ textTransform: 'capitalize', color: latestAlloc.ClientStatus === 'running' ? '#10b981' : 'var(--text-primary)' }}>
                      {latestAlloc.ClientStatus}
                    </div>
                  </div>
                </div>

                {/* Task log buttons */}
                {taskNames.length > 0 && (
                  <div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <FontAwesomeIcon icon={faTerminal} style={{ width: '11px' }} />
                      View Logs
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {taskNames.map((t) => (
                        <button
                          key={t}
                          onClick={() => openLogsFor(latestAlloc.ID, t)}
                          style={{
                            padding: '5px 12px', borderRadius: '7px', fontSize: '0.78rem', fontWeight: 500,
                            background: selectedTask === t && showLogs && selectedAllocId === latestAlloc.ID
                              ? 'rgba(124,58,237,0.15)' : 'rgba(0,0,0,0.04)',
                            border: selectedTask === t && showLogs && selectedAllocId === latestAlloc.ID
                              ? '1px solid rgba(124,58,237,0.35)' : '1px solid rgba(0,0,0,0.09)',
                            color: selectedTask === t && showLogs && selectedAllocId === latestAlloc.ID
                              ? '#a78bfa' : 'var(--text-secondary)',
                            cursor: 'pointer', transition: 'all 0.15s',
                          }}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Log viewer */}
                {showLogs && selectedAllocId && selectedTask && (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <FontAwesomeIcon icon={faTerminal} style={{ width: '11px' }} />
                        {selectedTask} — logs
                      </div>
                      <button onClick={() => setShowLogs(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                        ✕ Close
                      </button>
                    </div>
                    <LogViewer allocId={selectedAllocId} taskName={selectedTask} />
                  </div>
                )}

                {/* File Browser */}
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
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

          {/* All Allocations collapsible table */}
          {allocations.length > 1 && (
            <div className="glass-card" style={{ overflow: 'hidden' }}>
              <button
                onClick={() => setShowAllAllocs(!showAllAllocs)}
                style={{ width: '100%', padding: '16px 24px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: showAllAllocs ? '1px solid rgba(0,0,0,0.06)' : 'none' }}
              >
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FontAwesomeIcon icon={faServer} style={{ width: '13px', color: '#a78bfa' }} />
                  All Allocations
                  <span style={{ fontSize: '0.72rem', padding: '2px 7px', borderRadius: '5px', background: 'rgba(168,85,247,0.1)', border: '1px solid rgba(168,85,247,0.2)', color: '#c4b5fd' }}>
                    {allocations.length}
                  </span>
                </span>
                <FontAwesomeIcon icon={showAllAllocs ? faChevronUp : faChevronDown} style={{ width: '12px', color: 'var(--text-muted)' }} />
              </button>

              {showAllAllocs && (
                <div style={{ overflowX: 'auto' }}>
                  <table className="glass-table">
                    <thead>
                      <tr>
                        <th>Status</th>
                        <th>Alloc ID</th>
                        <th>Task Group</th>
                        <th>Node</th>
                        <th>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <FontAwesomeIcon icon={faClock} style={{ width: '11px' }} /> Created
                          </span>
                        </th>
                        <th>Logs</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allocations.map((alloc: any) => {
                        const allocTaskNames: string[] = alloc.TaskStates
                          ? Object.keys(alloc.TaskStates)
                          : alloc.TaskGroup ? [alloc.TaskGroup] : [];
                        return (
                          <tr key={alloc.ID}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center' }}>
                                <AllocStatusDot status={alloc.ClientStatus} />
                                <span style={{ fontSize: '0.8rem', textTransform: 'capitalize', color: 'var(--text-secondary)' }}>
                                  {alloc.ClientStatus}
                                </span>
                              </div>
                            </td>
                            <td>
                              <span style={{ fontFamily: 'var(--font-jbmono, monospace)', fontSize: '0.72rem', color: '#7c3aed' }}>
                                {alloc.ID.substring(0, 8)}…
                              </span>
                            </td>
                            <td style={{ fontSize: '0.8rem' }}>{alloc.TaskGroup}</td>
                            <td style={{ fontFamily: 'var(--font-jbmono, monospace)', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              {alloc.NodeID ? alloc.NodeID.substring(0, 8) : '—'}
                            </td>
                            <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {fmtTime(alloc.CreateTime)}
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                                {allocTaskNames.map((t) => (
                                  <button
                                    key={t}
                                    onClick={() => openLogsFor(alloc.ID, t)}
                                    style={{ padding: '3px 9px', borderRadius: '5px', fontSize: '0.72rem', background: 'rgba(124,58,237,0.08)', border: '1px solid rgba(124,58,237,0.18)', color: '#a78bfa', cursor: 'pointer' }}
                                  >
                                    {t}
                                  </button>
                                ))}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Consul Health */}
        <div className="glass-card" style={{ padding: '24px' }}>
          <h2 style={{ fontSize: '0.8125rem', fontWeight: 600, margin: '0 0 20px', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-muted)' }}>
            <div style={{ width: '28px', height: '28px', borderRadius: '7px', background: 'rgba(16,185,129,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FontAwesomeIcon icon={faHeartbeat} style={{ width: '13px', color: '#10b981' }} />
            </div>
            Consul Health
          </h2>
          <ConsulHealth job={job} />
        </div>
      </div>
    </div>
  );
}

