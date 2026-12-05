CREATE TABLE monthly_category_settings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    year INTEGER NOT NULL CHECK (year BETWEEN 1 AND 9999),
    month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
    expense_percentage NUMERIC(5, 2) NOT NULL CHECK (expense_percentage BETWEEN 0 AND 100),
    savings_percentage NUMERIC(5, 2) NOT NULL CHECK (savings_percentage BETWEEN 0 AND 100),
    investment_percentage NUMERIC(5, 2) NOT NULL CHECK (investment_percentage BETWEEN 0 AND 100),
    emergency_percentage NUMERIC(5, 2) NOT NULL CHECK (emergency_percentage BETWEEN 0 AND 100),
    expense_name VARCHAR(40) NOT NULL CHECK (length(trim(expense_name)) > 0),
    savings_name VARCHAR(40) NOT NULL CHECK (length(trim(savings_name)) > 0),
    investment_name VARCHAR(40) NOT NULL CHECK (length(trim(investment_name)) > 0),
    emergency_name VARCHAR(40) NOT NULL CHECK (length(trim(emergency_name)) > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_monthly_category_settings_user_month UNIQUE (user_id, year, month),
    CONSTRAINT ck_monthly_category_settings_percentages_total
        CHECK (expense_percentage + savings_percentage + investment_percentage + emergency_percentage = 100)
);

CREATE INDEX ix_monthly_category_settings_user_id ON monthly_category_settings (user_id);

INSERT INTO monthly_category_settings (
    user_id, year, month,
    expense_percentage, savings_percentage, investment_percentage, emergency_percentage,
    expense_name, savings_name, investment_name, emergency_name
)
SELECT
    user_id,
    EXTRACT(YEAR FROM CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::INTEGER,
    EXTRACT(MONTH FROM CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Kolkata')::INTEGER,
    expense_percentage, savings_percentage, investment_percentage, emergency_percentage,
    expense_name, savings_name, investment_name, emergency_name
FROM user_settings
ON CONFLICT (user_id, year, month) DO NOTHING;
