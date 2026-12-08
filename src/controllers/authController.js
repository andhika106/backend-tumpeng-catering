
const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { generateOtp, hashOtp } = require('../utils/otp');
const { sendOtpEmail } = require('../services/emailService');

// ==========================================
// 1. REQUEST OTP
// ==========================================

const requestOtp = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        client = await pool.connect();

        const { email } = req.body;

        if (!email || typeof email !== 'string') {
            return res.status(400).json({
                message: 'Email wajib diisi.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message: 'Format email tidak valid.'
            });
        }

        const existingUser = await client.query(
            `SELECT id FROM auth_users WHERE LOWER(email) = $1`,
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                message: 'Email sudah terdaftar.'
            });
        }

        const recentOtp = await client.query(
            `SELECT id FROM email_otps
             WHERE LOWER(email) = $1
             AND purpose = 'register'
             AND created_at > NOW() - INTERVAL '60 seconds'
             ORDER BY created_at DESC
             LIMIT 1`,
            [normalizedEmail]
        );

        if (recentOtp.rows.length > 0) {
            return res.status(429).json({
                message: 'Tunggu 60 detik sebelum meminta OTP baru.'
            });
        }

        const otp = generateOtp();
        const otpHash = hashOtp(otp);

        await client.query('BEGIN');
        transactionStarted = true;

        await client.query(
            `UPDATE email_otps
             SET used_at = NOW()
             WHERE LOWER(email) = $1
             AND purpose = 'register'
             AND used_at IS NULL`,
            [normalizedEmail]
        );

        await client.query(
            `INSERT INTO email_otps
             (email, otp_hash, purpose, expires_at)
             VALUES ($1, $2, 'register', NOW() + INTERVAL '5 minutes')`,
            [normalizedEmail, otpHash]
        );

        await client.query('COMMIT');
        transactionStarted = false;

        try {
            await sendOtpEmail(normalizedEmail, otp);
        } catch (emailError) {
            await client.query(
                `UPDATE email_otps
                 SET used_at = NOW()
                 WHERE LOWER(email) = $1
                 AND otp_hash = $2
                 AND used_at IS NULL`,
                [normalizedEmail, otpHash]
            );

            throw emailError;
        }

        return res.status(200).json({
            message: 'Kode OTP berhasil dikirim ke email.'
        });

    } catch (error) {
        if (client && transactionStarted) {
            await client.query('ROLLBACK').catch(() => {});
        }

        console.error('Request OTP error:', error.message);

        return res.status(500).json({
            message: 'Gagal mengirim kode OTP.'
        });

    } finally {
        if (client) client.release();
    }
};


// ==========================================
// 2. VERIFY OTP
// ==========================================

const verifyOtp = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { email, otp } = req.body;

        if (
            !email ||
            typeof email !== 'string' ||
            !otp ||
            typeof otp !== 'string'
        ) {
            return res.status(400).json({
                message: 'Email dan kode OTP wajib diisi.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        if (!/^\d{6}$/.test(otp)) {
            return res.status(400).json({
                message: 'Kode OTP harus terdiri dari 6 digit.'
            });
        }

        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        const result = await client.query(
            `SELECT id, otp_hash, attempts
             FROM email_otps
             WHERE LOWER(email) = $1
             AND purpose = 'register'
             AND used_at IS NULL
             AND expires_at > NOW()
             ORDER BY created_at DESC, id DESC
             LIMIT 1
             FOR UPDATE`,
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(400).json({
                message: 'OTP tidak ditemukan atau sudah kedaluwarsa.'
            });
        }

        const savedOtp = result.rows[0];

        if (savedOtp.attempts >= 5) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(429).json({
                message: 'Batas percobaan OTP telah tercapai.'
            });
        }

        const submittedOtpHash = hashOtp(otp);

        if (submittedOtpHash !== savedOtp.otp_hash) {
            await client.query(
                `UPDATE email_otps
                 SET attempts = attempts + 1
                 WHERE id = $1`,
                [savedOtp.id]
            );

            await client.query('COMMIT');
            transactionStarted = false;

            return res.status(400).json({
                message: 'Kode OTP salah.'
            });
        }

        await client.query(
            `UPDATE email_otps
             SET used_at = NOW(),
                 verified_at = NOW()
             WHERE id = $1
             AND used_at IS NULL`,
            [savedOtp.id]
        );

        await client.query('COMMIT');
        transactionStarted = false;

        return res.status(200).json({
            message: 'Email berhasil diverifikasi.'
        });

    } catch (error) {
        if (client && transactionStarted) {
            await client.query('ROLLBACK').catch(() => {});
        }

        console.error('Verify OTP error:', error.message);

        return res.status(500).json({
            message: 'Gagal memverifikasi OTP.'
        });

    } finally {
        if (client) client.release();
    }
};


// ==========================================
// 3. REGISTER
// ==========================================

