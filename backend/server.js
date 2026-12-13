import 'dotenv/config';
import { createApp } from './src/app.js';
import { bootstrap } from './src/database/bootstrap.js';
import { ensureLocalPostgres } from './src/database/localPostgres.js';

const port = Number(process.env.PORT || 3001);

try {
  await ensureLocalPostgres();
  await bootstrap();
  const app = createApp();
  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
