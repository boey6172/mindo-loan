export async function up(queryInterface) {
  const { sequelize } = queryInterface;
  await sequelize.query(`
    ALTER TABLE users ADD COLUMN full_name VARCHAR(120);
    ALTER TABLE users ADD COLUMN phone VARCHAR(40);
    UPDATE users SET full_name = username WHERE full_name IS NULL OR full_name = '';
    ALTER TABLE users ALTER COLUMN full_name SET NOT NULL;
  `);
}
