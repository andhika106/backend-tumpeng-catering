-- TABEL MENUS
CREATE TABLE IF NOT EXISTS menus (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category VARCHAR(100) NOT NULL,
    badge VARCHAR(50),
    portions INT NOT NULL,
    portions_label VARCHAR(100) NOT NULL,
    price INT NOT NULL,
    image_url TEXT NOT NULL,
    items JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- TABEL CUSTOMERS
CREATE TABLE IF NOT EXISTS customers (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    whatsapp VARCHAR(30) UNIQUE NOT NULL,
    event_moment VARCHAR(150),
    verify_code VARCHAR(30),
    verified BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- TABEL ORDERS
CREATE TABLE IF NOT EXISTS orders (
    order_id VARCHAR(20) PRIMARY KEY,
    customer_name VARCHAR(150) NOT NULL,
    whatsapp VARCHAR(30) NOT NULL,
    event_date DATE NOT NULL,
    delivery_time VARCHAR(10) NOT NULL,
    delivery_method VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    payment_scheme VARCHAR(20) NOT NULL
        CHECK (payment_scheme IN ('DP_50', 'FULL_100')),
    items JSONB NOT NULL,
    total_price INT NOT NULL,
    payable_now INT NOT NULL,
    status VARCHAR(50) NOT NULL
        DEFAULT 'Menunggu Konfirmasi WA',
    created_at TIMESTAMP DEFAULT NOW()
);

-- INDEX EVENT DATE
CREATE INDEX IF NOT EXISTS idx_orders_event_date
ON orders(event_date);

-- TABEL REVIEWS
CREATE TABLE IF NOT EXISTS reviews (
    id SERIAL PRIMARY KEY,
    order_id VARCHAR(20)
        REFERENCES orders(order_id) ON DELETE SET NULL,
    customer_name VARCHAR(150) NOT NULL,
    event_moment VARCHAR(150),
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);