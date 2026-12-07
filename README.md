
# Dapur Tumpeng & Catering Ibu Sri Rahayu - Backend

RESTful API backend untuk website Dapur Tumpeng & Catering Ibu Sri Rahayu.

Backend dibangun menggunakan Node.js, Express.js, dan PostgreSQL. API menyediakan fitur katalog menu, kalender ketersediaan pesanan, pengelolaan pelanggan, pemesanan, ulasan, serta autentikasi pengguna menggunakan Email OTP.

## Teknologi

- Node.js
- Express.js
- PostgreSQL
- Neon Database
- node-postgres (pg)
- Nodemailer
- Brevo SMTP
- bcryptjs
- Git & GitHub
- Vercel

## Fitur

- Menampilkan katalog 20 menu.
- Menampilkan kalender ketersediaan pesanan.
- Verifikasi dan penyimpanan data pelanggan.
- Membuat pesanan dan mengelola status pesanan.
- Menampilkan dan menambahkan ulasan.
- Registrasi menggunakan verifikasi Email OTP.
- Login dan logout menggunakan session cookie.
- Pengecekan status autentikasi pengguna.
- Penyimpanan password menggunakan bcrypt.
- Pengiriman OTP melalui Brevo SMTP.

backend-tumpeng-catering/
|-- src/
|   |-- config/
|   |   |-- db.js
|   |-- controllers/
|   |   |-- authController.js
|   |   |-- calendarController.js
|   |   |-- customerController.js
|   |   |-- menuController.js
|   |   |-- orderController.js
|   |   |-- reviewController.js
|   |-- middleware/
|   |   |-- authMiddleware.js
|   |-- routes/
|   |   |-- apiRoutes.js
|   |-- services/
|   |   |-- emailService.js
|   |-- utils/
|   |   |-- otp.js
|   |-- server.js
|-- sql/
|   |-- schema.sql
|   |-- seed.sql
|-- test-api.js
|-- test-auth.js
|-- .env.example
|-- .gitignore
|-- package.json
|-- README.md
```

## Instalasi

Pastikan Node.js dan database PostgreSQL sudah tersedia.

Clone repository:

```bash
git clone https://github.com/andhika106/backend-tumpeng-catering.git
```

Masuk ke folder project:

```bash
cd backend-tumpeng-catering
```

Install dependencies:

```bash
npm install
```

Buat file `.env` berdasarkan `.env.example`, kemudian sesuaikan konfigurasi database dan SMTP.

Jalankan server development:

```bash
npm run dev
```

Server berjalan secara default pada:

```text
http://localhost:5000
```

## Environment Variables

| Variable | Keterangan |
|---|---|
| PORT | Port backend |
| DATABASE_URL | PostgreSQL connection string |
| DB_SSL | Pengaturan SSL database |
| DAILY_QUOTA | Batas pesanan harian |
| FRONTEND_URL | URL frontend |
| SMTP_HOST | SMTP host |
| SMTP_PORT | SMTP port |
| SMTP_USER | SMTP username |
| SMTP_PASS | SMTP key |
| SMTP_FROM | Email pengirim terverifikasi |
| SMTP_FROM_NAME | Nama pengirim email |

Jangan mengunggah file `.env` ke GitHub.

## API Endpoints

Base URL lokal:

```text
http://localhost:5000/api
```

### Menu

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | /menus | Mendapatkan seluruh menu |

### Calendar

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | /calendar?month=YYYY-MM | Mendapatkan kalender ketersediaan pesanan |

### Customers

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | /customers/verify | Verifikasi dan penyimpanan pelanggan |

### Orders

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | /orders | Membuat pesanan |
| PATCH | /orders/:id/status | Memperbarui status pesanan |

### Reviews

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | /reviews | Mendapatkan ulasan |
| POST | /reviews | Menambahkan ulasan |

### Authentication

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | /auth/request-otp | Mengirim OTP ke email |
| POST | /auth/verify-otp | Memverifikasi OTP |
| POST | /auth/register | Mendaftarkan pengguna |
| POST | /auth/login | Login pengguna |
| GET | /auth/me | Mendapatkan profil pengguna |
| POST | /auth/logout | Logout pengguna |

## Automated Testing

Backend menyediakan dua script pengujian otomatis.

### API Testing

```bash
node test-api.js
```

Menguji menu, kalender, pelanggan, pesanan, validasi pesanan, update status, dan review.

### Authentication Testing

```bash
node test-auth.js
```

Menguji request OTP, validasi OTP, verifikasi OTP, registrasi, login, session cookie, profil pengguna, logout, dan validasi session setelah logout.

Pengujian authentication membutuhkan email baru yang belum terdaftar dan akses ke email untuk menerima OTP.

**Catatan:** Jalankan pengujian pada database development, bukan production. Script pengujian membuat data baru di database.

## Deployment

Backend production:

https://backend-tumpeng-catering.vercel.app

Frontend:

https://tumpeng-pasid.vercel.app/

## Developer

Backend Development - Dapur Tumpeng & Catering Ibu Sri Rahayu
