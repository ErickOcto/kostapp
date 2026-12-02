import { useRef, useState } from 'react';
import { api, openProof } from '../lib/api';
import { useAuth } from '../lib/auth';
import { initials, rupiah } from '../lib/format';
import { Badge, Button, Footnote, Icon, Logo, TableState, useResource, useToast } from '../components/ui';

export default function TenantHomePage() {
  const { user, logout } = useAuth();
  const { data, loading, error, reload } = useResource(() => api.get('/me/bill').then((r) => r.data), []);
  const [toast, showToast] = useToast();
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  function pick(e) {
    const f = e.target.files[0] || null;
    setFileError('');
    if (f && f.size > 1024 * 1024) {
      setFileError('File is too large (max 1 MB)');
      e.target.value = '';
      return setFile(null);
    }
    setFile(f);
  }

  async function upload() {
    if (!file) return setFileError('Choose an image or PDF file first');
    const form = new FormData();
    form.append('proof', file);
    setBusy(true);
    try {
      await api.upload(`/me/payments/${data.current_bill.id}/proof`, form);
      showToast('Proof uploaded — waiting for the owner to review');
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      reload();
    } catch (e) {
      setFileError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const bill = data?.current_bill;
  const room = data?.room;
  const firstName = (user?.name || '').split(' ')[0];

  return (
    <div className="tenant">
      <header className="topbar">
        <Logo />
        <div className="topbar__user">
          <span className="avatar">{initials(user?.name)}</span>
          <span className="topbar__name">{user?.name}</span>
          <Button variant="outline" size="sm" onClick={logout}><Icon name="logout" /> Logout</Button>
        </div>
      </header>

      <main className="tenant__main">
        <h1>Hi, {firstName}</h1>
        <p className="muted">Here is your room and this month&apos;s bill.</p>
        {error && <div className="alert alert--danger">{error}</div>}

        <section className="tenant__grid">
          <div className="card pad">
            <h2>My room</h2>
            {room ? (
              <dl className="kv">
                <div><dt>Room</dt><dd className="mono">{room.room_number}</dd></div>
                <div><dt>Type</dt><dd>{room.type}</dd></div>
                <div><dt>Monthly rent</dt><dd className="num">{rupiah(room.price)}</dd></div>
                <div><dt>Check-in</dt><dd className="mono">{data.tenant.move_in_date}</dd></div>
              </dl>
            ) : (
              <p className="muted">{loading ? 'Loading…' : 'You have not been assigned a room yet. Please contact the kost owner.'}</p>
            )}
          </div>

          <div className="card pad">
            <div className="card__head card__head--flush">
              <h2>Current bill</h2>
              {bill && <Badge status={bill.status} />}
            </div>
            {bill ? (
              <>
                <span className="muted small mono">{bill.month}</span>
                <div className="bill-amount">{rupiah(bill.amount)}</div>
                <span className={`small mono ${bill.status === 'unpaid' ? 'text-warning' : 'muted'}`}>
                  {bill.status === 'paid' ? `Paid on ${bill.paid_date}` : `Due ${bill.due_date}`}
                </span>
                {bill.status !== 'paid' && (
                  <div className="upload">
                    <label className="field">
                      <span className="field__label">
                        {bill.status === 'waiting_review' ? 'Replace payment proof' : 'Payment proof'} (image or PDF, max 1 MB)
                      </span>
                      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={pick} />
                    </label>
                    {fileError && <span className="field__error">{fileError}</span>}
                    <Button size="lg" block disabled={busy} onClick={upload}>
                      <Icon name="upload" /> {busy ? 'Uploading…' : 'Upload proof'}
                    </Button>
                    {bill.has_proof && (
                      <button type="button" className="linklike" onClick={() => openProof(bill.id).catch((e) => showToast(e.message, 'danger'))}>
                        View uploaded proof
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <p className="muted">{loading ? 'Loading…' : 'No bill yet for this month.'}</p>
            )}
          </div>
        </section>

        <h2 className="section-title">Payment history</h2>
        <div className="card table-wrap">
          <table className="table">
            <thead><tr><th>Month</th><th>Amount</th><th>Paid on</th><th>Status</th></tr></thead>
            <tbody>
              <TableState loading={loading} empty={data?.history.length === 0} colSpan={4} emptyText="No payments yet." />
              {data?.history.map((p) => (
                <tr key={p.id}>
                  <td className="mono">{p.month}</td>
                  <td className="num">{rupiah(p.amount)}</td>
                  <td className="mono">{p.paid_date || '-'}</td>
                  <td><Badge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Footnote />
      </main>
      {toast}
    </div>
  );
}
