// Twelve-Factor III (Config): centralize front-end config from environment / runtime config.
export const config = {
  apiUrl: (window.__KOSTAPP_CONFIG__?.API_URL || import.meta.env.VITE_API_URL || '').replace(/\/$/, ''),
  appTz: import.meta.env.VITE_APP_TZ || 'Asia/Jakarta',
};
