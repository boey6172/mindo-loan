export async function up(queryInterface) {
  const { sequelize } = queryInterface;
  await sequelize.query(`
    CREATE TABLE borrowers (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      full_name VARCHAR(120) NOT NULL,
      phone VARCHAR(40),
      email VARCHAR(120),
      address TEXT,
      birth_date DATE,
      occupation VARCHAR(80),
      notes TEXT,
      monthly_income NUMERIC(18,2) NOT NULL DEFAULT 0,
      monthly_expenses NUMERIC(18,2) NOT NULL DEFAULT 0,
      other_debt_payments NUMERIC(18,2) NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX borrowers_user_id ON borrowers (user_id);

    ALTER TABLE loans ADD COLUMN borrower_id INTEGER;
    ALTER TABLE loans ADD COLUMN collateral_description TEXT;
    ALTER TABLE loans ADD COLUMN collateral_value NUMERIC(18,2);
  `);

  const [loans] = await sequelize.query('SELECT id, user_id, name FROM loans WHERE borrower_id IS NULL');
  for (const loan of loans) {
    const [created] = await sequelize.query(
      `INSERT INTO borrowers (user_id, full_name, monthly_income, monthly_expenses, other_debt_payments)
       VALUES (:userId, :name, 0, 0, 0)
       RETURNING id`,
      { replacements: { userId: loan.user_id, name: String(loan.name).slice(0, 120) } },
    );
    await sequelize.query('UPDATE loans SET borrower_id = :borrowerId WHERE id = :id', {
      replacements: { borrowerId: created[0].id, id: loan.id },
    });
  }

  await sequelize.query(`
    ALTER TABLE loans ALTER COLUMN borrower_id SET NOT NULL;
    ALTER TABLE loans
      ADD CONSTRAINT loans_borrower_id_fkey
      FOREIGN KEY (borrower_id) REFERENCES borrowers(id);
    CREATE INDEX loans_borrower_id ON loans (borrower_id);
  `);
}
