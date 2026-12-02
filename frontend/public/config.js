// Where the backend API lives. Leave empty to call the same origin (/api, e.g. via nginx proxy or Vite dev proxy).
// On AWS, set it to the backend load balancer, e.g. "http://kostapp-api-lb-123.ap-southeast-1.elb.amazonaws.com"
window.__KOSTAPP_CONFIG__ = {
  API_URL: '',
};
