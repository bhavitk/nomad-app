'use client';

import { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSave, faCheckCircle, faServer, faNetworkWired } from '@fortawesome/free-solid-svg-icons';

export default function SettingsPage() {
  const [nomadUrl, setNomadUrl] = useState('http://localhost:4646');
  const [consulUrl, setConsulUrl] = useState('http://localhost:8500');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setNomadUrl(localStorage.getItem('nomad_url') || 'http://localhost:4646');
    setConsulUrl(localStorage.getItem('consul_url') || 'http://localhost:8500');
  }, []);

  const handleSave = () => {
    localStorage.setItem('nomad_url', nomadUrl);
    localStorage.setItem('consul_url', consulUrl);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Page header */}
      <div>
        <h1 className="gradient-text" style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0, letterSpacing: '-0.025em' }}>
          Settings
        </h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '6px', fontSize: '0.9rem' }}>
          Configure your Nomad and Consul connection endpoints.
        </p>
      </div>

      {/* Form card */}
      <div
        className="glass-card"
        style={{ padding: '32px', maxWidth: '600px', position: 'relative', overflow: 'hidden' }}
      >
        {/* Top gradient stripe */}
        <div
          style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: '2px',
            background: 'linear-gradient(90deg, #7c3aed, #a855f7)',
          }}
        />

        <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'rgba(15,23,42,0.8)', margin: '0 0 26px' }}>
          Connection Settings
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          {/* Nomad URL */}
          <div>
            <label
              htmlFor="settings-nomad-url"
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)',
                marginBottom: '8px',
              }}
            >
              <FontAwesomeIcon icon={faServer} style={{ width: '12px', color: '#a78bfa' }} />
              Nomad API URL
            </label>
            <input
              id="settings-nomad-url"
              type="text"
              value={nomadUrl}
              onChange={(e) => setNomadUrl(e.target.value)}
              className="glass-input"
              style={{
                width: '100%',
                padding: '10px 14px',
                fontSize: '0.875rem',
                borderRadius: '10px',
                fontFamily: 'var(--font-jbmono, monospace)',
              }}
              placeholder="http://192.168.1.100:4646"
            />
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              The HTTP address of your Nomad agent (including port).
            </p>
          </div>

          {/* Consul URL */}
          <div>
            <label
              htmlFor="settings-consul-url"
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)',
                marginBottom: '8px',
              }}
            >
              <FontAwesomeIcon icon={faNetworkWired} style={{ width: '12px', color: '#a78bfa' }} />
              Consul API URL
            </label>
            <input
              id="settings-consul-url"
              type="text"
              value={consulUrl}
              onChange={(e) => setConsulUrl(e.target.value)}
              className="glass-input"
              style={{
                width: '100%',
                padding: '10px 14px',
                fontSize: '0.875rem',
                borderRadius: '10px',
                fontFamily: 'var(--font-jbmono, monospace)',
              }}
              placeholder="http://192.168.1.100:8500"
            />
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              The HTTP address of your Consul agent (including port).
            </p>
          </div>

          {/* Save row */}
          <div
            style={{
              paddingTop: '8px',
              borderTop: '1px solid rgba(0,0,0,0.07)',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
            }}
          >
            <button
              id="settings-save-btn"
              onClick={handleSave}
              className="btn-primary"
              style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 22px', fontSize: '0.875rem' }}
            >
              <FontAwesomeIcon icon={faSave} style={{ width: '14px' }} />
              Save Configuration
            </button>

            {saved && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#10b981', fontSize: '0.8125rem', fontWeight: 500 }}>
                <FontAwesomeIcon icon={faCheckCircle} style={{ width: '14px' }} />
                Settings saved!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
