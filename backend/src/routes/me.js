// View My Bill (FR8) + proof upload - tenant only.
// NFR4: a tenant only ever sees their own data (scoped by the id inside the JWT).
const express = require('express');
const fs = require('node:fs');
const { data } = require('../store');
const { HttpError, toId, currentMonth } = require('../utils');
const { paymentView, findRoom, tenantView } = require('../views');
const { upload, deleteProofFile } = require('../uploads');

const router = express.Router();

function me(req) {
  const tenant = data().tenants.find((t) => t.id === req.user.id);
  if (!tenant) throw new HttpError(401, 'Account no longer exists');
  return tenant;
}

// GET /api/me/bill
router.get('/bill', (req, res) => {
  const tenant = me(req);
  const room = tenant.room_id ? findRoom(tenant.room_id) : null;
  const mine = data().payments.filter((p) => p.tenant_id === tenant.id).sort((a, b) => b.month.localeCompare(a.month));
  const month = currentMonth();
  // Current bill = this month's bill, or the oldest bill that is still not paid.
  const current = mine.find((p) => p.month === month) || [...mine].reverse().find((p) => p.status !== 'paid') || null;
  res.json({
    data: {
      tenant: tenantView(tenant),
      room,
      current_bill: current ? paymentView(current) : null,
      history: mine.map(paymentView),
    },
  });
});

// POST /api/me/payments/:id/proof  (multipart/form-data, field "proof")
router.post('/payments/:id/proof', upload.single('proof'), (req, res) => {
  const tenant = me(req);
  const payment = data().payments.find((p) => p.id === toId(req.params.id));
  const cleanup = () => req.file && fs.rm(req.file.path, { force: true }, () => {});
  if (!payment || payment.tenant_id !== tenant.id) {
    cleanup();
    throw new HttpError(404, 'Bill not found');
  }
  if (payment.status === 'paid') {
    cleanup();
    throw new HttpError(409, 'This bill is already paid');
  }
  if (!req.file) throw new HttpError(400, 'Choose an image or PDF file first');
  deleteProofFile(payment.proof_file);
  payment.proof_file = req.file.filename;
  payment.status = 'waiting_review';
  res.json({ data: paymentView(payment) });
});

module.exports = router;
