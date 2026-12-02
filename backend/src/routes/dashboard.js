// Dashboard Summary (FR7) and Overdue Report (FR6) - owner only.
// These features combine Room + Tenant + Payment entities.
const { data } = require('../store');
const { today, currentMonth } = require('../utils');
const { paymentView, findRoom } = require('../views');

const DUE_DAY = 5;

// Overdue = active tenant with no PAID payment for the current month, after the 5th.
function overdueTenants() {
  const month = currentMonth();
  const day = Number(today().slice(8, 10));
  if (day <= DUE_DAY) return [];
  return data().tenants
    .filter((t) => t.status === 'active')
    .filter((t) => !data().payments.some((p) => p.tenant_id === t.id && p.month === month && p.status === 'paid'))
    .map((t) => {
      const room = findRoom(t.room_id);
      const bill = data().payments.find((p) => p.tenant_id === t.id && p.month === month) || null;
      return {
        tenant_id: t.id,
        name: t.name,
        phone: t.phone,
        room_number: room ? room.room_number : '-',
        amount: bill ? bill.amount : room ? room.price : 0,
        bill_id: bill ? bill.id : null,
        bill_status: bill ? bill.status : 'no_bill',
        days_late: day - DUE_DAY,
      };
    });
}

function dashboard(_req, res) {
  const month = currentMonth();
  const { rooms, payments } = data();
  const occupied = rooms.filter((r) => r.status === 'occupied').length;
  const income = payments.filter((p) => p.month === month && p.status === 'paid').reduce((s, p) => s + p.amount, 0);
  const open = payments.filter((p) => p.status !== 'paid');
  const recent = [...payments]
    .sort((a, b) => b.month.localeCompare(a.month) || b.id - a.id)
    .slice(0, 5)
    .map(paymentView);

  res.json({
    data: {
      today: today(),
      month,
      income_this_month: income,
      rooms: { total: rooms.length, occupied, available: rooms.length - occupied },
      occupancy_rate: rooms.length ? Math.round((occupied / rooms.length) * 100) : 0,
      unpaid: { count: open.length, outstanding: open.reduce((s, p) => s + p.amount, 0) },
      overdue: overdueTenants(),
      recent_payments: recent,
    },
  });
}

function overdue(_req, res) {
  res.json({ data: overdueTenants(), month: currentMonth(), due_day: DUE_DAY });
}

module.exports = { dashboard, overdue };
