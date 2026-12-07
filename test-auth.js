
const readline = require('readline/promises');
const { stdin: input, stdout: output } = require('process');

const BASE_URL = 'http://localhost:5000/api';

const rl = readline.createInterface({ input, output });

let passed = 0;

const assert = (condition, message) => {
    if (!condition) throw new Error(message);
    passed++;
    console.log(`[PASS] ${message}`);
};

const request = async (endpoint, options = {}) => {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {}),
        },
    });

    const body = await response.json();

    return { response, body };
};

async function main() {
    try {
        console.log('\n================================');
        console.log(' AUTOMATED AUTH API TESTING');
        console.log('================================\n');

        const email = (await rl.question('Masukkan email akun development: '))
            .trim();

        const password = await rl.question('Masukkan password akun: ');

        if (!email || !password) {
            throw new Error('Email dan password wajib diisi.');
        }

        // 1. LOGIN
        console.log('\n1. Menguji POST /auth/login');

        const loginResult = await request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });

        assert(
            loginResult.response.status === 200,
            `Login berhasil. HTTP ${loginResult.response.status}`
        );

        assert(
            loginResult.body.user?.email === email.toLowerCase(),
            'Data pengguna login sesuai.'
        );

        const setCookie = loginResult.response.headers.get('set-cookie');

        assert(
            Boolean(setCookie),
            'Cookie session berhasil diterima.'
        );

        const sessionCookie = setCookie.split(';')[0];

        // 2. GET ME
        console.log('\n2. Menguji GET /auth/me');

        const meResult = await request('/auth/me', {
            headers: { Cookie: sessionCookie },
        });

        assert(
            meResult.response.status === 200,
            'Endpoint /auth/me berhasil diakses.'
        );

        assert(
            meResult.body.user?.email === email.toLowerCase(),
            'Profil pengguna sesuai dengan akun login.'
        );

        // 3. LOGOUT
        console.log('\n3. Menguji POST /auth/logout');

        const logoutResult = await request('/auth/logout', {
            method: 'POST',
            headers: { Cookie: sessionCookie },
        });

        assert(
            logoutResult.response.status === 200,
            'Logout berhasil.'
        );

        // 4. SESSION AFTER LOGOUT
        console.log('\n4. Menguji sesi setelah logout');

        const afterLogout = await request('/auth/me', {
            headers: { Cookie: sessionCookie },
        });

        assert(
            afterLogout.response.status === 401,
            'Sesi ditolak setelah logout. HTTP 401'
        );

        console.log('\n================================');
        console.log(' AUTH TESTS COMPLETED SUCCESSFULLY');
        console.log(`${passed} pengujian berhasil.`);
        console.log('================================');

    } catch (error) {
        console.error('\n[FAIL]', error.message);
        process.exitCode = 1;
    } finally {
        rl.close();
    }
}

main();
