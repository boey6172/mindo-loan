import { MODULE_KEYS } from '../access/modules.js';

export async function up(queryInterface) {
  const { sequelize } = queryInterface;
  await sequelize.query(`
    CREATE TABLE roles (
      id SERIAL PRIMARY KEY,
      name VARCHAR(80) NOT NULL UNIQUE,
      code VARCHAR(40) UNIQUE,
      is_system BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE role_modules (
      role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
      module_key VARCHAR(40) NOT NULL,
      PRIMARY KEY (role_id, module_key)
    );

    ALTER TABLE users ADD COLUMN role_id INTEGER REFERENCES roles(id);
  `);

  const [created] = await sequelize.query(
    `INSERT INTO roles (name, code, is_system) VALUES ('Admin', 'admin', TRUE) RETURNING id`,
  );
  const roleId = created[0].id;
  for (const key of MODULE_KEYS) {
    await sequelize.query(
      'INSERT INTO role_modules (role_id, module_key) VALUES (:roleId, :key)',
      { replacements: { roleId, key } },
    );
  }
  await sequelize.query('UPDATE users SET role_id = :roleId WHERE role_id IS NULL', {
    replacements: { roleId },
  });
  await sequelize.query('ALTER TABLE users ALTER COLUMN role_id SET NOT NULL');
}
