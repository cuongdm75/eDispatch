'use client';

import { useEffect, useState } from 'react';
import { Wifi, WifiOff, RefreshCw, Radar, Database, ExternalLink, AlertCircle } from 'lucide-react';
import Link from 'next/link';

interface SystemStatus {
  mcp: Array<{ system: string; status: string; lastChecked: string }>;
  flightTracking: Array<{ source: string; status: string; mode: string; message?: string }>;
}

export default function SystemsPage() {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStatus = () => {
    setLoading(true);
    fetch('/api/systems')
      .then((r) => r.json())
      .then((d) => setStatus(d.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadStatus(); }, []);

  const getStatusIcon = (s: string) => {
    if (s === 'ok') return <Wifi size={18} color="var(--accent-emerald)" />;
    if (s === 'disabled') return <WifiOff size={18} color="var(--text-muted)" />;
    return <AlertCircle size={18} color="var(--accent-red)" />;
  };

  const getStatusClass = (s: string) => {
    if (s === 'ok') return 'status-passed';
    if (s === 'disabled') return 'status-pending';
    return 'status-failed';
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Hệ Thống</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: '0.25rem 0 0' }}>
            Trạng thái kết nối MCP và tracking
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link href="/systems/flight-test" className="btn btn-outline" style={{ textDecoration: 'none' }}>
            <Radar size={14} /> Flight Test <ExternalLink size={12} />
          </Link>
          <button className="btn btn-outline" onClick={loadStatus} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'pulse-dot' : ''} /> Kiểm tra
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* MCP Connectors */}
        <div>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Database size={16} /> MCP Connectors
          </h3>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {(status?.mcp || []).map((s) => (
              <div key={s.system} className="card" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {s.status === 'ok' ? (
                  <Wifi size={18} color="var(--accent-emerald)" />
                ) : (
                  <WifiOff size={18} color="var(--accent-red)" />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{s.system}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Mock mode</div>
                </div>
                <span className={s.status === 'ok' ? 'status-passed' : 'status-failed'} style={{ padding: '0.15rem 0.5rem', borderRadius: 6, fontSize: '0.7rem', fontWeight: 600 }}>
                  {s.status.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Flight Tracking */}
        <div>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Radar size={16} /> Flight Tracking
          </h3>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {(status?.flightTracking || []).map((s) => (
              <div key={s.source} className="card" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {getStatusIcon(s.status)}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{s.source}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                    {s.mode} mode{s.message ? ` — ${s.message}` : ''}
                  </div>
                </div>
                <span className={getStatusClass(s.status)} style={{ padding: '0.15rem 0.5rem', borderRadius: 6, fontSize: '0.7rem', fontWeight: 600 }}>
                  {s.status.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

