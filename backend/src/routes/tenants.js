// Manage Tenants (FR1), Assign Tenant to Room (FR3), Check-out Tenant (FR4) - owner only.
const express = require('express');
const bcrypt = require('bcryptjs');
const { data, nextId } = require('../store');
const { HttpError, requireFields, toId, today, EMAIL_RE, DATE_RE } = require('../utils');
const { tenantView } = require('../views');

const router = express.Router();

function getTenant(id) {
  const tenant = data().tenants.find((t) => t.id === id);
  if (!tenant) throw new HttpError(404, 'Tenant not found');
  return tenant;
}

function validate(body, currentId = null) {
  const out = {};
  if (body.name !== undefined) {
    if (!String(body.name).trim()) throw new HttpError(400, 'Name is required');
    out.name = String(body.name).trim();
  }
  if (body.email !== undefined) {
    const email = String(body.email).trim();
    if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Email is not valid');
    const key = email.toLowerCase();
    const taken = data().owners.some((o) => o.email.toLowerCase() === key)
      || data().tenants.some((t) => t.email.toLowerCase() === key && t.id !== currentId);
    if (taken) throw new HttpError(409, 'Email is already registered');
    out.email = email;
  }
  if (body.phone !== undefined) {
    const phone = String(body.phone).trim();
    if (phone && !/^[0-9+\-\s]{8,16}$/.test(phone)) throw new HttpError(400, 'Phone number is not valid');
    out.phone = phone;
  }
  return out;
}

// Assign = Check Room Availability (<<include>>) + link tenant + mark room occupied.
function assignRoom(tenant, roomId, moveInDate) {
  const room = data().rooms.find((r) => r.id === roomId);
  if (!room) throw new HttpError(404, 'Room not found');
  if (room.status === 'occupied') throw new HttpError(409, `Room ${room.room_number} is already occupied`);
  if (tenant.status === 'active') throw new HttpError(409, `${tenant.name} already has a room. Check out first.`);
  if (moveInDate && !DATE_RE.test(moveInDate)) throw new HttpError(400, 'Check-in date must be YYYY-MM-DD');
  room.status = 'occupied';
  tenant.room_id = room.id;
  tenant.move_in_date = moveInDate || today();
  tenant.status = 'active';
}

function checkOut(tenant) {
  if (tenant.status !== 'active') throw new HttpError(409, `${tenant.name} is not staying in any room`);
  const room = data().rooms.find((r) => r.id === tenant.room_id);
  if (room) room.status = 'available';
  tenant.room_id = null;
  tenant.move_in_date = null;
  tenant.status = 'moved_out';
}

// GET /api/tenants?q=andi&status=active|unassigned
// "unassigned" = anyone without a room (new sign-ups and moved-out tenants).
router.get('/', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  let tenants = data().tenants;
  if (req.query.status === 'active') tenants = tenants.filter((t) => t.status === 'active');
  if (req.query.status === 'unassigned') tenants = tenants.filter((t) => t.status !== 'active');
  if (q) tenants = tenants.filter((t) => [t.name, t.email, t.phone].some((v) => (v || '').toLowerCase().includes(q)));
  const all = data().tenants;
  res.json({
    data: tenants.map(tenantView),
    summary: { total: all.length, active: all.filter((t) => t.status === 'active').length },
  });
});

router.get('/:id', (req, res) => {
  res.json({ data: tenantView(getTenant(toId(req.params.id))) });
});

// POST /api/tenants { name, email, phone, password, room_id?, move_in_date? }
router.post('/', async (req, res) => {
  requireFields(req.body, ['name', 'email', 'password']);
  if (String(req.body.password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
  const tenant = {
    id: nextId('tenants'), username: null, phone: '', ...validate(req.body),
    room_id: null, move_in_date: null, status: 'unassigned',
    password_hash: await bcrypt.hash(String(req.body.password), 10),
  };
  if (req.body.room_id) assignRoom(tenant, toId(req.body.room_id), req.body.move_in_date);
  data().tenants.push(tenant);
  res.status(201).json({ data: tenantView(tenant) });
});

router.put('/:id', async (req, res) => {
  const tenant = getTenant(toId(req.params.id));
  const changes = validate(req.body, tenant.id);
  if (req.body.password) {
    if (String(req.body.password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
    changes.password_hash = await bcrypt.hash(String(req.body.password), 10);
  }
  Object.assign(tenant, changes);
  res.json({ data: tenantView(tenant) });
});

router.delete('/:id', (req, res) => {
  const tenant = getTenant(toId(req.params.id));
  if (tenant.status === 'active') checkOut(tenant); // free the room first
  data().tenants = data().tenants.filter((t) => t.id !== tenant.id);
  res.status(204).end();
});

// POST /api/tenants/:id/assign { room_id, move_in_date? }
router.post('/:id/assign', (req, res) => {
  requireFields(req.body, ['room_id']);
  const tenant = getTenant(toId(req.params.id));
  assignRoom(tenant, toId(req.body.room_id), req.body.move_in_date);
  res.json({ data: tenantView(tenant) });
});

// POST /api/tenants/:id/checkout
router.post('/:id/checkout', (req, res) => {
  const tenant = getTenant(toId(req.params.id));
  checkOut(tenant);
  res.json({ data: tenantView(tenant) });
});

module.exports = router;
