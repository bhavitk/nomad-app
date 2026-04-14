'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCube, faHeartPulse, faTachometerAlt, faCog } from '@fortawesome/free-solid-svg-icons';

const navItems = [
  { label: 'Dashboard',     href: '/',        icon: faTachometerAlt },
  { label: 'Nomad Jobs',    href: '/jobs',    icon: faCube },
  { label: 'Consul Health', href: '/health',  icon: faHeartPulse },
  { label: 'Settings',      href: '/settings', icon: faCog },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      style={{
        width: '256px',
        background: 'rgba(255, 255, 255, 0.92)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        borderRight: '1px solid rgba(0,0,0,0.08)',
        height: '100vh',
        position: 'fixed',
        top: 0,
        left: 0,
        display: 'flex',
        flexDirection: 'column',
        zIndex: 50,
      }}
    >
      {/* ── Logo ── */}
      <div
        style={{
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          padding: '0 20px',
          borderBottom: '1px solid rgba(0,0,0,0.07)',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '9px',
              background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 20px rgba(124,58,237,0.45)',
              flexShrink: 0,
            }}
          >
            <FontAwesomeIcon icon={faCube} style={{ width: '16px', height: '16px', color: 'white' }} />
          </div>
          <span
            style={{
              fontWeight: 700,
              fontSize: '1rem',
              letterSpacing: '-0.02em',
              background: 'linear-gradient(135deg, #c4b5fd, #e879f9)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            NomadManager
          </span>
        </div>
      </div>

      {/* ── Navigation ── */}
      <nav
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '18px 10px',
          display: 'flex',
          flexDirection: 'column',
          gap: '2px',
        }}
      >
        <div
          style={{
            fontSize: '0.64rem',
            fontWeight: 600,
            letterSpacing: '0.11em',
            textTransform: 'uppercase',
            color: 'rgba(15,23,42,0.28)',
            padding: '0 12px',
            marginBottom: '8px',
          }}
        >
          Navigation
        </div>

        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`nav-item${isActive ? ' active' : ''}`}
            >
              <div className="nav-icon">
                <FontAwesomeIcon icon={item.icon} className="nav-icon-fa" />
              </div>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* ── User Card ── */}
      <div
        style={{
          padding: '14px 10px',
          borderTop: '1px solid rgba(0,0,0,0.07)',
          flexShrink: 0,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '11px 12px',
            borderRadius: '10px',
            background: 'rgba(0,0,0,0.04)',
            border: '1px solid rgba(0,0,0,0.07)',
          }}
        >
          <div
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.72rem',
              fontWeight: 700,
              color: 'white',
              flexShrink: 0,
            }}
          >
            AD
          </div>
          <div>
            <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'rgba(15,23,42,0.88)' }}>
              Admin User
            </div>
            <div style={{ fontSize: '0.7rem', color: 'rgba(15,23,42,0.45)' }}>
              admin@system.local
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
