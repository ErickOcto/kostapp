// Manage Payments (FR1) and Record Rent Payment (FR5) - owner only.
const express = require('express');
const { data, nextId } = require('../store');
const { HttpError, requireFields, toId, today, MONTH_RE } = require('../utils');
const { paymentView, findTenant, findRoom } = require('../views');
const { deleteProofFile } = require('../uploads');

const router = express.Router();
const STATUSES = ['unpaid', 'waiting_review', 'paid'];

function getPayment(id) {
  const payment = data().payments.find((p) => p.id === id);
  if (!payment) throw new HttpError(404, 'Payment not found');
  return payment;
}

function removeProof(payment) {
  deleteProofFile(payment.proof_file);
  payment.proof_file = null;
}

// GET /api/payments?month=2026-12&status=unpaid&tenant_id=1
router.get('/', (req, res) => {
  let rows = data().payments;
  if (req.query.month) rows = rows.filter((p) => p.month === req.query.month);
  if (req.query.status) rows = rows.filter((p) => p.status === req.query.status);
  if (req.query.tenant_id) rows = rows.filter((p) => p.tenant_id === Number(req.query.tenant_id));
  rows = [...rows].sort((a, b) => a.month.localeCompare(b.month) || a.id - b.id); // oldest first, like the wireframe
  res.json({ data: rows.map(paymentView) });
});

router.get('/:id', (req, res) => {
  res.json({ data: paymentView(getPayment(toId(req.params.id))) });
});

// POST /api/payments { tenant_id, month, amount?, status? }
// - "Create bill": status unpaid (default)
// - "Record payment" from the overdue list: status paid
// The amount defaults to the tenant's room price (FR5).
router.post('/', (req, res) => {
  requireFields(req.body, ['tenant_id', 'month']);
  const tenant = findTenant(toId(req.body.tenant_id));
  if (!tenant) throw new HttpError(404, 'Tenant not found');
  if (!tenant.room_id) throw new HttpError(409, `${tenant.name} has no room, assign a room first`);
  const room = findRoom(tenant.room_id);
  const { month } = req.body;
  if (!MONTH_RE.test(month)) throw new HttpError(400, 'Month must be YYYY-MM');
  if (data().payments.some((p) => p.tenant_id === tenant.id && p.month === month)) {
    throw new HttpError(409, `${tenant.name} already has a bill for ${month}`);
  }
  const amount = req.body.amount !== undefined && req.body.amount !== '' ? Number(req.body.amount) : room.price;
  if (!Number.isFinite(amount) || amount <= 0) throw new HttpError(400, 'Amount must be a positive number');
  const status = req.body.status || 'unpaid';
  if (!STATUSES.includes(status)) throw new HttpError(400, `Status must be one of: ${STATUSES.join(', ')}`);

  const payment = {
    id: nextId('payments'), tenant_id: tenant.id, room_id: room.id, amount: Math.round(amount), month,
    due_date: `${month}-05`, paid_date: status === 'paid' ? today() : null, status, proof_file: null,
  };
  data().payments.push(payment);
  res.status(201).json({ data: paymentView(payment) });
});

// PUT /api/payments/:id { amount?, month?, status? }
router.put('/:id', (req, res) => {
  const payment = getPayment(toId(req.params.id));
  if (req.body.amount !== undefined) {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new HttpError(400, 'Amount must be a positive number');
    payment.amount = Math.round(amount);
  }
  if (req.body.month !== undefined) {
    if (!MONTH_RE.test(req.body.month)) throw new HttpError(400, 'Month must be YYYY-MM');
    payment.month = req.body.month;
    payment.due_date = `${req.body.month}-05`;
  }
  if (req.body.status !== undefined) {
    if (!STATUSES.includes(req.body.status)) throw new HttpError(400, `Status must be one of: ${STATUSES.join(', ')}`);
    payment.status = req.body.status;
    payment.paid_date = req.body.status === 'paid' ? payment.paid_date || today() : null;
  }
  res.json({ data: paymentView(payment) });
});

// PATCH /api/payments/:id/mark-paid
router.patch('/:id/mark-paid', (req, res) => {
  const payment = getPayment(toId(req.params.id));
  if (payment.status === 'paid') throw new HttpError(409, 'This bill is already paid');
  payment.status = 'paid';
  payment.paid_date = today();
  res.json({ data: paymentView(payment) });
});

router.delete('/:id', (req, res) => {
  const payment = getPayment(toId(req.params.id));
  removeProof(payment);
  data().payments = data().payments.filter((p) => p.id !== payment.id);
  res.status(204).end();
});

module.exports = router;
