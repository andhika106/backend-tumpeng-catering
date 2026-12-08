
const pool = require('../config/db');

// 1. GET REVIEWS PUBLIK
// Hanya menampilkan ulasan yang terlihat
const getReviews = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, order_id, customer_name, event_moment,
              rating, comment, created_at
       FROM reviews
       WHERE is_visible = TRUE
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
    return res.status(500).json({
      message: 'Gagal mengambil daftar ulasan.',
    });
  }
};

// 2. CREATE REVIEW
const createReview = async (req, res) => {
  try {
    const body = req.body || {};
    const {
      order_id = null,
      customer_name,
      event_moment = null,
      rating,
      comment,
    } = body;

    if (typeof customer_name !== 'string' || !customer_name.trim()) {
      return res.status(400).json({
        message: 'Nama pelanggan wajib diisi.',
      });
    }

    if (typeof comment !== 'string' || !comment.trim()) {
      return res.status(400).json({
        message: 'Komentar ulasan wajib diisi.',
      });
    }

    if (
      rating === undefined ||
      rating === null ||
      rating === '' ||
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5
    ) {
      return res.status(400).json({
        message: 'Rating harus berupa angka bulat dari 1 sampai 5.',
      });
    }

    const result = await pool.query(
      `INSERT INTO reviews
        (order_id, customer_name, event_moment, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, order_id, customer_name, event_moment,
                 rating, comment, created_at, is_visible`,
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
      return res.status(400).json({
        message: 'Nomor pesanan pada ulasan tidak ditemukan.',
      });
    }

    return res.status(500).json({
      message: 'Gagal menyimpan ulasan.',
    });
  }
};

// 3. GET SEMUA REVIEWS UNTUK ADMIN
const getAdminReviews = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, order_id, customer_name, event_moment,
              rating, comment, is_visible, created_at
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
    console.error('Gagal mengambil ulasan admin:', error);
    return res.status(500).json({
      message: 'Gagal mengambil daftar ulasan admin.',
    });
  }
};

// 4. ADMIN UPDATE VISIBILITY REVIEW
const updateReviewVisibility = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_visible } = req.body || {};

    if (typeof is_visible !== 'boolean') {
      return res.status(400).json({
        message: 'is_visible harus berupa boolean.',
      });
    }

    const result = await pool.query(
      `UPDATE reviews
       SET is_visible = $1
       WHERE id = $2
       RETURNING id, customer_name, rating, comment,
                 is_visible, created_at`,
      [is_visible, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Ulasan tidak ditemukan.',
      });
    }

    return res.status(200).json({
      message: 'Visibilitas ulasan berhasil diperbarui.',
      review: {
        ...result.rows[0],
        id: Number.parseInt(result.rows[0].id, 10),
        rating: Number.parseInt(result.rows[0].rating, 10),
      },
    });
  } catch (error) {
    console.error('Gagal memperbarui visibilitas ulasan:', error);
    return res.status(500).json({
      message: 'Gagal memperbarui visibilitas ulasan.',
    });
  }
};

module.exports = {
  getReviews,
  createReview,
  getAdminReviews,
  updateReviewVisibility,
};
