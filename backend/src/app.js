const express = require('express');
const cors = require('cors');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
const multer = require('multer');

const { data } = require('./store');
const config = require('./config');
const { HttpError, toId } = require('./utils');
const { authenticate, requireRole } = require('./middleware/auth');
const { UPLOAD_DIR } = require('./uploads');

const startedAt = Date.now();

function createApp() {
  const app = express();

  // The static frontend lives on another VM/origin, so the API must allow CORS.
  // CORS_ORIGIN=http://frontend-host  (comma-separated). Default: allow all (dev).
  const raw = config.corsOrigin;
  const origins = raw === '*' ? true : raw.split(',').map((s) => s.trim());
  app.use(cors({ origin: origins, exposedHeaders: ['X-Instance'] }));
  app.use(express.json({ limit: '100kb' }));

  // Tag every response with the VM that served it, to see round-robin working behind the load balancer.
  app.use((_req, res, next) => {
    res.set('X-Instance', os.hostname());
    next();
  });

  // Health check for the load balancer target group.
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', instance: os.hostname(), uptime_s: Math.round((Date.now() - startedAt) / 1000) });
  });

  app.use('/api/auth', require('./routes/auth'));

  // Owner-only management API
  const owner = [authenticate, requireRole('owner')];
  app.use('/api/rooms', owner, require('./routes/rooms'));
  app.use('/api/tenants', owner, require('./routes/tenants'));
  app.use('/api/payments', owner, require('./routes/payments'));
  const reports = require('./routes/dashboard');
  app.get('/api/dashboard', owner, reports.dashboard);
  app.get('/api/overdue', owner, reports.overdue);

  // Tenant-only API
  app.use('/api/me', authenticate, requireRole('tenant'), require('./routes/me'));

  // Proof download: the owner, or the tenant who owns the bill.
  app.get('/api/proofs/:paymentId', authenticate, (req, res) => {
    const payment = data().payments.find((p) => p.id === toId(req.params.paymentId));
    const allowed = payment && (req.user.role === 'owner' || payment.tenant_id === req.user.id);
    if (!allowed) throw new HttpError(404, 'Proof not found');
    if (!payment.proof_file) throw new HttpError(404, 'No proof uploaded for this bill');
    const file = path.join(UPLOAD_DIR, path.basename(payment.proof_file));
    if (!fs.existsSync(file)) {
      // Uploaded on another backend VM (local disk is not shared) - see README "Known limitations".
      throw new HttpError(404, 'Proof file is stored on another server instance');
    }
    res.sendFile(file);
  });

  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Endpoint not found')));

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      const message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 1 MB)' : err.message;
      return res.status(400).json({ error: message });
    }
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Body must be valid JSON' });
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message, details: err.details });
  });

  return app;
}

module.exports = { createApp };
