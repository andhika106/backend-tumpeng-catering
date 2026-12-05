
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const apiRoutes = require('./routes/apiRoutes');

const app = express();
const PORT = Number.parseInt(process.env.PORT, 10) || 5000;

// Konfigurasi proxy untuk deployment Vercel.
app.set('trust proxy', 1);

const allowedOrigins = new Set([
    process.env.FRONTEND_URL,
    'http://localhost:5173',
    'https://tumpeng-pasid.vercel.app',
].filter(Boolean));

// CORS
app.use(cors({
    origin(origin, callback) {
        // Izinkan Postman dan request tanpa origin.
        if (!origin || allowedOrigins.has(origin)) {
            return callback(null, true);
        }

        const error = new Error(
            'Origin tidak diizinkan oleh kebijakan CORS.'
        );

        error.status = 403;
        return callback(error);
    },
    credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

app.get('/', (req, res) => {
    res.status(200).json({
        message: 'API Dapur Tumpeng & Catering Ibu Sri Rahayu',
        status: 'running',
    });
});

app.use('/api', apiRoutes);

// Endpoint yang tidak ditemukan.
app.use((req, res) => {
    res.status(404).json({
        message: 'Endpoint tidak ditemukan.'
    });
});

// Error handler terakhir.
app.use((error, req, res, next) => {
    console.error('Server error:', error);

    if (res.headersSent) return next(error);

    const status = error.status || 500;
    let message = 'Terjadi kesalahan pada server.';

    if (status === 400 && error instanceof SyntaxError) {
        message = 'Format JSON pada request tidak valid.';
    } else if (status === 403) {
        message = 'Origin tidak diizinkan oleh kebijakan CORS.';
    } else if (status === 404) {
        message = 'Endpoint tidak ditemukan.';
    } else if (status < 500) {
        message = 'Permintaan tidak dapat diproses.';
    }

    res.status(status).json({ message });
});

const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server berjalan di port ${PORT}`);
});

const shutdown = async (signal) => {
    console.log(`${signal} diterima. Server sedang dihentikan...`);

    server.close(async () => {
        try {
            const pool = require('./config/db');
            await pool.end();
        } catch (error) {
            console.error('Gagal menutup koneksi database:', error);
        }

        process.exit(0);
    });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
