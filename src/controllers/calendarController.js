
const pool = require('../config/db');

// Validasi format tanggal YYYY-MM-DD
const isValidDate = (date) => {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date
  );
};

// 1. GET CALENDAR PUBLIK
const getCalendar = async (req, res) => {
  try {
    const { month } = req.query;

    if (
      typeof month !== 'string' ||
      !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)
    ) {
      return res.status(400).json({
        message: 'Format parameter month harus YYYY-MM, contohnya 2026-11.',
      });
    }

    const quotaValue = Number.parseInt(process.env.DAILY_QUOTA, 10);
    const dailyQuota =
      Number.isInteger(quotaValue) && quotaValue >= 0 ? quotaValue : 5;

    // Ambil jumlah pesanan setiap tanggal
    const ordersResult = await pool.query(
      `SELECT
         TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
         COUNT(*)::int AS booked
       FROM orders
       WHERE TO_CHAR(event_date, 'YYYY-MM') = $1
         AND status != 'Dibatalkan'
       GROUP BY event_date`,
      [month]
    );

    // Ambil pengaturan kuota dari admin
    const overridesResult = await pool.query(
      `SELECT
         TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
         max_quota,
         is_locked
       FROM calendar_overrides
       WHERE TO_CHAR(event_date, 'YYYY-MM') = $1`,
      [month]
    );

    const bookedByDate = new Map(
      ordersResult.rows.map((row) => [
        row.event_date,
        Number(row.booked),
      ])
    );

    const overridesByDate = new Map(
      overridesResult.rows.map((row) => [
        row.event_date,
        {
          max_quota: Number(row.max_quota),
          is_locked: row.is_locked,
        },
      ])
    );

    const [year, monthNumber] = month.split('-').map(Number);

    const daysInMonth = new Date(
      Date.UTC(year, monthNumber, 0)
    ).getUTCDate();

    const calendar = [];

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = `${month}-${String(day).padStart(2, '0')}`;

      const booked = bookedByDate.get(date) || 0;
      const override = overridesByDate.get(date);

      const maxQuota = override
        ? override.max_quota
        : dailyQuota;

      const isLocked = override
        ? override.is_locked
        : false;

      const remainingSlots = isLocked
        ? 0
        : Math.max(0, maxQuota - booked);

      let status = 'available';

      if (isLocked) {
        status = 'locked';
      } else if (remainingSlots === 0) {
        status = 'full';
      } else if (remainingSlots <= 2) {
        status = 'limited';
      }

      calendar.push({
        date,
        day,
        status,
        remaining_slots: remainingSlots,
        max_quota: maxQuota,
        is_locked: isLocked,
      });
    }

    return res.status(200).json(calendar);
  } catch (error) {
    console.error('Gagal mengambil kalender:', error);

    return res.status(500).json({
      message: 'Gagal mengambil data kalender.',
    });
  }
};

// 2. ADMIN UPDATE CALENDAR OVERRIDE
const updateCalendarOverride = async (req, res) => {
  try {
    const { date } = req.params;
    const { max_quota, is_locked } = req.body || {};

    if (!isValidDate(date)) {
      return res.status(400).json({
        message: 'Format tanggal harus YYYY-MM-DD.',
      });
    }

    if (!Number.isInteger(max_quota) || max_quota < 0) {
      return res.status(400).json({
        message: 'max_quota harus berupa bilangan bulat minimal 0.',
      });
    }

    if (typeof is_locked !== 'boolean') {
      return res.status(400).json({
        message: 'is_locked harus berupa boolean.',
      });
    }

    const result = await pool.query(
      `INSERT INTO calendar_overrides
        (event_date, max_quota, is_locked, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (event_date)
       DO UPDATE SET
         max_quota = EXCLUDED.max_quota,
         is_locked = EXCLUDED.is_locked,
         updated_at = NOW()
       RETURNING
         TO_CHAR(event_date, 'YYYY-MM-DD') AS date,
         max_quota,
         is_locked,
         updated_at`,
      [date, max_quota, is_locked]
    );

    return res.status(200).json({
      message: 'Pengaturan kalender berhasil diperbarui.',
      calendar: result.rows[0],
    });
  } catch (error) {
    console.error('Gagal memperbarui kalender:', error);

    return res.status(500).json({
      message: 'Gagal memperbarui pengaturan kalender.',
    });
  }
};

module.exports = {
  getCalendar,
  updateCalendarOverride,
};
