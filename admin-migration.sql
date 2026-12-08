
BEGIN;

-- 1. Status pembayaran pesanan
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(30)
NOT NULL DEFAULT 'Belum Bayar';

-- 2. Ketersediaan menu
ALTER TABLE menus
ADD COLUMN IF NOT EXISTS is_available BOOLEAN
NOT NULL DEFAULT TRUE;

-- 3. Visibilitas ulasan
ALTER TABLE reviews
ADD COLUMN IF NOT EXISTS is_visible BOOLEAN
NOT NULL DEFAULT TRUE;

-- 4. Standarisasi status pesanan lama
UPDATE orders
SET status = 'Menunggu Pembayaran'
WHERE status = 'Menunggu Konfirmasi WA';

-- 4b. Default status pesanan baru
ALTER TABLE orders
ALTER COLUMN status
SET DEFAULT 'Menunggu Pembayaran';

-- 5. Tabel pengaturan kalender
CREATE TABLE IF NOT EXISTS calendar_overrides (
    event_date DATE PRIMARY KEY,
    max_quota INTEGER NOT NULL DEFAULT 5
        CHECK (max_quota >= 0),
    is_locked BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;
