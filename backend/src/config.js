// Twelve-Factor III (Config): load all environment-specific settings in one place.
require('dotenv').config({ quiet: true });
const path = require('node:path');

const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  host: process.env.HOST || '0.0.0.0',
  port: Number(process.env.PORT) || 3000,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  corsOrigin: (process.env.CORS_ORIGIN || '*').trim(),
  uploadDir: path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads')),
  appTz: process.env.APP_TZ || 'Asia/Jakarta',
  get todayOverride() {
    return process.env.TODAY || '';
  },
};

module.exports = config;
