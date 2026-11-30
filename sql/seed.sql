-- DATA AWAL MENUS
INSERT INTO menus
(id, name, category, badge, portions, portions_label, price, image_url, items)
VALUES

(
    'tumpeng-kuning-mini',
    'Tumpeng Kuning Mini',
    'Tumpeng Kuning Spesial',
    'Favorit',
    10,
    '10 porsi',
    350000,
    'https://placehold.co/600x400?text=Tumpeng+Mini',
    '["Nasi kuning", "Ayam goreng", "Telur balado", "Tempe orek", "Sambal", "Lalapan"]'::jsonb
),

(
    'tumpeng-kuning-15',
    'Tumpeng Kuning Spesial 15 Porsi',
    'Tumpeng Kuning Spesial',
    'Best Seller',
    15,
    '15 porsi',
    550000,
    'https://placehold.co/600x400?text=Tumpeng+15',
    '["Nasi kuning", "Ayam goreng", "Telur", "Perkedel", "Urap", "Tempe orek", "Sambal"]'::jsonb
),

(
    'tumpeng-kuning-25',
    'Tumpeng Kuning Spesial 25 Porsi',
    'Tumpeng Kuning Spesial',
    NULL,
    25,
    '25 porsi',
    850000,
    'https://placehold.co/600x400?text=Tumpeng+25',
    '["Nasi kuning", "Ayam goreng", "Telur", "Perkedel", "Urap", "Tempe orek", "Sambal", "Lalapan"]'::jsonb
),

(
    'nasi-kotak-ayam',
    'Nasi Kotak Ayam',
    'Nasi Kotak Catering',
    'Paket Hemat',
    1,
    'Per kotak',
    25000,
    'https://placehold.co/600x400?text=Nasi+Kotak+Ayam',
    '["Nasi putih", "Ayam goreng", "Mie goreng", "Lalapan", "Sambal", "Air mineral"]'::jsonb
),

(
    'nasi-kotak-komplit',
    'Nasi Kotak Komplit',
    'Nasi Kotak Catering',
    NULL,
    1,
    'Per kotak',
    35000,
    'https://placehold.co/600x400?text=Nasi+Kotak+Komplit',
    '["Nasi putih", "Ayam", "Telur balado", "Perkedel", "Mie goreng", "Lalapan", "Sambal"]'::jsonb
),

(
    'paket-syukuran',
    'Paket Syukuran Keluarga',
    'Paket Syukuran',
    'Paket Keluarga',
    20,
    '20 porsi',
    700000,
    'https://placehold.co/600x400?text=Paket+Syukuran',
    '["Nasi putih", "Ayam opor", "Telur balado", "Urap", "Sambal goreng kentang", "Kerupuk"]'::jsonb
)

ON CONFLICT (id) DO NOTHING;


-- DATA AWAL REVIEWS
INSERT INTO reviews
(id, order_id, customer_name, event_moment, rating, comment)
VALUES

(
    1,
    NULL,
    'Pelanggan A',
    'Acara keluarga',
    5,
    'Tumpengnya enak, tampilannya menarik, dan porsinya sesuai.'
),

(
    2,
    NULL,
    'Pelanggan B',
    'Syukuran',
    5,
    'Makanan datang dengan baik dan rasanya memuaskan.'
)

ON CONFLICT (id) DO NOTHING;


-- Sinkronisasi sequence ID reviews setelah memasukkan ID manual
SELECT setval(
    pg_get_serial_sequence('reviews', 'id'),
    COALESCE((SELECT MAX(id) FROM reviews), 1),
    EXISTS (SELECT 1 FROM reviews)
);