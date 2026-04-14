import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faHeartPulse, faCheckCircle, faNetworkWired, faServer } from '@fortawesome/free-solid-svg-icons';

const features = [
  {
    icon: faCheckCircle,
    label: 'Service Health Checks',
    desc: 'View all passing, warning, and critical checks across your service mesh in real time.',
  },
  {
    icon: faNetworkWired,
    label: 'Service Topology',
    desc: 'Visualize service dependencies and mesh connections with live status indicators.',
  },
  {
    icon: faServer,
    label: 'Node Health',
    desc: 'Monitor per-node health, agent status, and KV store availability across all nodes.',
  },
];

export default function HealthPage() {
  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Page header */}
      <div>
        <h1 className="gradient-text" style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0, letterSpacing: '-0.025em' }}>
          Consul Health
        </h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '6px', fontSize: '0.9rem' }}>
          Service mesh health, node status, and KV store monitoring.
        </p>
      </div>

      {/* Placeholder card */}
      <div
        className="glass-card"
        style={{ padding: '56px 40px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}
      >
        {/* Background glow */}
        <div
          style={{
            position: 'absolute', top: '-80px', left: '50%', transform: 'translateX(-50%)',
            width: '280px', height: '280px', borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(16,185,129,0.1), transparent 70%)',
            pointerEvents: 'none',
          }}
        />

        {/* Icon */}
        <div
          style={{
            width: '64px', height: '64px', borderRadius: '16px',
            background: 'linear-gradient(135deg, #059669, #10b981)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 22px',
            boxShadow: '0 8px 32px rgba(16,185,129,0.32)',
          }}
        >
          <FontAwesomeIcon icon={faHeartPulse} style={{ width: '28px', height: '28px', color: 'white' }} />
        </div>

        <h2 style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 10px' }}>
          Coming Soon
        </h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '500px', margin: '0 auto 44px', lineHeight: 1.65, fontSize: '0.9rem' }}>
          A dedicated health dashboard is in progress. It will give you a full view into your Consul service mesh,
          node health, and KV store checks — all in one place.
        </p>

        {/* Feature preview chips */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', maxWidth: '640px', margin: '0 auto' }}>
          {features.map((f) => (
            <div
              key={f.label}
              style={{
                padding: '20px 16px', borderRadius: '11px', textAlign: 'left',
                background: 'rgba(0,0,0,0.03)',
                border: '1px solid rgba(0,0,0,0.07)',
              }}
            >
              <div
                style={{
                  width: '32px', height: '32px', borderRadius: '8px',
                  background: 'rgba(16,185,129,0.14)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: '12px',
                }}
              >
                <FontAwesomeIcon icon={f.icon} style={{ width: '14px', height: '14px', color: '#10b981' }} />
              </div>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                {f.label}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                {f.desc}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
