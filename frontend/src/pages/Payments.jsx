import { useState } from 'react';
import { api, openProof } from '../lib/api';
import { monthLabel, rupiah, STATUS } from '../lib/format';
import { PageHeader } from '../components/OwnerLayout';
import BillModal from '../components/BillModal';
import { Badge, Button, ConfirmModal, Field, Footnote, Icon, TableState, useResource, useToast } from '../components/ui';

export default function PaymentsPage() {
  const [month, setMonth] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useResource(
    () => api.get(`/payments?${new URLSearchParams({ month, status })}`), [month, status],
  );
  const [toast, showToast] = useToast();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  async function markPaid(p) {
    try {
      await api.patch(`/payments/${p.id}/mark-paid`);
      showToast(`${p.tenant_name} · ${p.month} marked as paid`);
      reload();
    } catch (e) {
      showToast(e.message, 'danger');
    }
  }

  async function viewProof(p) {
    try {
      await openProof(p.id);
    } catch (e) {
      showToast(e.message, 'danger');
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.del(`/payments/${deleting.id}`);
      showToast('Bill deleted');
      setDeleting(null);
      reload();
    } catch (e) {
      showToast(e.message, 'danger');
    } finally {
      setBusy(false);
    }
  }

  const chips = [
    month && { key: 'month', label: monthLabel(month), clear: () => setMonth('') },
    status && { key: 'status', label: STATUS[status].label, clear: () => setStatus('') },
  ].filter(Boolean);

  return (
    <main className="page">
      <PageHeader title="Payments" subtitle="Rent bills for each tenant"
        action={<Button onClick={() => setCreating(true)}><Icon name="plus" /> Create bill</Button>} />

      <div className="toolbar toolbar--filters">
        <Field label="Month"><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} /></Field>
        <Field label="Status">
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="unpaid">Unpaid</option>
            <option value="waiting_review">Waiting review</option>
            <option value="paid">Paid</option>
          </select>
        </Field>
        {chips.length > 0 && (
          <div className="chips">
            {chips.map((c) => (
              <button key={c.key} type="button" className="chip" onClick={c.clear} aria-label={`Remove filter ${c.label}`}>
                {c.label} <Icon name="x" size={12} />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>Tenant</th><th>Room</th><th>Month</th><th>Amount</th><th>Due date</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            <TableState loading={loading} error={error} empty={data?.data.length === 0} colSpan={7} emptyText="No bills for this filter." />
            {!loading && data?.data.map((p) => (
              <tr key={p.id}>
                <td>{p.tenant_name}</td>
                <td className="mono">{p.room_number}</td>
                <td className="mono">{p.month}</td>
                <td className="num">{rupiah(p.amount)}</td>
                <td className="mono" title={p.paid_date ? `Paid on ${p.paid_date}` : undefined}>{p.due_date}</td>
                <td><Badge status={p.status} /></td>
                <td className="actions">
                  {p.has_proof && <Button variant="outline" size="sm" onClick={() => viewProof(p)}>Proof</Button>}
                  {p.status !== 'paid' && <Button size="sm" onClick={() => markPaid(p)}>Mark paid</Button>}
                  <Button variant="danger-outline" size="sm" onClick={() => setDeleting(p)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Footnote />

      <BillModal open={creating} onClose={() => setCreating(false)}
        onSaved={(msg) => { setCreating(false); showToast(msg); reload(); }} />
      <ConfirmModal open={Boolean(deleting)} danger title="Delete bill" confirmLabel="Delete" busy={busy}
        message={deleting && `Delete the ${deleting.month} bill for ${deleting.tenant_name} (${rupiah(deleting.amount)})?`}
        onConfirm={remove} onClose={() => setDeleting(null)} />
      {toast}
    </main>
  );
}
