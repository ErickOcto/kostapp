const os = require('node:os');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

if (!process.env.JWT_SECRET) {
  console.warn('[kostapp] JWT_SECRET is not set, using an insecure dev secret. Set it in production,');
  console.warn('           and use the SAME value on every backend VM behind the load balancer.');
}

createApp().listen(PORT, HOST, () => {
  console.log(`[kostapp] API listening on http://${HOST}:${PORT} (instance ${os.hostname()})`);
});
