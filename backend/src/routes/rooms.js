// Manage Rooms (FR1) - owner only.
const express = require('express');
const { data, nextId } = require('../store');
const { HttpError, requireFields, toId } = require('../utils');
const { roomView } = require('../views');

const router = express.Router();
const ROOM_TYPES = ['Single', 'Single + AC', 'Double'];

function validate(body, currentId = null) {
  const out = {};
  if (body.room_number !== undefined) {
    const num = String(body.room_number).trim().toUpperCase();
    if (!num) throw new HttpError(400, 'Room number is required');
    const dup = data().rooms.find((r) => r.room_number.toUpperCase() === num && r.id !== currentId);
    if (dup) throw new HttpError(409, `Room ${num} already exists`); // NFR8: no duplicate room numbers
    out.room_number = num;
  }
  if (body.type !== undefined) {
    if (!ROOM_TYPES.includes(body.type)) throw new HttpError(400, `Type must be one of: ${ROOM_TYPES.join(', ')}`);
    out.type = body.type;
  }
  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price <= 0) throw new HttpError(400, 'Price must be a positive number'); // NFR8
    out.price = Math.round(price);
  }
  return out;
}

function getRoom(id) {
  const room = data().rooms.find((r) => r.id === id);
  if (!room) throw new HttpError(404, 'Room not found');
  return room;
}

// GET /api/rooms?q=A-1&status=occupied|available
router.get('/', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const status = req.query.status;
  let rooms = data().rooms;
  if (status) rooms = rooms.filter((r) => r.status === status);
  if (q) rooms = rooms.filter((r) => r.room_number.toLowerCase().includes(q) || r.type.toLowerCase().includes(q));
  rooms = [...rooms].sort((a, b) => a.room_number.localeCompare(b.room_number));
  const all = data().rooms;
  res.json({
    data: rooms.map(roomView),
    summary: {
      total: all.length,
      occupied: all.filter((r) => r.status === 'occupied').length,
      available: all.filter((r) => r.status === 'available').length,
    },
  });
});

router.get('/:id', (req, res) => {
  res.json({ data: roomView(getRoom(toId(req.params.id))) });
});

router.post('/', (req, res) => {
  requireFields(req.body, ['room_number', 'type', 'price']);
  const room = { id: nextId('rooms'), ...validate(req.body), status: 'available' };
  data().rooms.push(room);
  res.status(201).json({ data: roomView(room) });
});

router.put('/:id', (req, res) => {
  const room = getRoom(toId(req.params.id));
  // Status is not edited directly: it follows assign / check-out (FR3, FR4).
  Object.assign(room, validate(req.body, room.id));
  res.json({ data: roomView(room) });
});

router.delete('/:id', (req, res) => {
  const room = getRoom(toId(req.params.id));
  if (room.status === 'occupied') throw new HttpError(409, 'Check out the tenant before deleting an occupied room');
  data().rooms = data().rooms.filter((r) => r.id !== room.id);
  res.status(204).end();
});

module.exports = router;
