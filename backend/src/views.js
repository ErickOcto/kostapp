// Shape records for API responses: never leak password hashes, and join
// related entities (tenant name, room number) so the frontend needs one call.
const { data } = require('./store');

function findRoom(id) {
  return data().rooms.find((r) => r.id === id) || null;
}

function findTenant(id) {
  return data().tenants.find((t) => t.id === id) || null;
}

function roomView(room) {
  const tenant = data().tenants.find((t) => t.room_id === room.id && t.status === 'active');
  return { ...room, tenant_id: tenant ? tenant.id : null, tenant_name: tenant ? tenant.name : null };
}

function tenantView(tenant) {
  const { password_hash, ...rest } = tenant;
  const room = tenant.room_id ? findRoom(tenant.room_id) : null;
  return { ...rest, room_number: room ? room.room_number : null };
}

function paymentView(payment) {
  const tenant = findTenant(payment.tenant_id);
  const room = findRoom(payment.room_id);
  const { proof_file, ...rest } = payment;
  return {
    ...rest,
    has_proof: Boolean(proof_file),
    tenant_name: tenant ? tenant.name : '(deleted tenant)',
    room_number: room ? room.room_number : '-',
  };
}

module.exports = { findRoom, findTenant, roomView, tenantView, paymentView };
