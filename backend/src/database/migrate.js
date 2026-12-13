import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const migrationsDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../migrations');

export async function runMigrations(sequelize) {
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS "SequelizeMeta" (
      name VARCHAR(255) PRIMARY KEY
    )
  `);
  const [done] = await sequelize.query('SELECT name FROM "SequelizeMeta"');
  const ran = new Set(done.map((row) => row.name));
  const files = fs.readdirSync(migrationsDir).filter((file) => file.endsWith('.js')).sort();
  for (const file of files) {
    if (ran.has(file)) continue;
    const migration = await import(pathToFileURL(path.join(migrationsDir, file)).href);
    await migration.up(sequelize.getQueryInterface(), sequelize.constructor);
    await sequelize.query('INSERT INTO "SequelizeMeta" (name) VALUES (:name)', {
      replacements: { name: file },
    });
    console.log(`Applied migration ${file}`);
  }
}
