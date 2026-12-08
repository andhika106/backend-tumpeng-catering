
const crypto = require('crypto');
const pool = require('../config/db');

const REQUIRED_FIELDS = [
  'customer_name',
  'whatsapp',
  'event_date',
  'delivery_time',
  'delivery_method',
  'address',
  'payment_scheme',
  'total_price',
  'payable_now',
];

const isValidDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};

const generateUniqueOrderId = async (client) => {
  // Format TMP-XXXX; maksimal 10 percobaan.
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const digits = String(crypto.randomInt(0, 10000)).padStart(4, '0');
    const candidate = `TMP-${digits}`;

    const existing = await client.query(
      'SELECT 1 FROM orders WHERE order_id = $1 LIMIT 1',
      [candidate]
    );

    if (existing.rowCount === 0) return candidate;
  }

  throw new Error('Tidak dapat membuat nomor pesanan unik.');
};

const createOrder = async (req, res) => {
  const body = req.body || {};

  const {
    customer_name,
    whatsapp,
    event_date,
    delivery_time,
    delivery_method,
    address,
    payment_scheme,
    total_price,
    payable_now,
    items,
  } = body;

  // 1. Validasi field wajib
  for (const field of REQUIRED_FIELDS) {
    const value = body[field];

    if (
      value === undefined ||
      value === null ||
      String(value).trim() === ''
    ) {
      return res.status(400).json({
        message: `Field ${field} wajib diisi.`,
      });
    }
  }

  // 2. Validasi tanggal
  if (!isValidDate(event_date)) {
    return res.status(400).json({
      message: 'Format event_date harus YYYY-MM-DD dan merupakan tanggal yang valid.',
    });
  }

  // 3. Validasi items
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({
      message: 'Items harus berupa array dan minimal berisi satu item.',
    });
  }

  // 4. Validasi harga
  if (
    !Number.isInteger(Number(total_price)) ||
    !Number.isInteger(Number(payable_now)) ||
    Number(total_price) < 0 ||
    Number(payable_now) < 0
  ) {
    return res.status(400).json({
      message: 'total_price dan payable_now harus berupa angka bulat non-negatif.',
    });
  }

  // 5. Validasi metode pembayaran
  if (!['DP_50', 'FULL_100'].includes(payment_scheme)) {
    return res.status(400).json({
      message: 'payment_scheme harus DP_50 atau FULL_100.',
    });
  }

  const quotaValue = Number.parseInt(process.env.DAILY_QUOTA, 10);

  const dailyQuota =
    Number.isInteger(quotaValue) && quotaValue >= 0
      ? quotaValue
      : 5;

  let client;

  try {
    client = await pool.connect();

    await client.query('BEGIN');

    // Mengunci tabel agar pemeriksaan kuota konsisten
    // terhadap transaksi pembuatan pesanan lainnya.
    await client.query(
      'LOCK TABLE orders IN SHARE ROW EXCLUSIVE MODE'
    );

    // 6. Ambil pengaturan kuota khusus dari admin
    const overrideResult = await client.query(
      `SELECT max_quota, is_locked
       FROM calendar_overrides
       WHERE event_date = $1
       FOR UPDATE`,
      [event_date]
    );

    const override = overrideResult.rows[0];

    // 7. Tolak jika tanggal dikunci admin
    if (override && override.is_locked === true) {
      await client.query('ROLLBACK');

      return res.status(400).json({
        message: 'Tanggal tersebut sedang ditutup dan tidak menerima pesanan.',
      });
    }

    // 8. Tentukan kuota yang berlaku
    const maxQuota = override
      ? Number(override.max_quota)
      : dailyQuota;

    // 9. Hitung pesanan aktif pada tanggal tersebut
    const quotaResult = await client.query(
      `SELECT COUNT(*)::int AS booked
       FROM orders
       WHERE event_date = $1
         AND status != 'Dibatalkan'`,
      [event_date]
    );

    const booked = Number(quotaResult.rows[0].booked);

    // 10. Tolak jika kuota penuh
    if (booked >= maxQuota) {
      await client.query('ROLLBACK');

      return res.status(400).json({
        message: 'Kuota dapur pada tanggal tersebut sudah penuh.',
      });
    }

    // 11. Buat nomor pesanan
    const orderId = await generateUniqueOrderId(client);

    // 12. Simpan pesanan
    const insertResult = await client.query(
      `INSERT INTO orders (
         order_id,
         customer_name,
         whatsapp,
         event_date,
         delivery_time,
         delivery_method,
         address,
         payment_scheme,
         items,
         total_price,
         payable_now
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10, $11)
       RETURNING
         order_id,
         customer_name,
         whatsapp,
         TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
         delivery_time,
         delivery_method,
         address,
         payment_scheme,
         items,
         total_price,
         payable_now,
         status,
         created_at`,
      [
        orderId,
        customer_name,
        whatsapp,
        event_date,
        delivery_time,
        delivery_method,
        address,
        payment_scheme,
        JSON.stringify(items),
        Number(total_price),
        Number(payable_now),
      ]
    );

    await client.query('COMMIT');

    const order = insertResult.rows[0];

    order.total_price = Number.parseInt(order.total_price, 10);
    order.payable_now = Number.parseInt(order.payable_now, 10);

    return res.status(201).json(order);
  } catch (error) {
    if (client) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Gagal membatalkan transaksi:', rollbackError);
      }
    }

    console.error('Gagal membuat pesanan:', error);

    return res.status(500).json({
      message: 'Gagal membuat pesanan.',
    });
  } finally {
    if (client) client.release();
  }
};

// UPDATE STATUS PESANAN
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body || {};

    if (typeof status !== 'string' || !status.trim()) {
      return res.status(400).json({
        message: 'Status pesanan wajib diisi.',
      });
    }

    const result = await pool.query(
      `UPDATE orders
       SET status = $1
       WHERE order_id = $2
       RETURNING order_id, status`,
      [status.trim(), req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        message: 'Pesanan tidak ditemukan.',
      });
    }

    return res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error('Gagal memperbarui status pesanan:', error);

    return res.status(500).json({
      message: 'Gagal memperbarui status pesanan.',
    });
  }
};

module.exports = {
  createOrder,
  updateOrderStatus,
};
