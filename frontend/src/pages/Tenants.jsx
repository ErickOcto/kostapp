import { useState } from 'react';
import { api } from '../lib/api';
import { rupiah } from '../lib/format';
import { PageHeader } from '../components/OwnerLayout';
import {
  Badge, Button, ConfirmModal, Field, Footnote, Icon, Modal, SearchInput, TableState, Tabs, useResource, useToast,
} from '../components/ui';

const EMPTY = { name: '', email: '', phone: '', password: '' };

export default function TenantsPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useResource(
    () => api.get(`/tenants?${new URLSearchParams({ q, status })}`), [q, status],
  );
  const [toast, showToast] = useToast();
  const [editing, setEditing] = useState(null);
  const [assigning, setAssigning] = useState(null); // { tenant, rooms, room_id }
  const [confirm, setConfirm] = useState(null); // { kind: 'checkout'|'delete', tenant }
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(fn, success) {
    setBusy(true);
    setFormError('');
    try {
      await fn();
      showToast(success);
      setEditing(null);
      setAssigning(null);
      setConfirm(null);
      reload();
    } catch (err) {
      if (confirm) {
        showToast(err.message, 'danger');
        setConfirm(null);
      } else setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function save(e) {
    e.preventDefault();
    const { id, name, email, phone, password } = editing;
    const body = { name, email, phone, ...(password ? { password } : {}) };
    run(() => (id ? api.put(`/tenants/${id}`, body) : api.post('/tenants', body)), id ? 'Tenant updated' : 'Tenant added');
  }

  async function openAssign(tenant) {
    setFormError('');
    const rooms = await api.get('/rooms?status=available').then((r) => r.data).catch(() => []);
    setAssigning({ tenant, rooms, room_id: rooms[0]?.id || '' });
  }

  const s = data?.summary;
  return (
    <main className="page">
      <PageHeader title="Tenants" subtitle={s ? `${s.active} active tenants · ${s.total} total` : 'Loading…'}
        action={<Button onClick={() => { setFormError(''); setEditing({ ...EMPTY }); }}><Icon name="plus" /> Add tenant</Button>} />

      <div className="toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Search tenants…" />
        <Tabs value={status} onChange={setStatus}
          options={[{ value: '', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'unassigned', label: 'Unassigned' }]} />
      </div>

      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>Name</th><th>Phone</th><th>Room</th><th>Check-in</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            <TableState loading={loading} error={error} empty={data?.data.length === 0} colSpan={6} emptyText="No tenants match your filter." />
            {!loading && data?.data.map((t) => (
              <tr key={t.id}>
                <td title={t.email}>{t.name}</td>
                <td className="mono">{t.phone || '-'}</td>
                <td className="mono">{t.room_number || '-'}</td>
                <td className="mono">{t.move_in_date || '-'}</td>
                <td><Badge status={t.status} /></td>
                <td className="actions">
                  <Button variant="outline" size="sm" onClick={() => { setFormError(''); setEditing({ ...t, password: '' }); }}>Edit</Button>
                  {t.status === 'active'
                    ? <Button variant="outline" size="sm" onClick={() => setConfirm({ kind: 'checkout', tenant: t })}>Check-out</Button>
                    : <Button size="sm" onClick={() => openAssign(t)}>Assign room</Button>}
                  <Button variant="danger-outline" size="sm" onClick={() => setConfirm({ kind: 'delete', tenant: t })}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Footnote />

      <Modal open={Boolean(editing)} title={editing?.id ? `Edit ${editing.name}` : 'Add tenant'} onClose={() => setEditing(null)}
        footer={<>
          <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
          <Button type="submit" form="tenant-form" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
        </>}>
        {editing && (
          <form id="tenant-form" className="stack" onSubmit={save}>
            <Field label="Full name"><input required value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label="Email (used to log in)">
              <input required type="email" value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} />
            </Field>
            <Field label="Phone"><input placeholder="08xxxxxxxxxx" value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></Field>
            <Field label={editing.id ? 'New password (optional)' : 'Initial password'} hint="At least 6 characters">
              <input type="password" required={!editing.id} minLength={6} value={editing.password}
                onChange={(e) => setEditing({ ...editing, password: e.target.value })} />
            </Field>
            {formError && <div className="alert alert--danger">{formError}</div>}
          </form>
        )}
      </Modal>

      <Modal open={Boolean(assigning)} title={assigning ? `Assign room to ${assigning.tenant.name}` : ''} onClose={() => setAssigning(null)}
        footer={<>
          <Button variant="outline" onClick={() => setAssigning(null)}>Cancel</Button>
          <Button disabled={busy || !assigning?.room_id}
            onClick={() => run(() => api.post(`/tenants/${assigning.tenant.id}/assign`, { room_id: Number(assigning.room_id) }),
              `${assigning.tenant.name} assigned`)}>
            {busy ? 'Assigning…' : 'Assign'}
          </Button>
        </>}>
        {assigning && (assigning.rooms.length === 0
          ? <p className="muted">No available rooms. Check out a tenant or add a room first.</p>
          : (
            <div className="stack">
              <Field label="Available room">
                <select value={assigning.room_id} onChange={(e) => setAssigning({ ...assigning, room_id: e.target.value })}>
                  {assigning.rooms.map((r) => <option key={r.id} value={r.id}>{r.room_number} · {r.type} · {rupiah(r.price)}</option>)}
                </select>
              </Field>
              <p className="muted small">Check-in date is set to today. The room becomes Occupied.</p>
              {formError && <div className="alert alert--danger">{formError}</div>}
            </div>
          ))}
      </Modal>

      <ConfirmModal open={Boolean(confirm)} busy={busy}
        danger={confirm?.kind === 'delete'}
        title={confirm?.kind === 'delete' ? 'Delete tenant' : 'Check out tenant'}
        confirmLabel={confirm?.kind === 'delete' ? 'Delete' : 'Check-out'}
        message={confirm && (confirm.kind === 'delete'
          ? `Delete ${confirm.tenant.name}? Their room is freed, payment records stay.`
          : `Check out ${confirm.tenant.name} from ${confirm.tenant.room_number}? The room returns to Available.`)}
        onConfirm={() => run(
          () => (confirm.kind === 'delete' ? api.del(`/tenants/${confirm.tenant.id}`) : api.post(`/tenants/${confirm.tenant.id}/checkout`)),
          confirm.kind === 'delete' ? 'Tenant deleted' : `${confirm.tenant.name} checked out`,
        )}
        onClose={() => setConfirm(null)} />
      {toast}
    </main>
  );
}
