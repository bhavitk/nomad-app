'use client';

import { useState, useEffect } from 'react';
import { fetchBackend } from '@/lib/apiClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faHeartbeat, faSpinner, faCheckCircle, faExclamationTriangle, faTimesCircle,
} from '@fortawesome/free-solid-svg-icons';

interface ConsulHealthProps {
  job: any;
}

type StatusConfig = {
  color: string;
  border: string;
  bg: string;
  leftBorder: string;
  icon: typeof faCheckCircle;
};

export default function ConsulHealth({ job }: ConsulHealthProps) {
  const [healthData, setHealthData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Extract service names from the Nomad Job spec
  const extractServices = () => {
    const services: string[] = [];
    if (!job.TaskGroups) return services;
    for (const tg of job.TaskGroups) {
      if (tg.Services) tg.Services.forEach((s: any) => { if (s.Name) services.push(s.Name); });
      if (tg.Tasks) tg.Tasks.forEach((t: any) => {
        if (t.Services) t.Services.forEach((s: any) => { if (s.Name) services.push(s.Name); });
      });
    }
    return Array.from(new Set(services));
  };

  useEffect(() => {
    const fetchHealth = async () => {
      const services = extractServices();
      if (services.length === 0) return;
      setLoading(true);
      setError(null);
      const allHealth: any[] = [];
      try {
        for (const service of services) {
          const res = await fetchBackend(`/api/consul/health/${encodeURIComponent(service)}`);
          if (Array.isArray(res)) {
            allHealth.push(...res.map((check) => ({ ...check, _ServiceName: service })));
          }
        }
        setHealthData(allHealth);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchHealth();
  }, [job]);

  const servicesCounts = extractServices().length;

  if (servicesCounts === 0) {
    return (
      <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
        No Consul services registered for this job.
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '28px 0' }}>
        <FontAwesomeIcon icon={faSpinner} spin style={{ color: '#a855f7', width: '20px', height: '20px' }} />
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          padding: '12px 14px', borderRadius: '9px',
          background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.18)',
          color: '#f87171', fontSize: '0.8125rem',
        }}
      >
        Error fetching Consul health: {error}
      </div>
    );
  }

  const getStatusConfig = (status: string): StatusConfig => {
    switch (status.toLowerCase()) {
      case 'passing':
        return {
          color: '#10b981', border: 'rgba(16,185,129,0.2)',
          bg: 'rgba(16,185,129,0.05)', leftBorder: '#10b981', icon: faCheckCircle,
        };
      case 'warning':
        return {
          color: '#f59e0b', border: 'rgba(245,158,11,0.2)',
          bg: 'rgba(245,158,11,0.05)', leftBorder: '#f59e0b', icon: faExclamationTriangle,
        };
      case 'critical':
        return {
          color: '#ef4444', border: 'rgba(239,68,68,0.2)',
          bg: 'rgba(239,68,68,0.05)', leftBorder: '#ef4444', icon: faTimesCircle,
        };
      default:
        return {
          color: 'rgba(15,23,42,0.4)', border: 'rgba(0,0,0,0.07)',
          bg: 'rgba(0,0,0,0.02)', leftBorder: 'rgba(0,0,0,0.15)', icon: faHeartbeat,
        };
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '420px', overflowY: 'auto', paddingRight: '2px' }}>
      {healthData.length === 0 ? (
        <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.8125rem' }}>
          No health checks found for these services.
        </div>
      ) : (
        healthData.map((node, idx) =>
          node.Checks.map((check: any, cIdx: number) => {
            const cfg = getStatusConfig(check.Status);
            return (
              <div
                key={`${idx}-${cIdx}`}
                style={{
                  borderRadius: '9px',
                  background: cfg.bg,
                  border: `1px solid ${cfg.border}`,
                  borderLeft: `3px solid ${cfg.leftBorder}`,
                  padding: '12px 14px',
                  display: 'flex', alignItems: 'flex-start', gap: '10px',
                }}
              >
                <FontAwesomeIcon
                  icon={cfg.icon}
                  style={{ width: '13px', height: '13px', color: cfg.color, marginTop: '1px', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)', display: 'flex', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                    {check.Name}
                    <span style={{ fontSize: '0.7rem', fontWeight: 400, color: 'var(--text-muted)' }}>
                      {node._ServiceName}
                    </span>
                  </div>
                  {check.Output && (
                    <div
                      style={{
                        fontSize: '0.72rem', color: 'var(--text-muted)',
                        marginTop: '4px', wordBreak: 'break-word', whiteSpace: 'pre-wrap',
                        lineHeight: 1.5,
                        fontFamily: 'var(--font-jbmono, monospace)',
                      }}
                    >
                      {check.Output}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )
      )}
    </div>
  );
}
