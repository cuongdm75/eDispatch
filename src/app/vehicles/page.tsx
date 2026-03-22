'use client';

import { useEffect, useState } from 'react';
import { Truck, Fuel, ShieldCheck, MapPin, AlertTriangle } from 'lucide-react';

interface VehicleData {
  id: string;
  name: string;
  plateNumber: string;
  type: string;
  fuelType: string;
  lat: number | null;
  lng: number | null;
  lastPing: string | null;
  location: { name: string };
  inspections: Array<{ status: string; date: string }>;
  fuelInventory: Array<{ currentLevel: number; maxCapacity: number }>;
  assignments: Array<{ id: string }>;
}

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<VehicleData[]>([]);

  useEffect(() => {
    fetch('/api/vehicles').then((r) => r.json()).then((d) => setVehicles(d.data || []));
  }, []);

  return (
    <div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 0.25rem' }}>Phương Tiện</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
        {vehicles.length} xe · {vehicles.filter((v) => v.type === 'TANKER_TRUCK').length} bồn · {vehicles.filter((v) => v.type === 'HYDRANT_DISPENSER').length} hydrant
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
        {vehicles.map((v) => {
          const inspection = v.inspections?.[0];
          const fuel = v.fuelInventory?.[0];
          const fuelPercent = fuel ? (fuel.currentLevel / fuel.maxCapacity) * 100 : 0;
          const isPassed = inspection?.status === 'PASSED';

          return (
            <div key={v.id} className="card animate-slide-in">
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      background: v.type === 'TANKER_TRUCK' ? 'var(--gradient-amber)' : 'var(--gradient-blue)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Truck size={20} color="white" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600 }}>{v.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{v.plateNumber}</div>
                  </div>
                </div>

                {isPassed ? (
                  <ShieldCheck size={20} color="var(--accent-emerald)" />
                ) : (
                  <AlertTriangle size={20} color="var(--accent-red)" />
                )}
              </div>

              {/* Fuel gauge */}
              {fuel && (
                <div style={{ marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Nhiên liệu</span>
                    <span style={{ color: fuelPercent < 20 ? 'var(--accent-red)' : 'var(--text-secondary)' }}>
                      {Math.round(fuelPercent)}%
                    </span>
                  </div>
                  <div style={{ height: 6, borderRadius: 3, background: 'var(--bg-primary)' }}>
                    <div
                      style={{
                        height: '100%',
                        borderRadius: 3,
                        width: `${fuelPercent}%`,
                        background: fuelPercent < 20 ? 'var(--accent-red)' : fuelPercent < 50 ? 'var(--accent-amber)' : 'var(--accent-emerald)',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', fontSize: '0.7rem' }}>
                <span style={{ padding: '0.15rem 0.5rem', borderRadius: 6, background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-blue)' }}>
                  {v.type === 'TANKER_TRUCK' ? 'Xe Bồn' : 'Hydrant'}
                </span>
                <span style={{ padding: '0.15rem 0.5rem', borderRadius: 6, background: 'rgba(6, 182, 212, 0.1)', color: 'var(--accent-cyan)' }}>
                  {v.fuelType}
                </span>
                {v.lat && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 2, color: 'var(--text-muted)' }}>
                    <MapPin size={10} /> GPS
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
