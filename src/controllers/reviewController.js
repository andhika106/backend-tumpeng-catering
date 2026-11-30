const pool = require('../config/db');

const getReviews = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, order_id, customer_name, event_moment, rating, comment, created_at
       FROM reviews
       ORDER BY created_at DESC`
    );

    const reviews = result.rows.map((review) => ({
      ...review,
      id: Number.parseInt(review.id, 10),
      rating: Number.parseInt(review.rating, 10),
    }));

    return res.status(200).json(reviews);
  } catch (error) {
    console.error('Gagal mengambil ulasan:', error);
    return res.status(500).json({ message: 'Gagal mengambil daftar ulasan.' });
  }
};

const createReview = async (req, res) => {
  try {
    const body = req.body || {};
    const { order_id = null, customer_name, event_moment = null, rating, comment } = body;

    if (typeof customer_name !== 'string' || !customer_name.trim()) {
      return res.status(400).json({ message: 'Nama pelanggan wajib diisi.' });
    }

    if (typeof comment !== 'string' || !comment.trim()) {
      return res.status(400).json({ message: 'Komentar ulasan wajib diisi.' });
    }

    if (
      rating === undefined || rating === null || rating === '' ||
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 || Number(rating) > 5
    ) {
      return res.status(400).json({ message: 'Rating harus berupa angka bulat dari 1 sampai 5.' });
    }

    const result = await pool.query(
      `INSERT INTO reviews (order_id, customer_name, event_moment, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, order_id, customer_name, event_moment, rating, comment, created_at`,
      [
        order_id || null,
        customer_name.trim(),
        event_moment,
        Number(rating),
        comment.trim(),
      ]
    );

    const review = result.rows[0];
    review.id = Number.parseInt(review.id, 10);
    review.rating = Number.parseInt(review.rating, 10);

    return res.status(201).json(review);
  } catch (error) {
    console.error('Gagal menyimpan ulasan:', error);
    if (error.code === '23503') {
      return res.status(400).json({ message: 'Nomor pesanan pada ulasan tidak ditemukan.' });
    }
    return res.status(500).json({ message: 'Gagal menyimpan ulasan.' });
  }
};

module.exports = { getReviews, createReview };
