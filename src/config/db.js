const { Pool } = require('pg');

const isCloudDatabase = process.env.DB_SSL === 'true';

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: isCloudDatabase ? { rejectUnauthorized: false } : false,
});

pool.on('connect', () => {
    console.log('PostgreSQL client connected');
});

pool.on('error', (error) => {
    console.error('Unexpected PostgreSQL pool error:', error);
});

module.exports = pool;