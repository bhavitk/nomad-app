'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { fetchBackend } from '@/lib/apiClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCube, faSpinner, faSync, faSearch } from '@fortawesome/free-solid-svg-icons';

export default function JobsPage() {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [timeLeft, setTimeLeft] = useState(10);
  const [filter, setFilter] = useState('');
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    let timeRemaining = 10;
    let isFetching = false;

    const fetchJobs = async () => {
      if (isFetching) return;
      isFetching = true;
      if (mounted) setRefreshing(true);
      try {
        const data = await fetchBackend('/api/nomad/jobs');
        if (mounted) { setJobs(data); setError(null); }
      } catch (err: any) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) {
          isFetching = false;
          setRefreshing(false);
          setLoading(false);
          timeRemaining = 10;
          setTimeLeft(10);
        }
      }
    };

    fetchJobs();

    const interval = setInterval(() => {
      if (isFetching) return;
      timeRemaining -= 1;
      if (timeRemaining <= 0) {
        fetchJobs();
      } else {
        if (mounted) setTimeLeft(timeRemaining);
      }
    }, 1000);

    return () => { mounted = false; clearInterval(interval); };
  }, []);

  const getStatusDisplay = (job: any) => {
    if (job.Stop) return 'stopped';
    const baseStatus = job.Status.toLowerCase();
    if (baseStatus === 'running' && job.ConsulHealth) {
      if (job.ConsulHealth === 'critical') return 'failing';
      if (job.ConsulHealth === 'warning') return 'degraded';
    }
    return baseStatus;
  };

  const filteredJobs = jobs.filter(
    (job) =>
      !filter ||
      job.ID.toLowerCase().includes(filter.toLowerCase()) ||
      job.Name.toLowerCase().includes(filter.toLowerCase()),
  );

  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (timeLeft / 10) * circumference;

  if (loading && jobs.length === 0) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '96px 0', gap: '16px' }}>
        <FontAwesomeIcon icon={faSpinner} spin style={{ color: '#a855f7', width: '32px', height: '32px' }} />
        <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Loading jobs…</span>
      </div>
    );
  }

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Page header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 className="gradient-text" style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0, letterSpacing: '-0.025em' }}>
            Nomad Jobs
          </h1>
          <p style={{ color: 'var(--text-muted)', marginTop: '5px', fontSize: '0.875rem' }}>
            {jobs.length} job{jobs.length !== 1 ? 's' : ''} in the cluster
          </p>
        </div>

        {/* Sync indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
          {refreshing ? (
            <FontAwesomeIcon icon={faSync} spin style={{ color: '#a855f7', width: '14px', height: '14px' }} />
          ) : (
            <svg width="20" height="20" style={{ transform: 'rotate(-90deg)', display: 'block' }}>
              <circle cx="10" cy="10" r={radius} stroke="rgba(0,0,0,0.1)" strokeWidth="2" fill="transparent" />
              <circle
                cx="10" cy="10" r={radius}
                stroke="#a855f7" strokeWidth="2" fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 1s linear' }}
              />
            </svg>
          )}
          <span style={{ fontSize: '0.75rem', color: 'rgba(15,23,42,0.4)', fontVariantNumeric: 'tabular-nums' }}>
            {refreshing ? 'Syncing…' : `Sync in ${timeLeft.toString().padStart(2, '0')}s`}
          </span>
        </div>
      </div>

      {/* Main glass card */}
      <div className="glass-card" style={{ overflow: 'hidden' }}>
        {/* Toolbar */}
        <div
          style={{
            padding: '14px 20px',
            borderBottom: '1px solid rgba(0,0,0,0.06)',
            display: 'flex', alignItems: 'center', gap: '12px',
          }}
        >
          <div style={{ position: 'relative', flex: 1, maxWidth: '300px' }}>
            <FontAwesomeIcon
              icon={faSearch}
              style={{
                position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)',
                color: 'rgba(15,23,42,0.28)', width: '12px', height: '12px', pointerEvents: 'none',
              }}
            />
            <input
              id="jobs-filter"
              type="text"
              placeholder="Filter by ID or name…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="glass-input"
              style={{ width: '100%', padding: '8px 12px 8px 30px', fontSize: '0.8125rem', borderRadius: '8px' }}
            />
          </div>
          <div
            style={{
              padding: '3px 10px', borderRadius: '6px',
              fontSize: '0.7rem', fontWeight: 600,
              background: 'rgba(168,85,247,0.1)',
              border: '1px solid rgba(168,85,247,0.2)',
              color: '#c4b5fd',
            }}
          >
            {filteredJobs.length} result{filteredJobs.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div
            style={{
              padding: '12px 20px',
              background: 'rgba(239,68,68,0.08)',
              borderBottom: '1px solid rgba(239,68,68,0.14)',
              color: '#f87171', fontSize: '0.8125rem',
            }}
          >
            ⚠ {error}
          </div>
        )}

        {/* Table or empty state */}
        {filteredJobs.length === 0 && !loading ? (
          <div style={{ padding: '64px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            No jobs found in the cluster.
          </div>
        ) : (
          <table className="glass-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>ID / Name</th>
                <th>Type</th>
                <th>Priority</th>
              </tr>
            </thead>
            <tbody>
              {filteredJobs.map((job) => {
                const displayStatus = getStatusDisplay(job);
                return (
                  <tr
                    key={job.ID}
                    onClick={() => router.push(`/jobs/${job.ID}`)}
                    title="Click to view details"
                  >
                    <td>
                      <span className={`status-pill status-${displayStatus}`}>
                        <span className="dot" />
                        {displayStatus}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '32px', height: '32px',
                            borderRadius: '8px',
                            background: 'rgba(124,58,237,0.13)',
                            border: '1px solid rgba(124,58,237,0.2)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          <FontAwesomeIcon icon={faCube} style={{ width: '13px', height: '13px', color: '#a78bfa' }} />
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>{job.ID}</div>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '1px' }}>{job.Name}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        style={{
                          padding: '3px 8px', borderRadius: '6px',
                          fontSize: '0.74rem',
                          background: 'rgba(0,0,0,0.04)',
                          border: '1px solid rgba(0,0,0,0.08)',
                          color: 'rgba(15,23,42,0.55)',
                          textTransform: 'capitalize',
                        }}
                      >
                        {job.Type}
                      </span>
                    </td>
                    <td>
                      <span
                        style={{
                          fontFamily: 'var(--font-jbmono, monospace)',
                          fontSize: '0.8125rem',
                          color: 'var(--text-muted)',
                        }}
                      >
                        {job.Priority}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
