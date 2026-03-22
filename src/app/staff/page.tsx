'use client';

import { useEffect, useState } from 'react';
import { Users, Award, Clock, User } from 'lucide-react';

interface StaffMember {
  id: string;
  employeeCode: string;
  name: string;
  level: string;
  phone: string | null;
  certExpiry: string | null;
  active: boolean;
  location: { name: string };
  assignments: Array<{ id: string; order: { status: string } }>;
  workLogs: Array<{ hours: number; date: string }>;
}

export default function StaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);

  useEffect(() => {
    fetch('/api/staff').then((r) => r.json()).then((d) => setStaff(d.data || []));
  }, []);

  return (
    <div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 0.25rem' }}>Nhân Sự</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
        {staff.length} nhân viên · {staff.filter((s) => s.level === 'LEVEL_2').length} Level 2
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
        {staff.map((s) => (
          <div key={s.id} className="card animate-slide-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  background: s.level === 'LEVEL_2' ? 'linear-gradient(135deg, #f59e0b, #ef4444)' : 'linear-gradient(135deg, #3b82f6, #06b6d4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <User size={20} color="white" />
              </div>
              <div>
                <div style={{ fontWeight: 600 }}>{s.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{s.employeeCode} · {s.location.name}</div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{
                padding: '0.15rem 0.5rem',
                borderRadius: 6,
                fontSize: '0.7rem',
                fontWeight: 700,
                background: s.level === 'LEVEL_2' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(59, 130, 246, 0.15)',
                color: s.level === 'LEVEL_2' ? 'var(--accent-amber)' : 'var(--accent-blue)',
                border: `1px solid ${s.level === 'LEVEL_2' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(59, 130, 246, 0.3)'}`,
              }}>
                {s.level.replace('_', ' ')}
              </span>

              {s.assignments.length > 0 && (
                <span style={{ padding: '0.15rem 0.5rem', borderRadius: 6, fontSize: '0.7rem', background: 'rgba(139, 92, 246, 0.15)', color: 'var(--accent-purple)', border: '1px solid rgba(139, 92, 246, 0.3)' }}>
                  {s.assignments.length} nhiệm vụ
                </span>
              )}
            </div>

            {s.phone && (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                📞 {s.phone}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
