# API Documentation — Admin
## Dapur Tumpeng & Catering Ibu Sri Rahayu

Base URL:

```text
https://backend-tumpeng-catering.vercel.app/api
```

## 1. Authentication

Sistem autentikasi menggunakan session cookie `session_token` dengan konfigurasi HttpOnly.

Frontend wajib mengirimkan credentials agar cookie dapat digunakan.

Contoh Axios:

```javascript
const api = axios.create({
    baseURL: 'https://backend-tumpeng-catering.vercel.app/api',
    withCredentials: true
});
```

### Endpoint Auth

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/auth/request-otp` | Meminta kode OTP |
| POST | `/auth/verify-otp` | Memverifikasi OTP |
| POST | `/auth/register` | Registrasi pengguna |
| POST | `/auth/login` | Login |
| GET | `/auth/me` | Mengecek sesi pengguna |
| POST | `/auth/logout` | Logout |

### Cek sesi pengguna

`GET /auth/me`

Contoh response:

```json
{
  "message": "Pengguna berhasil ditemukan.",
  "user": {
    "id": "6",
    "full_name": "admin",
    "email": "admin1239876@gmail.com",
    "email_verified": true,
    "role": "admin"
  }
}
```

Frontend dapat menggunakan `user.role` untuk menentukan akses halaman Admin.

---

## 2. Dashboard Statistics

`GET /admin/stats`

Mengambil statistik dashboard Admin.

Contoh response:

```json
{
  "total_orders": 9,
  "today_process_orders": 0,
  "total_dp_received": "0",
  "total_revenue": "0"
}
```

Keterangan:

| Field | Keterangan |
|---|---|
| total_orders | Total pesanan tidak dibatalkan |
| today_process_orders | Pesanan berstatus Diproses untuk hari ini |
| total_dp_received | Total pembayaran DP yang diterima |
| total_revenue | Total pendapatan berdasarkan pembayaran |

---

## 3. Manajemen Pesanan

### Mendapatkan semua pesanan

`GET /admin/orders`

### Filter berdasarkan tanggal

`GET /admin/orders?event_date=2026-12-09`

### Sorting berdasarkan waktu pengiriman

`GET /admin/orders?sort=delivery_time_asc`

### Filter dan sorting bersamaan

`GET /admin/orders?event_date=2026-12-09&sort=delivery_time_asc`

Field response:

| Field | Keterangan |
|---|---|
| order_id | ID pesanan |
| customer_name | Nama pelanggan |
| whatsapp | Nomor WhatsApp |
| event_date | Tanggal acara |
| delivery_time | Waktu pengiriman |
| delivery_method | Metode pengiriman |
| address | Alamat |
| payment_scheme | Skema pembayaran |
| payment_status | Status pembayaran |
| status | Status pesanan |
| total_price | Total harga |
| payable_now | Nominal yang harus dibayar sekarang |
| items | Detail item pesanan |
| created_at | Waktu pesanan dibuat |

### Mengubah status pesanan

`PATCH /admin/orders/:id`

Contoh request body:

```json
{
  "status": "Diproses",
  "payment_status": "DP 50% Diterima"
}
```

Field dapat dikirim secara parsial sesuai kebutuhan perubahan.

---

## 4. Manajemen Menu

### Mendapatkan daftar menu

`GET /menus`

Endpoint ini merupakan endpoint publik.

Field menu:

- id
- name
- category
- badge
- portions
- portionsLabel
- price
- image_url
- items
- is_available

### Menambahkan menu

`POST /admin/menus`

### Mengubah menu

`PATCH /admin/menus/:id`

### Menghapus menu

`DELETE /admin/menus/:id`

Contoh data menu:

```json
{
  "id": "menu-baru",
  "name": "Tumpeng Mini",
  "category": "Tumpeng",
  "badge": "Best Seller",
  "portions": 10,
  "price": 250000,
  "image_url": "https://example.com/menu.jpg",
  "items": [],
  "is_available": true
}
```

Catatan: Sesuaikan field request dengan validasi pada controller menu sebelum implementasi form Frontend.

---

## 5. Manajemen Kalender

### Mendapatkan kalender

`GET /calendar?month=2026-12`

Endpoint publik.

Field response per tanggal:

| Field | Keterangan |
|---|---|
| date | Tanggal |
| day | Nomor hari |
| status | Status ketersediaan |
| remaining_slots | Sisa kuota |
| max_quota | Kuota maksimal |
| is_locked | Status penutupan tanggal |

### Mengubah pengaturan kalender

`PUT /admin/calendar/:date`

Contoh:

`PUT /admin/calendar/2026-12-20`

Request body:

```json
{
  "max_quota": 10,
  "is_locked": false
}
```

Keterangan:
- `max_quota`: jumlah maksimal pesanan pada tanggal tersebut.
- `is_locked`: `true` untuk menutup tanggal, `false` untuk membuka tanggal.

---

## 6. Manajemen Ulasan

### Mendapatkan semua ulasan untuk Admin

`GET /admin/reviews`

Menampilkan seluruh ulasan termasuk yang disembunyikan.

Field response:

- id
- order_id
- customer_name
- event_moment
- rating
- comment
- is_visible
- created_at

### Mengubah visibilitas ulasan

`PATCH /admin/reviews/:id/visibility`

Contoh request body:

```json
{
  "is_visible": false
}
```

Keterangan:
- `true`: ulasan ditampilkan.
- `false`: ulasan disembunyikan.

### Ulasan publik

`GET /reviews`

Hanya menampilkan ulasan dengan `is_visible = true`.

---

## 7. Manajemen Pelanggan

`GET /admin/customers`

Mengambil daftar pelanggan berdasarkan data pesanan.

Contoh response:

```json
[
  {
    "id": 1,
    "full_name": "Arya Fahrezi",
    "email": null,
    "whatsapp": "085715832137",
    "total_orders": 1,
    "created_at": "2026-12-07T16:39:41.153Z"
  }
]
```

Field:

| Field | Keterangan |
|---|---|
| id | ID hasil pengelompokan pelanggan |
| full_name | Nama pelanggan |
| email | Email jika ditemukan |
| whatsapp | Nomor WhatsApp |
| total_orders | Jumlah pesanan tidak dibatalkan |
| created_at | Waktu pesanan terbaru |

---

## 8. Authentication & Authorization

Semua endpoint dengan prefix `/admin` wajib menggunakan autentikasi dan otorisasi Admin.

Middleware:
- `authenticateUser`: memeriksa session pengguna.
- `requireAdmin`: memastikan role pengguna adalah `admin`.

Contoh kondisi:

| Kondisi | HTTP Status |
|---|---|
| Belum login | 401 Unauthorized |
| Sudah login tetapi bukan Admin | 403 Forbidden |
| Admin terautentikasi | Request diproses |

Contoh response ketika belum login:

```json
{
  "message": "Silakan login terlebih dahulu."
}
```

---

## 9. Catatan Integrasi Frontend

1. Gunakan `withCredentials: true` pada Axios.
2. Jangan menyimpan atau membaca `session_token` dari JavaScript. Cookie dikelola browser karena HttpOnly.
3. Setelah login, panggil `/auth/me` untuk mengetahui role pengguna.
4. Batasi halaman Admin untuk pengguna dengan role `admin`.
5. Jika mendapat HTTP 401, arahkan pengguna ke halaman login.
6. Jika mendapat HTTP 403, tampilkan pesan akses ditolak.
7. Gunakan endpoint publik untuk halaman pelanggan dan endpoint `/admin` untuk dashboard Admin.
8. Pastikan konfigurasi CORS dan `FRONTEND_URL` sesuai domain Frontend production.

Dokumentasi ini menjelaskan kontrak API yang tersedia. Untuk field request yang belum dirinci, periksa validasi controller sebelum membuat form Frontend.
