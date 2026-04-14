'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCube, faHeartPulse, faTachometerAlt, faCog, faUsers, faUserGroup, faShieldHalved, faRightFromBracket } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '@/context/AuthContext';

const navItems = [
  { label: 'Dashboard',     href: '/',        icon: faTachometerAlt },
  { label: 'Nomad Jobs',    href: '/jobs',    icon: faCube },
  { label: 'Consul Health', href: '/health',  icon: faHeartPulse },
  { label: 'Settings',      href: '/settings', icon: faCog },
];

const adminNavItems = [
  { label: 'Users',  href: '/admin/users',  icon: faUsers },
  { label: 'Groups', href: '/admin/groups', icon: faUserGroup },
  { label: 'Roles',  href: '/admin/roles',  icon: faShieldHalved },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const initials = user?.name
    ? user.name.split(' ').map((p: string) => p[0]).join('').toUpperCase().slice(0, 2)
    : user?.email?.slice(0, 2).toUpperCase() ?? '??';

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

        {/* Admin section */}
        {user?.isAdmin && (
          <>
            <div
              style={{
                fontSize: '0.64rem',
                fontWeight: 600,
                letterSpacing: '0.11em',
                textTransform: 'uppercase',
                color: 'rgba(15,23,42,0.28)',
                padding: '0 12px',
                marginTop: '20px',
                marginBottom: '8px',
              }}
            >
              Admin
            </div>
            {adminNavItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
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
          </>
        )}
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
            {initials}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'rgba(15,23,42,0.88)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.name ?? user?.email ?? 'Loading…'}
            </div>
            <div style={{ fontSize: '0.7rem', color: 'rgba(15,23,42,0.45)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user?.email ?? ''}
            </div>
          </div>
          <button
            onClick={logout}
            title="Sign out"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(15,23,42,0.35)', padding: '4px', borderRadius: '5px', flexShrink: 0, transition: 'color 0.15s' }}
            onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = '#ef4444'; }}
            onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(15,23,42,0.35)'; }}
          >
            <FontAwesomeIcon icon={faRightFromBracket} style={{ width: '14px' }} />
          </button>
        </div>
      </div>
    </aside>
  );
}