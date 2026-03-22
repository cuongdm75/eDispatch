'use client';

import { useState } from 'react';
import { Radar, Search, RefreshCw, Plane, Building2, Wifi, WifiOff, AlertCircle } from 'lucide-react';

interface TrackingResult {
  source: string;
  mode: string;
  data: Record<string, unknown> | Record<string, unknown>[] | null;
  error?: string;
}

interface HealthItem {
  source: string;
  status: string;
  mode: string;
  message?: string;
}

interface TestResponse {
  query: { type: string; flight?: string; airport?: string; direction?: string } | null;
  mode: string;
  health: HealthItem[];
  results: TrackingResult[];
  timestamp: string;
  usage?: { examples: string[] };
}

export default function FlightTestPage() {
  const [queryType, setQueryType] = useState<'flight' | 'airport'>('airport');
  const [input, setInput] = useState('VVTS');
  const [direction, setDirection] = useState<'arrival' | 'departure'>('arrival');
  const [response, setResponse] = useState<TestResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const runTest = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (queryType === 'flight') {
        params.set('flight', input);
      } else {
        params.set('airport', input);
        params.set('type', direction);
      }
      const res = await fetch(`/api/flight-tracking/test?${params}`);
      const data = await res.json();
      setResponse(data);
    } catch (err) {
      setResponse(null);
    } finally {
      setLoading(false);
    }
  };

  const loadHealth = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/flight-tracking/test');
      const data = await res.json();
      setResponse(data);
    } catch {
      setResponse(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Radar size={24} /> Flight Tracking Test
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: '0.25rem 0 0' }}>
            Thử nghiệm kết nối FlightRadar24, FlightAware, OpenSky Network
          </p>
        </div>
        <button className="btn btn-outline" onClick={loadHealth} disabled={loading}>
          <RefreshCw size={14} className={loading ? 'pulse-dot' : ''} /> Health Check
        </button>
      </div>

      {/* Query Form */}
      <div className="card" style={{ marginBottom: '1rem', padding: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'end', flexWrap: 'wrap' }}>
          <div>
            <label style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Loại truy vấn</label>
            <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.25rem' }}>
              <button
                className={`btn ${queryType === 'airport' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => { setQueryType('airport'); setInput('VVTS'); }}
                style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
              >
                <Building2 size={14} /> Sân bay
              </button>
              <button
                className={`btn ${queryType === 'flight' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => { setQueryType('flight'); setInput('VN123'); }}
                style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
              >
                <Plane size={14} /> Chuyến bay
              </button>
            </div>
          </div>

          <div style={{ flex: 1, minWidth: 200 }}>
            <label style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {queryType === 'airport' ? 'ICAO Code' : 'Flight Number / Callsign'}
            </label>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value.toUpperCase())}
              placeholder={queryType === 'airport' ? 'VVTS, VVNB, KJFK...' : 'VN123, VJ507...'}
              style={{
                width: '100%', marginTop: '0.25rem', padding: '0.4rem 0.75rem',
                border: '1px solid var(--border)', borderRadius: 8,
                background: 'var(--bg-secondary)', color: 'var(--text-primary)',
                fontSize: '0.875rem',
              }}
              onKeyDown={(e) => e.key === 'Enter' && runTest()}
            />
          </div>

          {queryType === 'airport' && (
            <div>
              <label style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Hướng</label>
              <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.25rem' }}>
                <button
                  className={`btn ${direction === 'arrival' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setDirection('arrival')}
                  style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                >
                  Đến
                </button>
                <button
                  className={`btn ${direction === 'departure' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setDirection('departure')}
                  style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                >
                  Đi
                </button>
              </div>
            </div>
          )}

          <button className="btn btn-primary" onClick={runTest} disabled={loading || !input}>
            <Search size={14} /> {loading ? 'Đang truy vấn...' : 'Truy vấn'}
          </button>
        </div>

        <div style={{ marginTop: '0.5rem', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
          <strong>Sân bay VN:</strong> VVTS (Tân Sơn Nhất) · VVNB (Nội Bài) · VVDN (Đà Nẵng) · VVCR (Cam Ranh) · VVPQ (Phú Quốc)
        </div>
      </div>

      {/* Health Status */}
      {response?.health && (
        <div className="card" style={{ marginBottom: '1rem', padding: '1rem' }}>
          <h3 style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
            API Health — Mode: <span style={{ color: 'var(--accent-amber)' }}>{response.mode}</span>
          </h3>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {response.health.map((h) => (
              <div key={h.source} style={{
                display: 'flex', alignItems: 'center', gap: '0.5rem',
                padding: '0.35rem 0.75rem', borderRadius: 8,
                background: h.status === 'ok' ? 'rgba(16,185,129,0.1)' :
                  h.status === 'disabled' ? 'rgba(148,163,184,0.1)' : 'rgba(239,68,68,0.1)',
                border: `1px solid ${h.status === 'ok' ? 'rgba(16,185,129,0.2)' :
                  h.status === 'disabled' ? 'rgba(148,163,184,0.2)' : 'rgba(239,68,68,0.2)'}`,
                fontSize: '0.8rem',
              }}>
                {h.status === 'ok' ? <Wifi size={14} color="var(--accent-emerald)" /> :
                  h.status === 'disabled' ? <WifiOff size={14} color="var(--text-muted)" /> :
                    <AlertCircle size={14} color="var(--accent-red)" />}
                <span style={{ fontWeight: 600 }}>{h.source}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>({h.mode})</span>
                {h.message && <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>— {h.message}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {response?.results && response.results.length > 0 && (
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: `repeat(${Math.min(response.results.length, 3)}, 1fr)` }}>
          {response.results.map((result, i) => (
            <div key={i} className="card" style={{ padding: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 700 }}>{result.source}</h4>
                <span style={{
                  padding: '0.15rem 0.5rem', borderRadius: 6, fontSize: '0.65rem', fontWeight: 600,
                  background: result.mode === 'live' ? 'rgba(16,185,129,0.15)' :
                    result.mode === 'mock' ? 'rgba(148,163,184,0.15)' : 'rgba(239,68,68,0.15)',
                  color: result.mode === 'live' ? 'var(--accent-emerald)' :
                    result.mode === 'mock' ? 'var(--text-muted)' : 'var(--accent-red)',
                }}>
                  {result.mode.toUpperCase()}
                </span>
              </div>

              {result.error && (
                <div style={{ color: 'var(--accent-red)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
                  ⚠️ {result.error}
                </div>
              )}

              {result.data && (
                <pre style={{
                  background: 'var(--bg-secondary)', padding: '0.75rem', borderRadius: 8,
                  fontSize: '0.7rem', lineHeight: 1.6, overflow: 'auto', maxHeight: 400,
                  color: 'var(--text-primary)', border: '1px solid var(--border)',
                  whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                }}>
                  {JSON.stringify(result.data, null, 2)}
                </pre>
              )}

              {!result.data && !result.error && (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontStyle: 'italic' }}>
                  Không có dữ liệu
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Timestamp */}
      {response?.timestamp && (
        <div style={{ textAlign: 'right', fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
          Cập nhật: {new Date(response.timestamp).toLocaleString('vi-VN')}
        </div>
      )}
    </div>
  );
}
