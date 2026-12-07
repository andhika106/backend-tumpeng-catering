
const BASE_URL = 'http://localhost:5000/api';

async function request(path, method = 'GET', body = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
        },
    };

    if (body !== null) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(`${BASE_URL}${path}`, options);

    let data;

    try {
        data = await response.json();
    } catch {
        data = null;
    }

    return {
        status: response.status,
        ok: response.ok,
        data,
    };
}

function assert(condition, message) {
    if (!condition) {
        throw new Error(message);
    }
}

function success(step, message) {
    console.log(`[PASS] ${step}. ${message}`);
}

function info(message) {
    console.log(`       ${message}`);
}

async function runTests() {
    let passed = 0;

    console.log('\n======================================');
    console.log(' AUTOMATED API TESTING - CATERING');
    console.log('======================================\n');

    try {
        // 1. GET /menus
        console.log('1. Menguji GET /menus');

        const menusResponse = await request('/menus');

        assert(menusResponse.status === 200, 'GET /menus harus menghasilkan status 200.');
        assert(Array.isArray(menusResponse.data), 'Response menu harus berupa array.');
        assert(menusResponse.data.length === 20, 'Jumlah menu harus 20.');

        const firstMenu = menusResponse.data[0];

        assert(
            firstMenu && Object.prototype.hasOwnProperty.call(firstMenu, 'portionsLabel'),
            'Field portionsLabel tidak ditemukan.'
        );

        success(1, 'GET /menus berhasil.');
        info(`Jumlah menu: ${menusResponse.data.length}`);
        info(`Field portionsLabel: ${firstMenu.portionsLabel}`);
        passed++;

        // 2. GET /calendar
        console.log('\n2. Menguji GET /calendar');

        const calendarResponse = await request('/calendar?month=2026-12');

        assert(calendarResponse.status === 200, 'GET /calendar harus menghasilkan status 200.');
        assert(Array.isArray(calendarResponse.data), 'Response kalender harus berupa array.');
        assert(calendarResponse.data.length === 31, 'Kalender Desember 2026 harus berisi 31 hari.');

        success(2, 'GET /calendar berhasil.');
        info(`Jumlah hari: ${calendarResponse.data.length}`);
        passed++;

        // 3. POST /customers/verify dua kali
        console.log('\n3. Menguji POST /customers/verify dua kali');

        const customerPayload = {
            full_name: 'Pelanggan Pengujian API',
            whatsapp: '6281234567890',
            event_moment: 'Acara Pengujian API',
        };

        const customerFirst = await request(
            '/customers/verify',
            'POST',
            customerPayload
        );

        assert(
            customerFirst.status >= 200 && customerFirst.status < 300,
            'Pendaftaran pelanggan pertama gagal.'
        );

        const customerSecond = await request(
            '/customers/verify',
            'POST',
            customerPayload
        );

        assert(
            customerSecond.status >= 200 && customerSecond.status < 300,
            'Pendaftaran pelanggan kedua gagal.'
        );

        assert(
            customerSecond.data &&
            customerSecond.data.whatsapp === customerPayload.whatsapp,
            'Nomor WhatsApp pada response kedua tidak sesuai.'
        );

        success(3, 'Dua request pelanggan berhasil.');
        info('Nomor WhatsApp yang sama berhasil diproses.');
        passed++;

        // 4. POST /orders
        console.log('\n4. Menguji POST /orders');

        const catalogMenu = menusResponse.data[0];
        const catalogPrice = Number(catalogMenu.price);

        assert(Number.isInteger(catalogPrice), 'Harga menu katalog tidak valid.');

        const items = [
            {
                id: catalogMenu.id,
                name: catalogMenu.name,
                price: catalogPrice,
                quantity: 1,
                type: 'catalog',
            },
            {
                id: 'CUSTOM-TEST',
                name: 'Tambahan Lauk Custom',
                price: 25000,
                quantity: 1,
                type: 'custom',
            },
        ];

        const totalPrice = catalogPrice + 25000;

        const orderPayload = {
            customer_name: customerPayload.full_name,
            whatsapp: customerPayload.whatsapp,
            event_date: '2026-12-28',
            delivery_time: '10:00',
            delivery_method: 'Diantar',
            address: 'Alamat pengujian API, Bekasi',
            payment_scheme: 'DP_50',
            items,
            total_price: totalPrice,
            payable_now: Math.round(totalPrice * 0.5),
        };

        const orderResponse = await request(
            '/orders',
            'POST',
            orderPayload
        );

        assert(orderResponse.status === 201, 'POST /orders harus menghasilkan status 201.');

        assert(
            orderResponse.data &&
            typeof orderResponse.data.order_id === 'string',
            'Response tidak memiliki order_id.'
        );

        assert(
            /^TMP-\d{4}$/.test(orderResponse.data.order_id),
            'Format order_id tidak sesuai TMP-XXXX.'
        );

        const orderId = orderResponse.data.order_id;

        success(4, 'Pesanan berhasil dibuat.');
        info(`Order ID: ${orderId}`);
        passed++;

        // 5. POST /orders dengan items kosong
        console.log('\n5. Menguji POST /orders dengan items kosong');

        const invalidOrderPayload = {
            ...orderPayload,
            items: [],
        };

        const invalidOrderResponse = await request(
            '/orders',
            'POST',
            invalidOrderPayload
        );

        assert(
            invalidOrderResponse.status === 400,
            'Pesanan dengan items kosong harus ditolak dengan status 400.'
        );

        assert(
            invalidOrderResponse.data &&
            Object.prototype.hasOwnProperty.call(invalidOrderResponse.data, 'message'),
            'Response error harus memiliki property message.'
        );

        success(5, 'Pesanan dengan items kosong berhasil ditolak.');
        info(`HTTP ${invalidOrderResponse.status}: ${invalidOrderResponse.data.message}`);
        passed++;

        // 6. PATCH /orders/:id/status
        console.log('\n6. Menguji PATCH /orders/:id/status');

        const updateResponse = await request(
            `/orders/${orderId}/status`,
            'PATCH',
            { status: 'Selesai' }
        );

        assert(
            updateResponse.status === 200,
            'Update status pesanan harus menghasilkan status 200.'
        );

        success(6, 'Status pesanan berhasil diubah menjadi Selesai.');
        info(`Order ID: ${orderId}`);

        const fakeOrderResponse = await request(
            '/orders/TMP-0000/status',
            'PATCH',
            { status: 'Selesai' }
        );

        assert(
            fakeOrderResponse.status === 404,
            'ID pesanan palsu harus menghasilkan status 404.'
        );

        info('ID pesanan palsu berhasil ditolak dengan status 404.');
        passed++;

        // 7. POST /reviews dan GET /reviews
        console.log('\n7. Menguji POST /reviews dan GET /reviews');

        const reviewPayload = {
            order_id: orderId,
            customer_name: customerPayload.full_name,
            event_moment: 'Acara Pengujian API',
            rating: 5,
            comment: 'Pengujian otomatis API berhasil.',
        };

        const postReviewResponse = await request(
            '/reviews',
            'POST',
            reviewPayload
        );

        assert(
            postReviewResponse.status === 201,
            'POST /reviews harus menghasilkan status 201.'
        );

        assert(
            postReviewResponse.data &&
            postReviewResponse.data.id !== undefined,
            'Response ulasan tidak memiliki ID.'
        );

        const newReviewId = postReviewResponse.data.id;

        const getReviewsResponse = await request('/reviews');

        assert(
            getReviewsResponse.status === 200,
            'GET /reviews harus menghasilkan status 200.'
        );

        assert(
            Array.isArray(getReviewsResponse.data),
            'Response reviews harus berupa array.'
        );

        assert(
            getReviewsResponse.data.length > 0,
            'Data ulasan masih kosong.'
        );

        assert(
            getReviewsResponse.data.some(
                review => String(review.id) === String(newReviewId)
            ),
            'Ulasan baru tidak ditemukan dalam response GET /reviews.'
        );

        success(7, 'POST /reviews dan GET /reviews berhasil.');
        info(`ID ulasan terbaru: ${newReviewId}`);
        passed++;

        console.log('\n======================================');
        console.log(' ALL API TESTS COMPLETED SUCCESSFULLY');
        console.log(`${passed} dari 7 kelompok pengujian berhasil.`);
        console.log('======================================\n');

    } catch (error) {
        console.error('\n[FAIL] Pengujian berhenti.');
        console.error(error.message);
        console.log(`Kelompok pengujian berhasil: ${passed} dari 7`);
        process.exitCode = 1;
    }
}

runTests();
