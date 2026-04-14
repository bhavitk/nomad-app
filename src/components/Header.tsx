'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBell, faSearch, faQuestionCircle } from '@fortawesome/free-solid-svg-icons';

export default function Header() {
  return (
    <header
      style={{
        height: '64px',
        background: 'rgba(255, 255, 255, 0.88)',
        backdropFilter: 'blur(20px) saturate(180%)',
        WebkitBackdropFilter: 'blur(20px) saturate(180%)',
        borderBottom: '1px solid rgba(0,0,0,0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 28px',
        position: 'sticky',
        top: 0,
        zIndex: 40,
        flexShrink: 0,
      }}
    >
      {/* Search */}
      <div style={{ flex: 1 }}>
        <div style={{ position: 'relative', maxWidth: '380px' }}>
          <FontAwesomeIcon
            icon={faSearch}
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'rgba(15,23,42,0.3)',
              width: '13px',
              height: '13px',
              pointerEvents: 'none',
            }}
          />
          <input
            id="header-search"
            type="text"
            placeholder="Search jobs, nodes, allocations…"
            className="glass-input"
            style={{
              width: '100%',
              padding: '9px 14px 9px 36px',
              fontSize: '0.8125rem',
              borderRadius: '10px',
            }}
          />
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
        {/* Notification bell */}
        <button id="header-notifications" className="header-btn" title="Notifications">
          <span
            style={{
              position: 'absolute',
              top: '6px',
              right: '6px',
              width: '8px',
              height: '8px',
            }}
          >
            <span
              className="animate-ping"
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                background: '#a855f7',
                opacity: 0.75,
              }}
            />
            <span
              style={{
                position: 'relative',
                display: 'block',
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: '#a855f7',
                boxShadow: '0 0 8px #a855f7',
              }}
            />
          </span>
          <FontAwesomeIcon icon={faBell} style={{ width: '17px', height: '17px' }} />
        </button>

        {/* Help */}
        <button id="header-help" className="header-btn" title="Help">
          <FontAwesomeIcon icon={faQuestionCircle} style={{ width: '17px', height: '17px' }} />
        </button>

        {/* Divider */}
        <div
          style={{
            width: '1px',
            height: '22px',
            background: 'rgba(0,0,0,0.1)',
            margin: '0 8px',
          }}
        />

        {/* User avatar */}
        <div
          id="header-user-avatar"
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #7c3aed, #a855f7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.7rem',
            fontWeight: 700,
            color: 'white',
            cursor: 'pointer',
            boxShadow: '0 0 0 2px rgba(168,85,247,0.3)',
            flexShrink: 0,
          }}
          title="Admin User"
        >
          AD
        </div>
      </div>
    </header>
  );
}
