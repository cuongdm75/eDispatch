'use client';

import { useEffect, useState } from 'react';
import {
  Plane,
  Truck,
  Users,
  CheckCircle,
  AlertTriangle,
  Clock,
  Fuel,
  Activity,
} from 'lucide-react';

interface DashboardData {
  orders: { total: number; pending: number; assigned: number; inProgress: number; completed: number; cancelled: number };
  activeStaff: number;
  activeVehicles: number;
  flights: number;
  recentOrders: Array<{
    id: string;
    status: string;
    priority: number;
    scheduledTime: string;
    flight: { flightNumber: string; airline: string; flightType: string };
    assignments: Array<{ staff: { name: string }; vehicle: { name: string } }>;
  }>;
  alerts: string[];
}

function StatusBadge({ status }: { status: string }) {
  const cls = `status-${status.toLowerCase().replace('_', '-')}`;
  return (
    <span className={cls} style={{ padding: '0.2rem 0.6rem', borderRadius: 6, fontSize: '0.75rem', fontWeight: 600 }}>
      {status.replace('_', ' ')}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: number }) {
  const labels: Record<number, { text: string; color: string }> = {
    1: { text: 'VIP', color: 'var(--accent-amber)' },
    2: { text: 'CHARTER', color: 'var(--accent-purple)' },
    3: { text: 'FIXED', color: 'var(--accent-blue)' },
    4: { text: 'SEASONAL', color: 'var(--text-muted)' },
  };
  const l = labels[priority] || labels[3];
  return (
    <span style={{ color: l.color, fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.05em' }}>
      {l.text}
    </span>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  gradient,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  sub?: string;
  gradient: string;
}) {
  return (
    <div className="card animate-slide-in" style={{ position: 'relative', overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          top: -10,
          right: -10,
          width: 60,
          height: 60,
          borderRadius: '50%',
          background: gradient,
          opacity: 0.15,
        }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: gradient,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon size={20} color="white" />
        </div>
        <div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 2 }}>{label}</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{value}</div>
          {sub && <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{sub}</div>}
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [ordersRes, staffRes, vehiclesRes, flightsRes] = await Promise.all([
          fetch('/api/orders').then((r) => r.json()),
          fetch('/api/staff').then((r) => r.json()),
          fetch('/api/vehicles').then((r) => r.json()),
          fetch('/api/flights').then((r) => r.json()),
        ]);

        const orders = ordersRes.data || [];
        const statusCount = (s: string) => orders.filter((o: { status: string }) => o.status === s).length;

        setData({
          orders: {
            total: orders.length,
            pending: statusCount('PENDING'),
            assigned: statusCount('ASSIGNED'),
            inProgress: statusCount('IN_PROGRESS'),
            completed: statusCount('COMPLETED'),
            cancelled: statusCount('CANCELLED'),
          },
          activeStaff: (staffRes.data || []).filter((s: { active: boolean }) => s.active).length,
          activeVehicles: (vehiclesRes.data || []).length,
          flights: (flightsRes.data || []).length,
          recentOrders: orders.slice(0, 10),
          alerts: [],
        });
      } catch {
        setData(null);
      }
      setLoading(false);
    }
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh' }}>
        <Activity size={32} className="pulse-dot" color="var(--accent-blue)" />
      </div>
    );
  }

  const d = data || {
    orders: { total: 0, pending: 0, assigned: 0, inProgress: 0, completed: 0, cancelled: 0 },
    activeStaff: 0,
    activeVehicles: 0,
    flights: 0,
    recentOrders: [],
    alerts: [],
  };

  return (
    <div>
      {/* Page title */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Dashboard</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: '0.25rem 0 0' }}>
          Tổng quan điều phối tra nạp nhiên liệu hôm nay
        </p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <StatCard icon={Fuel} label="Lệnh tra nạp" value={d.orders.total} sub={`${d.orders.completed} hoàn thành`} gradient="var(--gradient-blue)" />
        <StatCard icon={Plane} label="Chuyến bay" value={d.flights} sub="Hôm nay" gradient="linear-gradient(135deg, #8b5cf6, #6366f1)" />
        <StatCard icon={Users} label="Nhân sự" value={d.activeStaff} sub="Đang hoạt động" gradient="linear-gradient(135deg, #10b981, #059669)" />
        <StatCard icon={Truck} label="Phương tiện" value={d.activeVehicles} sub="Sẵn sàng" gradient="var(--gradient-amber)" />
      </div>

      {/* Status Pipeline */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-secondary)' }}>
          Tiến độ điều phối
        </h3>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {[
            { label: 'Chờ', value: d.orders.pending, color: 'var(--accent-amber)' },
            { label: 'Đã phân', value: d.orders.assigned, color: 'var(--accent-blue)' },
            { label: 'Đang nạp', value: d.orders.inProgress, color: 'var(--accent-purple)' },
            { label: 'Hoàn thành', value: d.orders.completed, color: 'var(--accent-emerald)' },
            { label: 'Hủy', value: d.orders.cancelled, color: 'var(--accent-red)' },
          ].map((s) => (
            <div
              key={s.label}
              style={{
                flex: 1,
                textAlign: 'center',
                padding: '0.75rem',
                borderRadius: 8,
                background: `${s.color}15`,
                border: `1px solid ${s.color}30`,
              }}
            >
              <div style={{ fontSize: '1.5rem', fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-secondary)', margin: 0 }}>
            Lệnh tra nạp gần đây
          </h3>
          {d.orders.pending > 0 && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.75rem', color: 'var(--accent-amber)' }}>
              <AlertTriangle size={14} />
              {d.orders.pending} chờ phân công
            </span>
          )}
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Chuyến bay', 'Loại', 'Thời gian', 'Trạng thái', 'Nhân viên', 'Xe'].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: '0.6rem 0.75rem',
                      textAlign: 'left',
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      fontSize: '0.75rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.recentOrders.map((order) => (
                <tr
                  key={order.id}
                  style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.15s' }}
                >
                  <td style={{ padding: '0.75rem' }}>
                    <div style={{ fontWeight: 600 }}>{order.flight?.flightNumber || '—'}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{order.flight?.airline}</div>
                  </td>
                  <td style={{ padding: '0.75rem' }}><PriorityBadge priority={order.priority} /></td>
                  <td style={{ padding: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--text-secondary)' }}>
                      <Clock size={14} />
                      {new Date(order.scheduledTime).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </td>
                  <td style={{ padding: '0.75rem' }}><StatusBadge status={order.status} /></td>
                  <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>
                    {order.assignments?.[0]?.staff?.name || '—'}
                  </td>
                  <td style={{ padding: '0.75rem', color: 'var(--text-secondary)' }}>
                    {order.assignments?.[0]?.vehicle?.name || '—'}
                  </td>
                </tr>
              ))}
              {d.recentOrders.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Chưa có dữ liệu. Nhấn POST /api/seed để tạo dữ liệu demo.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
