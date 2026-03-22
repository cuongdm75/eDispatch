'use client';

import { useEffect, useState } from 'react';
import { Plane, Clock, MapPin, Filter } from 'lucide-react';

interface Flight {
  id: string;
  flightNumber: string;
  airline: string;
  flightType: string;
  fuelingLevel: string;
  origin: string;
  destination: string;
  scheduledArrival: string | null;
  scheduledDeparture: string | null;
  estimatedFuelKg: number | null;
  flightTracking: Array<{ status: string; bay: string | null; eta: string | null }>;
  fuelingOrders: Array<{ id: string; status: string }>;
}

const TYPE_COLORS: Record<string, string> = {
  VIP: 'var(--accent-amber)',
  CHARTER: 'var(--accent-purple)',
  FIXED: 'var(--accent-blue)',
  SEASONAL: 'var(--text-muted)',
};

export default function FlightsPage() {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetch('/api/flights')
      .then((r) => r.json())
      .then((d) => setFlights(d.data || []));
  }, []);

  const filtered = filter ? flights.filter((f) => f.flightType === filter) : flights;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Lịch Bay</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: '0.25rem 0 0' }}>
            {flights.length} chuyến bay hôm nay
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {['', 'VIP', 'CHARTER', 'FIXED', 'SEASONAL'].map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={filter === t ? 'btn btn-primary' : 'btn btn-outline'}
              style={{ fontSize: '0.75rem', padding: '0.375rem 0.75rem' }}
            >
              <Filter size={12} />
              {t || 'Tất cả'}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gap: '0.75rem' }}>
        {filtered.map((f) => {
          const tracking = f.flightTracking?.[0];
          return (
            <div key={f.id} className="card animate-slide-in" style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  background: `${TYPE_COLORS[f.flightType] || 'var(--accent-blue)'}20`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Plane size={20} color={TYPE_COLORS[f.flightType]} />
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 700, fontSize: '1rem' }}>{f.flightNumber}</span>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: TYPE_COLORS[f.flightType], letterSpacing: '0.05em' }}>
                    {f.flightType}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>({f.fuelingLevel})</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                  {f.airline} · {f.origin} → {f.destination}
                </div>
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  <Clock size={14} />
                  {f.scheduledArrival ? new Date(f.scheduledArrival).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—'}
                </div>
                {tracking?.bay && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent-cyan)', fontSize: '0.75rem', marginTop: 2 }}>
                    <MapPin size={12} />
                    Bay {tracking.bay}
                  </div>
                )}
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                {tracking && (
                  <span className={`status-${tracking.status.toLowerCase()}`} style={{ padding: '0.2rem 0.5rem', borderRadius: 6, fontSize: '0.7rem', fontWeight: 600 }}>
                    {tracking.status}
                  </span>
                )}
                {f.estimatedFuelKg && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {(f.estimatedFuelKg / 1000).toFixed(1)}t fuel
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            Chưa có lịch bay. POST /api/seed để tạo dữ liệu demo.
          </div>
        )}
      </div>
    </div>
  );
}
