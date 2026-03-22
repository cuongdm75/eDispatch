'use client';

import { useEffect, useState } from 'react';
import { Play, CheckCircle, Clock, AlertTriangle, Zap } from 'lucide-react';

interface Order {
  id: string;
  status: string;
  priority: number;
  scheduledTime: string;
  fuelType: string;
  estimatedFuelKg: number | null;
  flight: { flightNumber: string; airline: string; flightType: string };
  assignments: Array<{
    id: string;
    staff: { name: string; level: string };
    vehicle: { name: string; type: string };
    ticket: { status: string } | null;
  }>;
}

export default function DispatchPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [dispatching, setDispatching] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const loadOrders = () => {
    fetch('/api/orders').then((r) => r.json()).then((d) => setOrders(d.data || []));
  };

  useEffect(() => { loadOrders(); }, []);

  const handleAutoDispatch = async () => {
    setDispatching(true);
    setResult(null);
    try {
      // Get first location
      const locRes = await fetch('/api/flights').then((r) => r.json());
      const locationId = locRes.data?.[0]?.locationId;
      if (!locationId) { setResult('Không tìm thấy location. Chạy POST /api/seed trước.'); return; }

      const res = await fetch('/api/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationId }),
      });
      const data = await res.json();
      setResult(`Tạo ${data.data.ordersCreated} lệnh, phân công ${data.data.assignmentsMade} assignment. ${data.data.errors.length > 0 ? `Lỗi: ${data.data.errors.join(', ')}` : ''} ${data.data.misfuelBlocked.length > 0 ? `Chặn misfuel: ${data.data.misfuelBlocked.length}` : ''}`);
      loadOrders();
    } catch { setResult('Lỗi dispatch'); }
    setDispatching(false);
  };

  const statusIcon = (s: string) => {
    if (s === 'PENDING') return <Clock size={14} color="var(--accent-amber)" />;
    if (s === 'ASSIGNED') return <Play size={14} color="var(--accent-blue)" />;
    if (s === 'IN_PROGRESS') return <Zap size={14} color="var(--accent-purple)" />;
    if (s === 'COMPLETED') return <CheckCircle size={14} color="var(--accent-emerald)" />;
    return <AlertTriangle size={14} color="var(--accent-red)" />;
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Điều Phối</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: '0.25rem 0 0' }}>
            {orders.length} lệnh tra nạp · {orders.filter((o) => o.status === 'PENDING').length} chờ phân công
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleAutoDispatch} disabled={dispatching}>
          <Zap size={16} />
          {dispatching ? 'Đang xử lý...' : 'Auto Dispatch'}
        </button>
      </div>

      {result && (
        <div className="card animate-slide-in" style={{ marginBottom: '1rem', borderColor: 'rgba(16, 185, 129, 0.3)', background: 'rgba(16, 185, 129, 0.05)' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--accent-emerald)' }}>{result}</div>
        </div>
      )}

      <div style={{ display: 'grid', gap: '0.5rem' }}>
        {orders.map((order) => (
          <div key={order.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 100 }}>
              {statusIcon(order.status)}
              <span className={`status-${order.status.toLowerCase().replace('_', '-')}`} style={{ padding: '0.15rem 0.5rem', borderRadius: 6, fontSize: '0.7rem', fontWeight: 600 }}>
                {order.status}
              </span>
            </div>

            <div style={{ flex: 1 }}>
              <span style={{ fontWeight: 600 }}>{order.flight?.flightNumber}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginLeft: 8 }}>{order.flight?.airline}</span>
            </div>

            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Clock size={14} />
              {new Date(order.scheduledTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
            </div>

            <div style={{ minWidth: 140, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {order.assignments?.[0]?.staff?.name || '—'}
            </div>

            <div style={{ minWidth: 120, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              {order.assignments?.[0]?.vehicle?.name || '—'}
            </div>
          </div>
        ))}

        {orders.length === 0 && (
          <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            Chưa có lệnh. Chạy seed data rồi nhấn Auto Dispatch.
          </div>
        )}
      </div>
    </div>
  );
}
