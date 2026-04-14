'use client';

import { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSave, faCheckCircle, faServer, faNetworkWired, faKey, faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';

export default function SettingsPage() {
  const [nomadUrl, setNomadUrl] = useState('');
  const [consulUrl, setConsulUrl] = useState('');
  const [nomadToken, setNomadToken] = useState('');
  const [consulToken, setConsulToken] = useState('');
  const [showNomadToken, setShowNomadToken] = useState(false);
  const [showConsulToken, setShowConsulToken] = useState(false);
  const [hasNomadToken, setHasNomadToken] = useState(false);
  const [hasConsulToken, setHasConsulToken] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/user/settings')
      .then((r) => r.json())
      .then((data) => {
        setNomadUrl(data.nomad_url ?? '');
        setConsulUrl(data.consul_url ?? '');
        setHasNomadToken(!!data.has_nomad_token);
        setHasConsulToken(!!data.has_consul_token);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    setError(null);
    const patch: Record<string, string> = { nomad_url: nomadUrl, consul_url: consulUrl };
    // Only update tokens if user typed something; empty string clears them
    if (nomadToken !== '') patch.nomad_token = nomadToken;
    if (consulToken !== '') patch.consul_token = consulToken;

    try {
      const res = await fetch('/api/user/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to save');
      setHasNomadToken(!!data.has_nomad_token);
      setHasConsulToken(!!data.has_consul_token);
      setNomadToken('');
      setConsulToken('');
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', color: 'var(--text-muted)', fontSize: '0.875rem' }}>Loading settings…</div>;
  }

  return (
    <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Page header */}
      <div>
        <h1 className="gradient-text" style={{ fontSize: '1.6rem', fontWeight: 700, margin: 0, letterSpacing: '-0.025em' }}>
          Settings
        </h1>
        <p style={{ color: 'var(--text-muted)', marginTop: '6px', fontSize: '0.9rem' }}>
          Configure your Nomad and Consul connection settings. These are saved per account.
        </p>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', borderRadius: '10px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#f87171', fontSize: '0.875rem' }}>
          ⚠ {error}
        </div>
      )}

      {/* Form card */}
      <div className="glass-card" style={{ padding: '32px', maxWidth: '640px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '2px', background: 'linear-gradient(90deg, #7c3aed, #a855f7)' }} />

        <h2 style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'rgba(15,23,42,0.8)', margin: '0 0 26px' }}>
          Connection Settings
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
          {/* Nomad URL */}
          <div>
            <label htmlFor="settings-nomad-url" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px' }}>
              <FontAwesomeIcon icon={faServer} style={{ width: '12px', color: '#a78bfa' }} />
              Nomad API URL
            </label>
            <input
              id="settings-nomad-url"
              type="text"
              value={nomadUrl}
              onChange={(e) => setNomadUrl(e.target.value)}
              className="glass-input"
              style={{ width: '100%', padding: '10px 14px', fontSize: '0.875rem', borderRadius: '10px', fontFamily: 'var(--font-jbmono, monospace)' }}
              placeholder="http://192.168.1.100:4646"
            />
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              The HTTP address of your Nomad agent (including port).
            </p>
          </div>

          {/* Nomad Token */}
          <div>
            <label htmlFor="settings-nomad-token" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px' }}>
              <FontAwesomeIcon icon={faKey} style={{ width: '12px', color: '#a78bfa' }} />
              Nomad ACL Token
              {hasNomadToken && <span style={{ fontSize: '0.72rem', padding: '2px 7px', borderRadius: '5px', background: 'rgba(16,185,129,0.1)', color: '#10b981', marginLeft: '6px' }}>Token set</span>}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="settings-nomad-token"
                type={showNomadToken ? 'text' : 'password'}
                value={nomadToken}
                onChange={(e) => setNomadToken(e.target.value)}
                className="glass-input"
                style={{ width: '100%', padding: '10px 40px 10px 14px', fontSize: '0.875rem', borderRadius: '10px', fontFamily: 'var(--font-jbmono, monospace)' }}
                placeholder={hasNomadToken ? '••••••• (enter to replace)' : 'Enter Nomad ACL token…'}
              />
              <button
                type="button"
                onClick={() => setShowNomadToken(!showNomadToken)}
                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '2px' }}
              >
                <FontAwesomeIcon icon={showNomadToken ? faEyeSlash : faEye} style={{ width: '13px' }} />
              </button>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              Leave blank to keep the existing token. Set to empty to clear it.
            </p>
          </div>

          {/* Consul URL */}
          <div>
            <label htmlFor="settings-consul-url" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px' }}>
              <FontAwesomeIcon icon={faNetworkWired} style={{ width: '12px', color: '#a78bfa' }} />
              Consul API URL
            </label>
            <input
              id="settings-consul-url"
              type="text"
              value={consulUrl}
              onChange={(e) => setConsulUrl(e.target.value)}
              className="glass-input"
              style={{ width: '100%', padding: '10px 14px', fontSize: '0.875rem', borderRadius: '10px', fontFamily: 'var(--font-jbmono, monospace)' }}
              placeholder="http://192.168.1.100:8500"
            />
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px' }}>
              The HTTP address of your Consul agent (including port).
            </p>
          </div>

          {/* Consul Token */}
          <div>
            <label htmlFor="settings-consul-token" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--text-secondary)', marginBottom: '8px' }}>
              <FontAwesomeIcon icon={faKey} style={{ width: '12px', color: '#a78bfa' }} />
              Consul ACL Token
              {hasConsulToken && <span style={{ fontSize: '0.72rem', padding: '2px 7px', borderRadius: '5px', background: 'rgba(16,185,129,0.1)', color: '#10b981', marginLeft: '6px' }}>Token set</span>}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="settings-consul-token"
                type={showConsulToken ? 'text' : 'password'}
                value={consulToken}
                onChange={(e) => setConsulToken(e.target.value)}
                className="glass-input"
                style={{ width: '100%', padding: '10px 40px 10px 14px', fontSize: '0.875rem', borderRadius: '10px', fontFamily: 'var(--font-jbmono, monospace)' }}
                placeholder={hasConsulToken ? '••••••• (enter to replace)' : 'Enter Consul ACL token…'}
              />
              <button
                type="button"
                onClick={() => setShowConsulToken(!showConsulToken)}
                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '2px' }}
              >
                <FontAwesomeIcon icon={showConsulToken ? faEyeSlash : faEye} style={{ width: '13px' }} />
              </button>
            </div>
          </div>

          {/* Save row */}
          <div style={{ paddingTop: '8px', borderTop: '1px solid rgba(0,0,0,0.07)', display: 'flex', alignItems: 'center', gap: '16px' }}>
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
