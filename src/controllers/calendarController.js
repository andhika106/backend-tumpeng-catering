const pool = require('../config/db');

const getCalendar = async (req, res) => {
  try {
    const { month } = req.query;

    if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      return res.status(400).json({
        message: 'Format parameter month harus YYYY-MM, contohnya 2026-11.',
      });
    }

    const quotaValue = Number.parseInt(process.env.DAILY_QUOTA, 10);
    const dailyQuota = Number.isInteger(quotaValue) && quotaValue >= 0 ? quotaValue : 5;

    const result = await pool.query(
      `SELECT event_date, COUNT(*)::int AS booked
       FROM orders
       WHERE TO_CHAR(event_date, 'YYYY-MM') = $1
         AND status != 'Dibatalkan'
       GROUP BY event_date`,
      [month]
    );

    const bookedByDate = new Map(
      result.rows.map((row) => [
        row.event_date instanceof Date
          ? row.event_date.toISOString().slice(0, 10)
          : String(row.event_date).slice(0, 10),
        Number.parseInt(row.booked, 10),
      ])
    );

    const [year, monthNumber] = month.split('-').map(Number);
    const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const calendar = [];

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = `${month}-${String(day).padStart(2, '0')}`;
      const booked = bookedByDate.get(date) || 0;
      const remainingSlots = Math.max(0, dailyQuota - booked);

      let status = 'available';
      if (remainingSlots === 0) status = 'full';
      else if (remainingSlots <= 2) status = 'limited';

      calendar.push({
        date,
        day: Number(day),
        status,
        remaining_slots: Number(remainingSlots),
      });
    }

    return res.status(200).json(calendar);
  } catch (error) {
    console.error('Gagal mengambil kalender:', error);
    return res.status(500).json({ message: 'Gagal mengambil data kalender.' });
  }
};

module.exports = { getCalendar };
