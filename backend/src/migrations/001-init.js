export async function up(queryInterface) {
  const { sequelize } = queryInterface;
  await sequelize.query(`
    CREATE TABLE users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(32) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      theme JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE loan_products (
      id SERIAL PRIMARY KEY,
      code VARCHAR(40) NOT NULL UNIQUE,
      name VARCHAR(80) NOT NULL,
      default_annual_rate NUMERIC(9,4) NOT NULL,
      interest_method VARCHAR(32) NOT NULL,
      penalty_percent NUMERIC(9,4) NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE loans (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      product_id INTEGER NOT NULL REFERENCES loan_products(id),
      name VARCHAR(80) NOT NULL,
      interest_method VARCHAR(32) NOT NULL,
      annual_rate NUMERIC(9,4) NOT NULL,
      principal NUMERIC(18,2) NOT NULL,
      term_count INTEGER NOT NULL,
      frequency VARCHAR(32) NOT NULL,
      start_date DATE NOT NULL,
      contractual_payment NUMERIC(18,2) NOT NULL,
      penalty_percent NUMERIC(9,4) NOT NULL DEFAULT 0,
      status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE',
      closed_on DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX loans_user_id ON loans (user_id);
    CREATE INDEX loans_status ON loans (status);

    CREATE TABLE loan_schedule_versions (
      id SERIAL PRIMARY KEY,
      loan_id INTEGER NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
      version INTEGER NOT NULL,
      reason VARCHAR(40) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (loan_id, version)
    );

    CREATE TABLE loan_installments (
      id SERIAL PRIMARY KEY,
      loan_id INTEGER NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
      version_id INTEGER NOT NULL REFERENCES loan_schedule_versions(id) ON DELETE CASCADE,
      number INTEGER NOT NULL,
      due_date DATE NOT NULL,
      beginning_balance NUMERIC(18,2) NOT NULL,
      interest NUMERIC(18,2) NOT NULL,
      principal NUMERIC(18,2) NOT NULL,
      payment NUMERIC(18,2) NOT NULL,
      ending_balance NUMERIC(18,2) NOT NULL,
      interest_paid NUMERIC(18,2) NOT NULL DEFAULT 0,
      principal_paid NUMERIC(18,2) NOT NULL DEFAULT 0,
      status VARCHAR(16) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX loan_installments_loan_id ON loan_installments (loan_id);
    CREATE INDEX loan_installments_due_date ON loan_installments (due_date);

    CREATE TABLE loan_payments (
      id SERIAL PRIMARY KEY,
      loan_id INTEGER NOT NULL REFERENCES loans(id),
      user_id INTEGER NOT NULL REFERENCES users(id),
      receipt_number VARCHAR(40) NOT NULL UNIQUE,
      amount NUMERIC(18,2) NOT NULL,
      paid_on DATE NOT NULL,
      kind VARCHAR(32) NOT NULL,
      reversal_of INTEGER REFERENCES loan_payments(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX loan_payments_loan_id ON loan_payments (loan_id);

    CREATE TABLE loan_charges (
      id SERIAL PRIMARY KEY,
      loan_id INTEGER NOT NULL REFERENCES loans(id),
      installment_number INTEGER,
      amount NUMERIC(18,2) NOT NULL,
      paid_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
      reason VARCHAR(40) NOT NULL,
      status VARCHAR(16) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE payment_allocations (
      id SERIAL PRIMARY KEY,
      payment_id INTEGER NOT NULL REFERENCES loan_payments(id),
      installment_id INTEGER REFERENCES loan_installments(id) ON DELETE SET NULL,
      charge_id INTEGER REFERENCES loan_charges(id) ON DELETE SET NULL,
      installment_number INTEGER,
      target VARCHAR(32) NOT NULL,
      interest NUMERIC(18,2) NOT NULL DEFAULT 0,
      principal NUMERIC(18,2) NOT NULL DEFAULT 0,
      penalty NUMERIC(18,2) NOT NULL DEFAULT 0
    );

    CREATE TABLE loan_closures (
      id SERIAL PRIMARY KEY,
      loan_id INTEGER NOT NULL UNIQUE REFERENCES loans(id),
      closed_on DATE NOT NULL,
      report JSONB NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE audit_logs (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id),
      action VARCHAR(40) NOT NULL,
      entity VARCHAR(40) NOT NULL,
      entity_id INTEGER,
      detail JSONB,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}
