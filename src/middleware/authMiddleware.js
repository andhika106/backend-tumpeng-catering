
const crypto = require('crypto');
const pool = require('../config/db');

const authenticateUser = async (req, res, next) => {
    let client;

    try {
        const sessionToken = req.cookies.session_token;

        if (!sessionToken) {
            return res.status(401).json({
                message: 'Silakan login terlebih dahulu.'
            });
        }

        const tokenHash = crypto
            .createHash('sha256')
            .update(sessionToken)
            .digest('hex');

        client = await pool.connect();

        const result = await client.query(
            `SELECT
                s.id AS session_id,
                u.id,
                u.full_name,
                u.email,
                u.email_verified,
                u.role
             FROM auth_sessions s
             JOIN auth_users u ON u.id = s.user_id
             WHERE s.token_hash = $1
             AND s.revoked_at IS NULL
             AND s.expires_at > NOW()
             LIMIT 1`,
            [tokenHash]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: 'Sesi login tidak valid atau sudah kedaluwarsa.'
            });
        }

        req.user = result.rows[0];

        next();

    } catch (error) {
        console.error('Authentication error:', error.message);

        return res.status(500).json({
            message: 'Gagal memeriksa autentikasi.'
        });

    } finally {
        if (client) {
            client.release();
        }
    }
};

// ==========================================
// ADMIN AUTHORIZATION
// ==========================================

const requireAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({
            message: 'Akses ditolak. Khusus admin.'
        });
    }

    next();
};

module.exports = {
    authenticateUser,
    requireAdmin
};
