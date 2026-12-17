const config = require('./config');

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// Today's date as YYYY-MM-DD in the kost's time zone.
// Set TODAY=2026-12-10 to pretend it is another day (handy for demoing overdue tenants).
function today() {
  if (config.todayOverride) return config.todayOverride;
  return new Date().toLocaleDateString('en-CA', { timeZone: config.appTz });
}

function currentMonth() {
  return today().slice(0, 7);
}

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function requireFields(body, fields) {
  const missing = fields.filter((f) => body[f] === undefined || body[f] === null || String(body[f]).trim() === '');
  if (missing.length) {
    throw new HttpError(400, `Missing required field(s): ${missing.join(', ')}`, { missing });
  }
}

function toId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Invalid id');
  return id;
}

module.exports = { HttpError, today, currentMonth, requireFields, toId, MONTH_RE, DATE_RE, EMAIL_RE };