const register = async (req, res) => {
    let client;
    let transactionStarted = false;

    try {
        const { full_name, email, password } = req.body;

        if (
            !full_name ||
            typeof full_name !== 'string' ||
            !email ||
            typeof email !== 'string' ||
            !password ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                message: 'Nama lengkap, email, dan password wajib diisi.'
            });
        }

        const normalizedName = full_name.trim();
        const normalizedEmail = email.trim().toLowerCase();

        if (normalizedName.length < 2 || normalizedName.length > 150) {
            return res.status(400).json({
                message: 'Nama lengkap harus terdiri dari 2-150 karakter.'
            });
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(normalizedEmail)) {
            return res.status(400).json({
                message: 'Format email tidak valid.'
            });
        }

        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                message: 'Password harus terdiri dari 8-72 karakter.'
            });
        }

        client = await pool.connect();

        await client.query('BEGIN');
        transactionStarted = true;

        const verification = await client.query(
            `SELECT
                id,
                verified_at,
                consumed_at,
                (
                    verified_at IS NOT NULL
                    AND verified_at >= NOW() - INTERVAL '10 minutes'
                ) AS verification_valid
             FROM email_otps
             WHERE LOWER(email) = $1
             AND purpose = 'register'
             ORDER BY created_at DESC, id DESC
             LIMIT 1
             FOR UPDATE`,
            [normalizedEmail]
        );

        if (verification.rows.length === 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(403).json({
                message: 'Email belum diverifikasi. Silakan verifikasi OTP terlebih dahulu.'
            });
        }

        const otpRecord = verification.rows[0];

        if (
            !otpRecord.verification_valid ||
            otpRecord.consumed_at !== null
        ) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(403).json({
                message: 'OTP belum diverifikasi, sudah digunakan, atau masa verifikasinya berakhir. Silakan minta OTP baru.'
            });
        }

        const existingUser = await client.query(
            `SELECT id
             FROM auth_users
             WHERE LOWER(email) = $1`,
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            await client.query('ROLLBACK');
            transactionStarted = false;

            return res.status(409).json({
                message: 'Email sudah terdaftar.'
            });
        }

        const passwordHash = await bcrypt.hash(password, 12);

        const result = await client.query(
            `INSERT INTO auth_users
             (full_name, email, password_hash, email_verified)
             VALUES ($1, $2, $3, TRUE)
             RETURNING id, full_name, email, email_verified, created_at`,
            [normalizedName, normalizedEmail, passwordHash]
        );

        await client.query(
            `UPDATE email_otps
             SET consumed_at = NOW()
             WHERE id = $1
             AND consumed_at IS NULL`,
            [otpRecord.id]
        );

        await client.query('COMMIT');
        transactionStarted = false;

        return res.status(201).json({
            message: 'Registrasi berhasil.',
            user: result.rows[0]
        });

    } catch (error) {
        if (client && transactionStarted) {
            await client.query('ROLLBACK').catch(() => {});
        }

        console.error('Register error:', error.message);

        if (error.code === '23505') {
            return res.status(409).json({
                message: 'Email sudah terdaftar.'
            });
        }

        return res.status(500).json({
            message: 'Registrasi gagal.'
        });

    } finally {
        if (client) client.release();
    }
};


// ==========================================
// 4. LOGIN
// ==========================================

const login = async (req, res) => {
    let client;

    try {
        const { email, password } = req.body;

        if (
            !email ||
            typeof email !== 'string' ||
            !password ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                message: 'Email dan password wajib diisi.'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        client = await pool.connect();

        const result = await client.query(
            `SELECT id, full_name, email, password_hash, email_verified, role
             FROM auth_users
             WHERE LOWER(email) = $1
             LIMIT 1`,
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: 'Email atau password salah.'
            });
        }

        const user = result.rows[0];

        if (!user.email_verified) {
            return res.status(403).json({
                message: 'Email belum diverifikasi.'
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: 'Email atau password salah.'
            });
        }

        const sessionToken = crypto.randomBytes(32).toString('hex');

        const tokenHash = crypto
            .createHash('sha256')
            .update(sessionToken)
            .digest('hex');

        await client.query(
            `INSERT INTO auth_sessions
             (user_id, token_hash, expires_at)
             VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
            [user.id, tokenHash]
        );

        const isProduction = process.env.NODE_ENV === 'production';

        res.cookie('session_token', sessionToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? 'none' : 'lax',
            maxAge: 7 * 24 * 60 * 60 * 1000,
            path: '/',
        });

        return res.status(200).json({
            message: 'Login berhasil.',
            user: {
                id: user.id,
                full_name: user.full_name,
                email: user.email,
                email_verified: user.email_verified,
                role: user.role,
            }
        });

    } catch (error) {
        console.error('Login error:', error.message);

        return res.status(500).json({
            message: 'Login gagal.'
        });

    } finally {
        if (client) client.release();
    }
};


// ==========================================
// 5. CHECK LOGIN STATUS
// ==========================================


const getMe = async (req, res) => {
    return res.status(200).json({
        message: 'Pengguna berhasil ditemukan.',
        user: {
            id: req.user.id,
            full_name: req.user.full_name,
            email: req.user.email,
            email_verified: req.user.email_verified,
            role: req.user.role
        }
    });
};



// ==========================================
// 6. LOGOUT
// ==========================================

const logout = async (req, res) => {
    let client;

    try {
        const sessionToken = req.cookies.session_token;

        if (sessionToken) {
            const tokenHash = crypto
                .createHash('sha256')
                .update(sessionToken)
                .digest('hex');

            client = await pool.connect();

            await client.query(
                `UPDATE auth_sessions
                 SET revoked_at = NOW()
                 WHERE token_hash = $1
                 AND revoked_at IS NULL`,
                [tokenHash]
            );
        }

        const isProduction = process.env.NODE_ENV === 'production';

        res.clearCookie('session_token', {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? 'none' : 'lax',
            path: '/',
        });

        return res.status(200).json({
            message: 'Logout berhasil.'
        });

    } catch (error) {
        console.error('Logout error:', error.message);

        return res.status(500).json({
            message: 'Logout gagal.'
        });

    } finally {
        if (client) client.release();
    }
};


// ==========================================
// EXPORT CONTROLLER
// ==========================================

module.exports = {
    requestOtp,
    verifyOtp,
    register,
    login,
    getMe,
    logout
};
