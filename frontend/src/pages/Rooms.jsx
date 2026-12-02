import { useState } from 'react';
import { api } from '../lib/api';
import { rupiah } from '../lib/format';
import { PageHeader } from '../components/OwnerLayout';
import {
  Badge, Button, ConfirmModal, Field, Footnote, Icon, Modal, SearchInput, TableState, Tabs, useResource, useToast,
} from '../components/ui';

const EMPTY = { room_number: '', type: 'Single', price: '' };

export default function RoomsPage() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useResource(
    () => api.get(`/rooms?${new URLSearchParams({ q, status })}`), [q, status],
  );
  const [toast, showToast] = useToast();
  const [editing, setEditing] = useState(null); // null | { id?, ...fields }
  const [deleting, setDeleting] = useState(null);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setFormError('');
    const body = { room_number: editing.room_number, type: editing.type, price: Number(editing.price) };
    try {
      if (editing.id) await api.put(`/rooms/${editing.id}`, body);
      else await api.post('/rooms', body);
      showToast(editing.id ? 'Room updated' : 'Room added');
      setEditing(null);
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api.del(`/rooms/${deleting.id}`);
      showToast(`Room ${deleting.room_number} deleted`);
      setDeleting(null);
      reload();
    } catch (err) {
      showToast(err.message, 'danger');
      setDeleting(null);
    } finally {
      setBusy(false);
    }
  }

  const s = data?.summary;
  return (
    <main className="page">
      <PageHeader title="Rooms"
        subtitle={s ? `${s.total} rooms · ${s.occupied} occupied · ${s.available} available` : 'Loading…'}
        action={<Button onClick={() => { setFormError(''); setEditing({ ...EMPTY }); }}><Icon name="plus" /> Add room</Button>} />

      <div className="toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Search rooms…" />
        <Tabs value={status} onChange={setStatus}
          options={[{ value: '', label: 'All' }, { value: 'occupied', label: 'Occupied' }, { value: 'available', label: 'Available' }]} />
      </div>

      <div className="card table-wrap">
        <table className="table">
          <thead><tr><th>Room no</th><th>Type</th><th>Price / month</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            <TableState loading={loading} error={error} empty={data?.data.length === 0} colSpan={5} emptyText="No rooms match your filter." />
            {!loading && data?.data.map((r) => (
              <tr key={r.id}>
                <td className="mono">{r.room_number}</td>
                <td>{r.type}</td>
                <td className="num">{rupiah(r.price)}</td>
                <td><Badge status={r.status} /></td>
                <td className="actions">
                  <Button variant="outline" size="sm" onClick={() => { setFormError(''); setEditing({ ...r }); }}>Edit</Button>
                  <Button variant="danger-outline" size="sm" onClick={() => setDeleting(r)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Footnote />

      <Modal open={Boolean(editing)} title={editing?.id ? `Edit room ${editing.room_number}` : 'Add room'} onClose={() => setEditing(null)}
        footer={<>
          <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
          <Button type="submit" form="room-form" disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
        </>}>
        {editing && (
          <form id="room-form" className="stack" onSubmit={save}>
            <Field label="Room number">
              <input required placeholder="A-105" value={editing.room_number}
                onChange={(e) => setEditing({ ...editing, room_number: e.target.value })} />
            </Field>
            <Field label="Type">
              <select value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value })}>
                <option>Single</option><option>Single + AC</option><option>Double</option>
              </select>
            </Field>
            <Field label="Monthly price (Rp)" hint={editing.price ? rupiah(editing.price) : undefined}>
              <input required type="number" min="1" placeholder="1000000" value={editing.price}
                onChange={(e) => setEditing({ ...editing, price: e.target.value })} />
            </Field>
            {formError && <div className="alert alert--danger">{formError}</div>}
          </form>
        )}
      </Modal>

      <ConfirmModal open={Boolean(deleting)} danger title="Delete room" confirmLabel="Delete" busy={busy}
        message={deleting && `Delete room ${deleting.room_number}? This cannot be undone.`}
        onConfirm={remove} onClose={() => setDeleting(null)} />
      {toast}
    </main>
  );
}
