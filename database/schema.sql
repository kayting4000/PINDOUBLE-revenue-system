-- ============================================================================
-- PINDOUBLE Revenue System — E-Commerce ERP
-- Star / Snowflake Schema Data Warehouse DDL (SQLite)
-- ============================================================================

-- ------------------------------------------------------------
-- Snowflake Dimension Hierarchy: Dim_Category (parent) -> Dim_Product (child)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Dim_Category (
    category_key   INTEGER PRIMARY KEY AUTOINCREMENT,
    category_name  TEXT NOT NULL,
    department     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Dim_Product (
    product_key   INTEGER PRIMARY KEY AUTOINCREMENT,
    sku           TEXT NOT NULL UNIQUE,
    product_name  TEXT NOT NULL,
    category_key  INTEGER NOT NULL,
    brand         TEXT NOT NULL,
    unit_cost     REAL NOT NULL,
    selling_price REAL NOT NULL,
    FOREIGN KEY (category_key) REFERENCES Dim_Category(category_key)
);

-- ------------------------------------------------------------
-- Star Dimensions
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Dim_Date (
    date_key      INTEGER PRIMARY KEY, -- format YYYYMMDD (e.g. 20261216)
    full_date     TEXT NOT NULL UNIQUE, -- YYYY-MM-DD
    day_of_week   TEXT NOT NULL,
    month         INTEGER NOT NULL,
    month_name    TEXT NOT NULL,
    quarter       TEXT NOT NULL,
    year          INTEGER NOT NULL,
    is_weekend    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS Dim_Customer (
    customer_key  INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_code TEXT NOT NULL UNIQUE,
    full_name     TEXT NOT NULL,
    email         TEXT NOT NULL,
    segment       TEXT NOT NULL CHECK (segment IN ('VIP','Returning','New')),
    city          TEXT NOT NULL,
    region        TEXT NOT NULL,
    country       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS Dim_Channel (
    channel_key   INTEGER PRIMARY KEY AUTOINCREMENT,
    channel_name  TEXT NOT NULL,
    platform      TEXT NOT NULL CHECK (platform IN ('Web Store','Mobile App','Marketplace')),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('Credit Card','E-Wallet','Bank Transfer','COD'))
);

-- ------------------------------------------------------------
-- Fact Table (center of the Star schema)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Fact_Revenue (
    revenue_id     INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id       TEXT NOT NULL,
    date_key       INTEGER NOT NULL,
    customer_key   INTEGER NOT NULL,
    product_key    INTEGER NOT NULL,
    channel_key    INTEGER NOT NULL,
    quantity       INTEGER NOT NULL,
    unit_price     REAL NOT NULL,
    discount_amount REAL DEFAULT 0,
    tax_amount     REAL DEFAULT 0,
    net_revenue    REAL NOT NULL,   -- (quantity * unit_price) - discount_amount
    gross_revenue  REAL NOT NULL,   -- net_revenue + tax_amount
    FOREIGN KEY (date_key)      REFERENCES Dim_Date(date_key),
    FOREIGN KEY (customer_key)  REFERENCES Dim_Customer(customer_key),
    FOREIGN KEY (product_key)   REFERENCES Dim_Product(product_key),
    FOREIGN KEY (channel_key)   REFERENCES Dim_Channel(channel_key)
);

-- ------------------------------------------------------------
-- Indexes for OLAP query performance
-- ------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_fact_date      ON Fact_Revenue(date_key);
CREATE INDEX IF NOT EXISTS idx_fact_customer  ON Fact_Revenue(customer_key);
CREATE INDEX IF NOT EXISTS idx_fact_product   ON Fact_Revenue(product_key);
CREATE INDEX IF NOT EXISTS idx_fact_channel   ON Fact_Revenue(channel_key);
CREATE INDEX IF NOT EXISTS idx_fact_order_id  ON Fact_Revenue(order_id);