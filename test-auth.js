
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

        console.log('Gunakan email BARU yang belum terdaftar di database development.');

        const fullName = (await rl.question('Nama lengkap: ')).trim();
        const email = (await rl.question('Email: ')).trim().toLowerCase();
        const password = await rl.question('Password (8-72 karakter): ');

        if (!fullName || !email || !password) {
            throw new Error('Semua data wajib diisi.');
        }

        // 1. REQUEST OTP
        console.log('\n1. Menguji POST /auth/request-otp');

        const otpRequest = await request('/auth/request-otp', {
            method: 'POST',
            body: JSON.stringify({ email }),
        });

        assert(
            otpRequest.response.status === 200,
            `Request OTP berhasil. HTTP ${otpRequest.response.status}`
        );

        // 2. VALIDASI FORMAT OTP
        console.log('\n2. Menguji validasi format OTP');

        const invalidOtp = await request('/auth/verify-otp', {
            method: 'POST',
            body: JSON.stringify({
                email,
                otp: '123',
            }),
        });

        assert(
            invalidOtp.response.status === 400,
            'OTP dengan format tidak valid berhasil ditolak.'
        );

        // 3. VERIFY OTP
        console.log('\n3. Menguji POST /auth/verify-otp');

        const otp = (await rl.question('Masukkan 6 digit OTP dari email: '))
            .trim();

        const verifyResult = await request('/auth/verify-otp', {
            method: 'POST',
            body: JSON.stringify({ email, otp }),
        });

        if (verifyResult.response.status !== 200) {
    throw new Error(
        `HTTP ${verifyResult.response.status}: ${verifyResult.body.message}`
    );
}

assert(true, 'Verifikasi OTP berhasil.');

        // 4. REGISTER
        console.log('\n4. Menguji POST /auth/register');

        const registerResult = await request('/auth/register', {
            method: 'POST',
            body: JSON.stringify({
                full_name: fullName,
                email,
                password,
            }),
        });

        assert(
            registerResult.response.status === 201,
            `Registrasi berhasil. HTTP ${registerResult.response.status}`
        );

        assert(
            registerResult.body.user?.email === email &&
            registerResult.body.user?.email_verified === true,
            'Data pengguna hasil registrasi sesuai.'
        );

        // 5. LOGIN
        console.log('\n5. Menguji POST /auth/login');

        const loginResult = await request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });

        assert(
            loginResult.response.status === 200,
            `Login berhasil. HTTP ${loginResult.response.status}`
        );

        assert(
            loginResult.body.user?.email === email,
            'Data pengguna login sesuai.'
        );

        const setCookie = loginResult.response.headers.get('set-cookie');

        assert(
            Boolean(setCookie),
            'Cookie session berhasil diterima.'
        );

        const sessionCookie = setCookie.split(';')[0];

        // 6. GET ME
        console.log('\n6. Menguji GET /auth/me');

        const meResult = await request('/auth/me', {
            headers: { Cookie: sessionCookie },
        });

        assert(
            meResult.response.status === 200,
            'Endpoint /auth/me berhasil diakses.'
        );

        assert(
            meResult.body.user?.email === email,
            'Profil pengguna sesuai dengan akun login.'
        );

        // 7. LOGOUT
        console.log('\n7. Menguji POST /auth/logout');

        const logoutResult = await request('/auth/logout', {
            method: 'POST',
            headers: { Cookie: sessionCookie },
        });

        assert(
            logoutResult.response.status === 200,
            'Logout berhasil.'
        );

        // 8. SESSION AFTER LOGOUT
        console.log('\n8. Menguji sesi setelah logout');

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
