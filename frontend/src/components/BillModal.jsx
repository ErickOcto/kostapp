import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { rupiah, thisMonth } from '../lib/format';
import { Button, Field, Modal } from './ui';

// "+ Create bill": pick tenant and month, amount auto-fills from the room's price (FR5).
export default function BillModal({ open, onClose, onSaved }) {
  const [tenants, setTenants] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState({ tenant_id: '', month: thisMonth(), amount: '', status: 'unpaid' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setForm({ tenant_id: '', month: thisMonth(), amount: '', status: 'unpaid' });
    Promise.all([api.get('/tenants?status=active'), api.get('/rooms')])
      .then(([t, r]) => { setTenants(t.data); setRooms(r.data); })
      .catch((e) => setError(e.message));
  }, [open]);

  function pickTenant(id) {
    const tenant = tenants.find((t) => t.id === Number(id));
    const room = tenant && rooms.find((r) => r.id === tenant.room_id);
    setForm((f) => ({ ...f, tenant_id: id, amount: room ? String(room.price) : '' }));
  }

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/payments', { ...form, tenant_id: Number(form.tenant_id), amount: Number(form.amount) });
      onSaved('Bill created');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} title="Create bill" onClose={onClose}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="bill-form" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
      </>}>
      <form id="bill-form" className="stack" onSubmit={save}>
        <Field label="Tenant">
          <select required value={form.tenant_id} onChange={(e) => pickTenant(e.target.value)}>
            <option value="">Select a tenant…</option>
            {tenants.map((t) => <option key={t.id} value={t.id}>{t.name} — {t.room_number}</option>)}
          </select>
        </Field>
        <div className="grid-2">
          <Field label="Month">
            <input required type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} />
          </Field>
          <Field label="Amount (Rp)" hint={form.amount ? rupiah(form.amount) : 'Auto-fills from room price'}>
            <input required type="number" min="1" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </Field>
        </div>
        <Field label="Status">
          <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="unpaid">Unpaid (send bill)</option>
            <option value="paid">Paid (record cash payment)</option>
          </select>
        </Field>
        {error && <div className="alert alert--danger">{error}</div>}
      </form>
    </Modal>
  );
}
