import pg from 'pg';
import { Sequelize } from 'sequelize';
import { setSequelize } from './connection.js';
import { runMigrations } from './migrate.js';
import { initModels } from '../models/index.js';
import { seed } from './seed.js';

function databaseName(databaseUrl) {
  const url = new URL(databaseUrl);
  const name = decodeURIComponent(url.pathname.replace(/^\//, ''));
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    throw new Error('Database name in DATABASE_URL must use letters, numbers, and underscores.');
  }
  return name;
}

async function ensureDatabase(databaseUrl) {
  const name = databaseName(databaseUrl);
  const adminUrl = new URL(databaseUrl);
  adminUrl.pathname = '/postgres';
  const client = new pg.Client({ connectionString: adminUrl.toString() });
  try {
    await client.connect();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`PostgreSQL is not running or rejected the connection. ${message}`);
  }
  try {
    const existing = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (existing.rowCount === 0) {
      await client.query(`CREATE DATABASE "${name}"`);
      console.log(`Created database ${name}`);
    } else {
      console.log(`Database ${name} already exists`);
    }
  } finally {
    await client.end();
  }
}

export async function bootstrap() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is required.');
  if (!process.env.SESSION_SECRET) throw new Error('SESSION_SECRET is required.');
  await ensureDatabase(databaseUrl);
  const sequelize = new Sequelize(databaseUrl, {
    dialect: 'postgres',
    logging: false,
  });
  await sequelize.authenticate();
  await runMigrations(sequelize);
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS "session" (
      sid varchar NOT NULL PRIMARY KEY,
      sess json NOT NULL,
      expire timestamp(6) NOT NULL
    )
  `);
  await sequelize.query('CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" (expire)');
  setSequelize(sequelize);
  initModels(sequelize);
  await seed();
  return sequelize;
}
