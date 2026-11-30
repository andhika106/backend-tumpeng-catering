const pool = require('../config/db');

const verifyCustomer = async (req, res) => {
  try {
    const { full_name, whatsapp, event_moment = null, verify_code = null } = req.body || {};

    if (
      typeof full_name !== 'string' || !full_name.trim() ||
      typeof whatsapp !== 'string' || !whatsapp.trim()
    ) {
      return res.status(400).json({
        message: 'Nama lengkap dan nomor WhatsApp wajib diisi.',
      });
    }

    const result = await pool.query(
      `INSERT INTO customers (full_name, whatsapp, event_moment, verify_code, verified)
       VALUES ($1, $2, $3, $4, TRUE)
       ON CONFLICT (whatsapp) DO UPDATE SET
         full_name = EXCLUDED.full_name,
         event_moment = EXCLUDED.event_moment,
         verify_code = EXCLUDED.verify_code,
         verified = TRUE
       RETURNING full_name, whatsapp, event_moment, verify_code, verified`,
      [full_name.trim(), whatsapp.trim(), event_moment, verify_code]
    );

    // Upsert dapat menghasilkan baris baru atau memperbarui baris lama.
    return res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error('Gagal memverifikasi pelanggan:', error);
    return res.status(500).json({ message: 'Gagal menyimpan data pelanggan.' });
  }
};

module.exports = { verifyCustomer };
