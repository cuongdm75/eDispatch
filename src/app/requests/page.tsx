'use client';

import { useEffect, useState } from 'react';
import { MessageSquare, Phone, Mail, ArrowRight } from 'lucide-react';

interface Request {
  id: string;
  channel: string;
  senderName: string;
  senderContact: string | null;
  content: string;
  flightRef: string | null;
  isConverted: boolean;
  createdAt: string;
}

const CHANNEL_ICONS: Record<string, { icon: React.ElementType; color: string }> = {
  ZALO: { icon: MessageSquare, color: '#0068ff' },
  PHONE: { icon: Phone, color: 'var(--accent-emerald)' },
  EMAIL: { icon: Mail, color: 'var(--accent-amber)' },
};

export default function RequestsPage() {
  const [requests, setRequests] = useState<Request[]>([]);

  useEffect(() => {
    fetch('/api/requests').then((r) => r.json()).then((d) => setRequests(d.data || []));
  }, []);

  return (
    <div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: '0 0 0.25rem' }}>Yêu Cầu</h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
        {requests.length} yêu cầu · {requests.filter((r) => !r.isConverted).length} chưa xử lý
      </p>

      <div style={{ display: 'grid', gap: '0.75rem' }}>
        {requests.map((req) => {
          const ch = CHANNEL_ICONS[req.channel] || CHANNEL_ICONS.PHONE;
          const Icon = ch.icon;
          return (
            <div key={req.id} className="card animate-slide-in" style={{ display: 'flex', gap: '1rem' }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                background: `${ch.color}20`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <Icon size={20} color={ch.color} />
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 600 }}>{req.senderName}</span>
                  <span style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', borderRadius: 4, background: `${ch.color}20`, color: ch.color }}>
                    {req.channel}
                  </span>
                  {req.flightRef && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--accent-cyan)' }}>✈ {req.flightRef}</span>
                  )}
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.25rem 0 0' }}>{req.content}</p>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  {new Date(req.createdAt).toLocaleString('vi-VN')}
                </div>
              </div>

              {!req.isConverted && (
                <button className="btn btn-outline" style={{ flexShrink: 0, fontSize: '0.75rem' }}>
                  <ArrowRight size={14} /> Tạo lệnh
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
