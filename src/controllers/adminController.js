
const pool = require('../config/db');

// ==========================================
// 1. ADMIN DASHBOARD STATISTICS
// ==========================================

const getStats = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                COUNT(*) FILTER (
                    WHERE status <> 'Dibatalkan'
                )::INTEGER AS total_orders,

                COUNT(*) FILTER (
                    WHERE status = 'Diproses'
                    AND event_date = CURRENT_DATE
                )::INTEGER AS today_process_orders,

                COALESCE(
                    SUM(payable_now) FILTER (
                        WHERE payment_status = 'DP 50% Diterima'
                    ),
                    0
                )::BIGINT AS total_dp_received,

                COALESCE(
                    SUM(
                        CASE
                            WHEN payment_status = 'DP 50% Diterima'
                                THEN payable_now
                            WHEN payment_status = 'Lunas 100%'
                                THEN total_price
                            ELSE 0
                        END
                    ),
                    0
                )::BIGINT AS total_revenue

            FROM orders
        `);

        return res.status(200).json(result.rows[0]);

    } catch (error) {
        console.error('Get admin stats error:', error.message);

        return res.status(500).json({
            message: 'Gagal mengambil statistik dashboard.'
        });
    }
};

// ==========================================
// 2. GET ALL ORDERS (ADMIN)
// ==========================================

const getOrders = async (req, res) => {
    try {
        const { event_date, sort } = req.query;

        if (event_date) {
            const date = new Date(`${event_date}T00:00:00.000Z`);

            if (
                typeof event_date !== 'string' ||
                !/^\d{4}-\d{2}-\d{2}$/.test(event_date) ||
                Number.isNaN(date.getTime()) ||
                date.toISOString().slice(0, 10) !== event_date
            ) {
                return res.status(400).json({
                    message: 'Format event_date harus YYYY-MM-DD.'
                });
            }
        }

        if (sort && sort !== 'delivery_time_asc') {
            return res.status(400).json({
                message: 'Parameter sort tidak valid.'
            });
        }

        let query = `
            SELECT
                order_id,
                customer_name,
                whatsapp,
                TO_CHAR(event_date, 'YYYY-MM-DD') AS event_date,
                delivery_time,
                delivery_method,
                address,
                payment_scheme,
                payment_status,
                status,
                total_price,
                payable_now,
                items,
                created_at
            FROM orders
        `;

        const values = [];

        if (event_date) {
            query += ` WHERE event_date = $1`;
            values.push(event_date);
        }

        query += sort === 'delivery_time_asc'
            ? ` ORDER BY delivery_time ASC, created_at DESC`
            : ` ORDER BY created_at DESC`;

        const result = await pool.query(query, values);

        return res.status(200).json(result.rows);

    } catch (error) {
        console.error('Get admin orders error:', error.message);

        return res.status(500).json({
            message: 'Gagal mengambil daftar pesanan.'
        });
    }
};

// ==========================================
// 3. UPDATE ORDER AND PAYMENT STATUS (ADMIN)
// ==========================================

const updateOrder = async (req, res) => {
    try {
        const { status, payment_status } = req.body || {};

        const allowedStatuses = [
            'Menunggu Pembayaran',
            'Diproses',
            'Dikirim',
            'Selesai',
            'Dibatalkan'
        ];

        const allowedPaymentStatuses = [
            'Belum Bayar',
            'DP 50% Diterima',
            'Lunas 100%'
        ];

        if (status === undefined && payment_status === undefined) {
            return res.status(400).json({
                message: 'Status pesanan atau pembayaran harus diisi.'
            });
        }

        if (
            status !== undefined &&
            !allowedStatuses.includes(status)
        ) {
            return res.status(400).json({
                message: 'Status pesanan tidak valid.'
            });
        }

        if (
            payment_status !== undefined &&
            !allowedPaymentStatuses.includes(payment_status)
        ) {
            return res.status(400).json({
                message: 'Status pembayaran tidak valid.'
            });
        }

        const fields = [];
        const values = [];

        if (status !== undefined) {
            values.push(status);
            fields.push(`status = $${values.length}`);
        }

        if (payment_status !== undefined) {
            values.push(payment_status);
            fields.push(`payment_status = $${values.length}`);
        }

        values.push(req.params.id);

        const query = `
            UPDATE orders
            SET ${fields.join(', ')}
            WHERE order_id = $${values.length}
            RETURNING
                order_id,
                status,
                payment_status
        `;

        const result = await pool.query(query, values);

        if (result.rowCount === 0) {
            return res.status(404).json({
                message: 'Pesanan tidak ditemukan.'
            });
        }

        return res.status(200).json({
            message: 'Pesanan berhasil diperbarui.',
            order: result.rows[0]
        });

    } catch (error) {
        console.error('Update admin order error:', error.message);

        return res.status(500).json({
            message: 'Gagal memperbarui pesanan.'
        });
    }
};

// ==========================================
// 4. GET CUSTOMERS (ADMIN)
// ==========================================

const getCustomers = async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                ROW_NUMBER() OVER (
                    ORDER BY MAX(o.created_at) DESC
                ) AS id,

                (
                    ARRAY_AGG(
                        o.customer_name
                        ORDER BY o.created_at DESC
                    )
                )[1] AS full_name,

                au.email,
                o.whatsapp,

                COUNT(*) FILTER (
                    WHERE o.status <> 'Dibatalkan'
                )::INTEGER AS total_orders,

                MAX(o.created_at) AS created_at

            FROM orders o

            LEFT JOIN LATERAL (
                SELECT email
                FROM auth_users
                WHERE whatsapp IS NOT NULL
                  AND REGEXP_REPLACE(whatsapp, '[^0-9]', '', 'g')
                    = REGEXP_REPLACE(o.whatsapp, '[^0-9]', '', 'g')
                ORDER BY created_at DESC
                LIMIT 1
            ) au ON TRUE

            WHERE o.whatsapp IS NOT NULL
              AND TRIM(o.whatsapp) <> ''

            GROUP BY
                REGEXP_REPLACE(o.whatsapp, '[^0-9]', '', 'g'),
                o.whatsapp,
                au.email

            ORDER BY MAX(o.created_at) DESC
        `);

        const customers = result.rows.map((customer) => ({
            ...customer,
            id: Number(customer.id),
            total_orders: Number(customer.total_orders)
        }));

        return res.status(200).json(customers);

    } catch (error) {
        console.error('Get admin customers error:', error.message);

        return res.status(500).json({
            message: 'Gagal mengambil daftar pelanggan.'
        });
    }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
    getStats,
    getOrders,
    updateOrder,
    getCustomers
};
