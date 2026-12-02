const express = require('express');
const bcrypt = require('bcryptjs');
const { data, nextId } = require('../store');
const { HttpError, requireFields, EMAIL_RE } = require('../utils');
const { signToken, authenticate } = require('../middleware/auth');

const router = express.Router();

function publicUser(record, role) {
  return { id: record.id, role, name: record.name, email: record.email };
}

function findByIdentifier(identifier) {
  const key = String(identifier).trim().toLowerCase();
  const match = (u) => u.email.toLowerCase() === key || (u.username && u.username.toLowerCase() === key);
  const owner = data().owners.find(match);
  if (owner) return { record: owner, role: 'owner' };
  const tenant = data().tenants.find(match);
  if (tenant) return { record: tenant, role: 'tenant' };
  return null;
}

function emailTaken(email) {
  const key = email.toLowerCase();
  return [...data().owners, ...data().tenants].some((u) => u.email.toLowerCase() === key);
}

// POST /api/auth/login  { identifier: email or username, password }
router.post('/login', async (req, res) => {
  requireFields(req.body, ['identifier', 'password']);
  const found = findByIdentifier(req.body.identifier);
  const ok = found && (await bcrypt.compare(String(req.body.password), found.record.password_hash));
  if (!ok) throw new HttpError(401, 'Wrong email/username or password');
  const user = publicUser(found.record, found.role);
  res.json({ token: signToken(user), user });
});

// POST /api/auth/register  { name, email, password, role: owner|tenant }
router.post('/register', async (req, res) => {
  requireFields(req.body, ['name', 'email', 'password', 'role']);
  const { name, email, password, role } = req.body;
  if (!['owner', 'tenant'].includes(role)) throw new HttpError(400, 'Role must be owner or tenant');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Email is not valid');
  if (String(password).length < 6) throw new HttpError(400, 'Password must be at least 6 characters');
  if (emailTaken(email)) throw new HttpError(409, 'Email is already registered');

  const password_hash = await bcrypt.hash(String(password), 10);
  let record;
  if (role === 'owner') {
    record = { id: nextId('owners'), name: name.trim(), email: email.trim(), username: null, password_hash };
    data().owners.push(record);
  } else {
    // A new tenant has no room yet; the owner assigns one from the Tenants page.
    record = {
      id: nextId('tenants'), name: name.trim(), email: email.trim(), username: null, phone: '',
      room_id: null, move_in_date: null, status: 'unassigned', password_hash,
    };
    data().tenants.push(record);
  }
  const user = publicUser(record, role);
  res.status(201).json({ token: signToken(user), user });
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  const list = req.user.role === 'owner' ? data().owners : data().tenants;
  const record = list.find((u) => u.id === req.user.id);
  if (!record) throw new HttpError(401, 'Account no longer exists');
  res.json({ user: publicUser(record, req.user.role) });
});

module.exports = router;
