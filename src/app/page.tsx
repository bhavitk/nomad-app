import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faServer,
  faTasks,
  faHeartbeat,
  faExclamationTriangle,
  faArrowUp,
} from '@fortawesome/free-solid-svg-icons';

const stats = [
  {
    label: 'Total Jobs',
    value: '24',
    icon: faTasks,
    gradient: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
    glow: 'rgba(79, 70, 229, 0.35)',
    trend: '+3 this week',
  },
  {
    label: 'Healthy Nodes',
    value: '5/5',
    icon: faServer,
    gradient: 'linear-gradient(135deg, #059669, #10b981)',
    glow: 'rgba(5, 150, 105, 0.35)',
    trend: 'All systems nominal',
  },
  {
    label: 'Consul Checks',
    value: '112',
    icon: faHeartbeat,
    gradient: 'linear-gradient(135deg, #7c3aed, #a855f7)',
    glow: 'rgba(124, 58, 237, 0.35)',
    trend: '+12 registered',
  },
  {
    label: 'Active Alerts',
    value: '2',
    icon: faExclamationTriangle,
    gradient: 'linear-gradient(135deg, #d97706, #f59e0b)',
    glow: 'rgba(217, 119, 6, 0.35)',
    trend: 'Requires attention',
  },
];

export default function Home() {
  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Page header */}
      <div>
        <h1 className="gradient-text" style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0, letterSpacing: '-0.025em' }}>
          Dashboard Overview
        </h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '6px', fontSize: '0.9rem' }}>
          Welcome back. Here&apos;s what&apos;s happening with your clusters today.
        </p>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="glass-card glass-card-lift"
            style={{ padding: '22px', position: 'relative', overflow: 'hidden' }}
          >
            {/* Top gradient stripe */}
            <div
              style={{
                position: 'absolute',
                top: 0, left: 0, right: 0,
                height: '2px',
                background: stat.gradient,
              }}
            />

            {/* Icon */}
            <div
              style={{
                width: '42px', height: '42px',
                borderRadius: '11px',
                background: stat.gradient,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: `0 4px 18px ${stat.glow}`,
                marginBottom: '18px',
              }}
            >
              <FontAwesomeIcon icon={stat.icon} style={{ width: '18px', height: '18px', color: 'white' }} />
            </div>

            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 500, marginBottom: '4px' }}>
              {stat.label}
            </div>
            <div style={{ fontSize: '1.85rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.15 }}>
              {stat.value}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '10px', fontSize: '0.7rem', color: 'rgba(15,23,42,0.4)' }}>
              <FontAwesomeIcon icon={faArrowUp} style={{ width: '9px', height: '9px' }} />
              {stat.trend}
            </div>
          </div>
        ))}
      </div>

      {/* Coming soon card */}
      <div className="glass-card" style={{ padding: '52px 40px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        {/* Background glow orb */}
        <div
          style={{
            position: 'absolute',
            top: '-80px', left: '50%', transform: 'translateX(-50%)',
            width: '240px', height: '240px',
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(124,58,237,0.12), transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            width: '56px', height: '56px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 20px',
            boxShadow: '0 8px 28px rgba(124,58,237,0.45)',
          }}
        >
          <FontAwesomeIcon icon={faTasks} style={{ width: '24px', height: '24px', color: 'white' }} />
        </div>
        <h2 style={{ fontSize: '1.15rem', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 10px' }}>
          More features coming soon
        </h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '420px', margin: '0 auto', fontSize: '0.875rem', lineHeight: 1.65 }}>
          We&apos;re building out the rest of the application. Use the sidebar to explore what&apos;s already live!
        </p>
      </div>
    </div>
  );
}
