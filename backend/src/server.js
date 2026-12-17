const os = require('node:os');
const config = require('./config');
const { createApp } = require('./app');

if (!process.env.JWT_SECRET) {
  console.warn('[kostapp] JWT_SECRET is not set, using an insecure dev secret. Set it in production,');
  console.warn('           and use the SAME value on every backend VM behind the load balancer.');
}

createApp().listen(config.port, config.host, () => {
  console.log(`[kostapp] API listening on http://${config.host}:${config.port} (instance ${os.hostname()})`);
});
