// Run: npm test   (uses Node's built-in test runner, talks to the API over real HTTP)
process.env.TODAY = '2026-12-10'; // after the 5th, so overdue tenants show up
process.env.UPLOAD_DIR = require('node:path').join(require('node:os').tmpdir(), 'kostapp-test-uploads');

const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const store = require('../src/store');

let server;
let base;

before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());
beforeEach(() => store.reset());

async function call(method, path, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers, body: form || (body && JSON.stringify(body)) });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

async function login(identifier, password) {
  const res = await call('POST', '/auth/login', { body: { identifier, password } });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  return res.body.token;
}

test('health check answers without login', async () => {
  const res = await call('GET', '/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('login works with email or username and rejects wrong password', async () => {
  assert.ok(await login('owner@kostapp.id', 'owner123'));
  assert.ok(await login('andi', 'andi123'));
  const bad = await call('POST', '/auth/login', { body: { identifier: 'owner', password: 'nope' } });
  assert.equal(bad.status, 401);
});

test('register a tenant, then they appear as unassigned', async () => {
  const reg = await call('POST', '/auth/register', {
    body: { name: 'Joko Susilo', email: 'joko@email.com', password: 'joko123', role: 'tenant' },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.user.role, 'tenant');
  const dup = await call('POST', '/auth/register', {
    body: { name: 'X', email: 'joko@email.com', password: 'xxxxxx', role: 'tenant' },
  });
  assert.equal(dup.status, 409);
  const owner = await login('owner', 'owner123');
  const list = await call('GET', '/tenants?status=unassigned', { token: owner });
  assert.ok(list.body.data.some((t) => t.name === 'Joko Susilo'));
});

test('roles are enforced (NFR4)', async () => {
  const tenant = await login('andi', 'andi123');
  assert.equal((await call('GET', '/rooms')).status, 401);
  assert.equal((await call('GET', '/rooms', { token: tenant })).status, 403);
  const owner = await login('owner', 'owner123');
  assert.equal((await call('GET', '/me/bill', { token: owner })).status, 403);
});

test('room CRUD with validation (NFR8)', async () => {
  const owner = await login('owner', 'owner123');
  const created = await call('POST', '/rooms', { token: owner, body: { room_number: 'c-301', type: 'Double', price: 1400000 } });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.room_number, 'C-301');
  assert.equal(created.body.data.status, 'available');
  const dup = await call('POST', '/rooms', { token: owner, body: { room_number: 'C-301', type: 'Single', price: 1 } });
  assert.equal(dup.status, 409);
  const neg = await call('POST', '/rooms', { token: owner, body: { room_number: 'C-302', type: 'Single', price: -5 } });
  assert.equal(neg.status, 400);
  const upd = await call('PUT', `/rooms/${created.body.data.id}`, { token: owner, body: { price: 1450000 } });
  assert.equal(upd.body.data.price, 1450000);
  assert.equal((await call('DELETE', `/rooms/${created.body.data.id}`, { token: owner })).status, 204);
  assert.equal((await call('DELETE', '/rooms/1', { token: owner })).status, 409); // occupied
  const filtered = await call('GET', '/rooms?status=available&q=b-', { token: owner });
  assert.deepEqual(filtered.body.data.map((r) => r.room_number), ['B-202', 'B-204']);
});

test('assign rejects occupied room, check-out frees it (FR3, FR4)', async () => {
  const owner = await login('owner', 'owner123');
  const fajar = 6;
  const busy = await call('POST', `/tenants/${fajar}/assign`, { token: owner, body: { room_id: 1 } });
  assert.equal(busy.status, 409);
  const ok = await call('POST', `/tenants/${fajar}/assign`, { token: owner, body: { room_id: 2 } });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.status, 'active');
  assert.equal((await call('GET', '/rooms/2', { token: owner })).body.data.status, 'occupied');
  const out = await call('POST', `/tenants/${fajar}/checkout`, { token: owner });
  assert.equal(out.body.data.status, 'moved_out');
  assert.equal((await call('GET', '/rooms/2', { token: owner })).body.data.status, 'available');
});

test('record payment defaults amount to room price (FR5) and mark paid', async () => {
  const owner = await login('owner', 'owner123');
  const bill = await call('POST', '/payments', { token: owner, body: { tenant_id: 2, month: '2027-01' } });
  assert.equal(bill.status, 201);
  assert.equal(bill.body.data.amount, 1300000);
  assert.equal(bill.body.data.status, 'unpaid');
  const again = await call('POST', '/payments', { token: owner, body: { tenant_id: 2, month: '2027-01' } });
  assert.equal(again.status, 409);
  const paid = await call('PATCH', `/payments/${bill.body.data.id}/mark-paid`, { token: owner });
  assert.equal(paid.body.data.status, 'paid');
  assert.equal(paid.body.data.paid_date, '2026-12-10');
  const list = await call('GET', '/payments?month=2026-12&status=unpaid', { token: owner });
  assert.equal(list.body.data.length, 2);
});

test('dashboard summary and overdue list (FR6, FR7)', async () => {
  const owner = await login('owner', 'owner123');
  const { body } = await call('GET', '/dashboard', { token: owner });
  assert.equal(body.data.income_this_month, 2200000);
  assert.deepEqual(body.data.rooms, { total: 8, occupied: 5, available: 3 });
  assert.equal(body.data.unpaid.count, 3);
  assert.equal(body.data.unpaid.outstanding, 3400000);
  assert.deepEqual(body.data.overdue.map((o) => o.name).sort(), ['Andi Pratama', 'Budi Santoso', 'Rina Wijaya']);
});

test('tenant sees only own bill and can upload proof (FR8)', async () => {
  const andi = await login('andi', 'andi123');
  const bill = await call('GET', '/me/bill', { token: andi });
  assert.equal(bill.body.data.room.room_number, 'A-101');
  assert.equal(bill.body.data.current_bill.month, '2026-12');
  assert.ok(bill.body.data.history.every((p) => p.tenant_name === 'Andi Pratama'));

  const form = new FormData();
  form.append('proof', new Blob([Buffer.from('%PDF-1.4 test')], { type: 'application/pdf' }), 'receipt.pdf');
  const up = await call('POST', `/me/payments/${bill.body.data.current_bill.id}/proof`, { token: andi, form });
  assert.equal(up.status, 200, JSON.stringify(up.body));
  assert.equal(up.body.data.status, 'waiting_review');

  // Rina's bill (id 8) is not Andi's
  const form2 = new FormData();
  form2.append('proof', new Blob([Buffer.from('x')], { type: 'application/pdf' }), 'r.pdf');
  assert.equal((await call('POST', '/me/payments/8/proof', { token: andi, form: form2 })).status, 404);

  const owner = await login('owner', 'owner123');
  const res = await fetch(`${base}/proofs/${bill.body.data.current_bill.id}`, { headers: { Authorization: `Bearer ${owner}` } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/pdf');
});
