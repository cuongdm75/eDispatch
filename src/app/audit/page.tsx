'use client';

import { useEffect, useState } from 'react';
import { Shield, Clock, Filter, RefreshCw } from 'lucide-react';

interface AuditEntry {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  prevValue: string | null;
  newValue: string | null;
  userId: string | null;
  userName: string | null;
  reason: string | null;
  timestamp: string;
}

const ACTION_COLORS: Record<string, string> = {
  CREATE: 'var(--accent-emerald)',
  UPDATE: 'var(--accent-blue)',
  DELETE: 'var(--accent-red)',
  STATUS_CHANGE: 'var(--accent-purple)',
  REASSIGN: 'var(--accent-amber)',
};

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [entityFilter, setEntityFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  const loadLogs = () => {
    const params = new URLSearchParams();
    if (entityFilter) params.set('entityType', entityFilter);
    if (actionFilter) params.set('action', actionFilter);
    params.set('limit', '50');

    fetch(`/api/audit?${params}`).then((r) => r.json()).then((d) => {
      setLogs(d.logs || []);
      setTotal(d.total || 0);
    });
  };

  useEffect(() => { loadLogs(); }, [entityFilter, actionFilter]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Audit Trail</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: '0.25rem 0 0' }}>
            {total} bản ghi
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '0.375rem 0.75rem', fontSize: '0.8rem' }}
          >
            <option value="">Tất cả entity</option>
            <option value="FuelingOrder">FuelingOrder</option>
            <option value="DispatchAssignment">DispatchAssignment</option>
            <option value="Vehicle">Vehicle</option>
            <option value="Staff">Staff</option>
          </select>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '0.375rem 0.75rem', fontSize: '0.8rem' }}
          >
            <option value="">Tất cả action</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="STATUS_CHANGE">STATUS_CHANGE</option>
            <option value="REASSIGN">REASSIGN</option>
            <option value="DELETE">DELETE</option>
          </select>
          <button className="btn btn-outline" onClick={loadLogs}><RefreshCw size={14} /></button>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '0.5rem' }}>
        {logs.map((log) => (
          <div key={log.id} className="card animate-slide-in" style={{ padding: '0.875rem 1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: ACTION_COLORS[log.action] || 'var(--text-muted)',
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 600, fontSize: '0.85rem', color: ACTION_COLORS[log.action] }}>
                    {log.action}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {log.entityType}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                    {log.entityId.slice(0, 8)}...
                  </span>
                </div>
                {log.reason && (
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>{log.reason}</div>
                )}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                <Clock size={12} />
                {new Date(log.timestamp).toLocaleString('vi-VN')}
              </div>
            </div>
          </div>
        ))}

        {logs.length === 0 && (
          <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            Chưa có audit log. Chạy Auto Dispatch để tạo entries.
          </div>
        )}
      </div>
    </div>
  );
}
