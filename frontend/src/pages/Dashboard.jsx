import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { monthLabel, rupiah } from '../lib/format';
import { PageHeader } from '../components/OwnerLayout';
import { Badge, Button, ConfirmModal, Footnote, Icon, TableState, useResource, useToast } from '../components/ui';

export default function DashboardPage() {
  const { data, loading, error, reload } = useResource(() => api.get('/dashboard').then((r) => r.data), []);
  const [toast, showToast] = useToast();
  const [recording, setRecording] = useState(null);
  const [busy, setBusy] = useState(false);

  // Record payment for an overdue tenant: mark the existing bill paid, or create a paid one.
  async function recordPayment() {
    setBusy(true);
    try {
      if (recording.bill_id) await api.patch(`/payments/${recording.bill_id}/mark-paid`);
      else await api.post('/payments', { tenant_id: recording.tenant_id, month: data.month, status: 'paid' });
      showToast(`Payment recorded for ${recording.name}`);
      setRecording(null);
      reload();
    } catch (e) {
      showToast(e.message, 'danger');
    } finally {
      setBusy(false);
    }
  }

  const d = data;
  return (
    <main className="page">
      <PageHeader title="Dashboard" subtitle={`Overview of your kost, ${d ? monthLabel(d.month) : '…'}`} />
      {error && <div className="alert alert--danger">{error}</div>}

      <section className="kpis">
        <div className="card kpi kpi--wide">
          <span className="kpi__label">Income this month</span>
          <span className="kpi__value kpi__value--accent">{d ? rupiah(d.income_this_month) : '—'}</span>
          <div className="kpi__row">
            <span className="muted">Room occupancy</span>
            <span className="num">{d ? `${d.rooms.occupied} / ${d.rooms.total} rooms (${d.occupancy_rate}%)` : ''}</span>
          </div>
          <div className="progress" role="progressbar" aria-valuenow={d?.occupancy_rate || 0} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${d?.occupancy_rate || 0}%` }} />
          </div>
        </div>
        <div className="card kpi">
          <span className="kpi__label">Occupied rooms</span>
          <span className="kpi__value">{d ? d.rooms.occupied : '—'}</span>
          <span className="muted small">{d ? `${d.rooms.available} available of ${d.rooms.total} total` : ''}</span>
        </div>
        <div className="card kpi">
          <span className="kpi__label">Unpaid bills</span>
          <span className="kpi__value kpi__value--warning">{d ? d.unpaid.count : '—'}</span>
          <span className="muted small">{d ? `${rupiah(d.unpaid.outstanding)} outstanding` : ''}</span>
        </div>
      </section>

      <section className="card">
        <div className="card__head">
          <div>
            <h2>Overdue tenants</h2>
            <p className="muted small">Unpaid after the 5th of the current month</p>
          </div>
        </div>
        {d && d.overdue.length === 0 ? (
          <div className="empty">
            <Icon name="check" size={20} />
            <strong>No overdue tenants right now</strong>
            <span className="muted">Tenants without a paid bill after the 5th appear here.</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Tenant</th><th>Room</th><th>Phone</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                <TableState loading={loading} colSpan={6} />
                {d?.overdue.map((o) => (
                  <tr key={o.tenant_id}>
                    <td>{o.name}</td>
                    <td className="mono">{o.room_number}</td>
                    <td className="mono">{o.phone || '-'}</td>
                    <td className="num">{rupiah(o.amount)}</td>
                    <td><Badge status="overdue" label={`Overdue ${o.days_late}d`} /></td>
                    <td><Button size="sm" onClick={() => setRecording(o)}>Record payment</Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <div className="card__head">
          <h2>Recent payments</h2>
          <Link to="/owner/payments">View all</Link>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Tenant</th><th>Room</th><th>Month</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody>
              <TableState loading={loading} empty={d && d.recent_payments.length === 0} colSpan={5} />
              {d?.recent_payments.map((p) => (
                <tr key={p.id}>
                  <td>{p.tenant_name}</td>
                  <td className="mono">{p.room_number}</td>
                  <td className="mono">{p.month}</td>
                  <td className="num">{rupiah(p.amount)}</td>
                  <td><Badge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Footnote />

      <ConfirmModal open={Boolean(recording)} title="Record payment" confirmLabel="Mark as paid" busy={busy}
        message={recording && `Record ${rupiah(recording.amount)} from ${recording.name} (${recording.room_number}) for ${monthLabel(d?.month)} as paid?`}
        onConfirm={recordPayment} onClose={() => setRecording(null)} />
      {toast}
    </main>
  );
}
