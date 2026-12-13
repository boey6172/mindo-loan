import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const binDir = process.env.POSTGRES_BIN || 'C:\\Program Files\\PostgreSQL\\16\\bin';
const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.pgdata');

function run(command, args, ignoreOutput = false) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      stdio: ignoreOutput ? 'ignore' : ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let output = '';
    if (!ignoreOutput) {
      child.stdout.on('data', (chunk) => { output += chunk; });
      child.stderr.on('data', (chunk) => { output += chunk; });
    }
    child.on('error', reject);
    child.on('close', (code) => resolve({ code: code ?? 1, output }));
  });
}

export async function ensureLocalPostgres() {
  if (process.env.USE_LOCAL_POSTGRES !== 'true') return;
  const databaseUrl = new URL(process.env.DATABASE_URL);
  const port = databaseUrl.port || '5432';
  const password = decodeURIComponent(databaseUrl.password);
  const initdb = path.join(binDir, 'initdb.exe');
  const pgCtl = path.join(binDir, 'pg_ctl.exe');
  if (!fs.existsSync(initdb)) {
    throw new Error(`PostgreSQL binaries were not found in ${binDir}. Set POSTGRES_BIN.`);
  }

  if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) {
    fs.rmSync(dataDir, { recursive: true, force: true });
    const passwordFile = path.join(os.tmpdir(), `mindo-loan-pw-${process.pid}.txt`);
    fs.writeFileSync(passwordFile, password, { encoding: 'utf8' });
    const created = await run(initdb, [
      '-D', dataDir,
      '-U', 'postgres',
      '--pwfile', passwordFile,
      '-A', 'scram-sha-256',
      '-E', 'UTF8',
      '--locale', 'C',
    ]);
    fs.rmSync(passwordFile, { force: true });
    if (created.code !== 0) throw new Error(created.output || 'Could not initialize the local database.');
    fs.appendFileSync(
      path.join(dataDir, 'postgresql.conf'),
      `\nport = ${port}\nlisten_addresses = 'localhost'\n`,
    );
    console.log(`Initialized a local PostgreSQL cluster on port ${port}`);
  }

  const status = await run(pgCtl, ['-D', dataDir, 'status']);
  if (status.code !== 0) {
    const started = await run(pgCtl, ['-D', dataDir, '-l', path.join(dataDir, 'server.log'), 'start'], true);
    if (started.code !== 0) throw new Error(started.output || 'Could not start the local database.');
    await waitForPort(port);
    console.log(`Started local PostgreSQL on port ${port}`);
  }
}

function waitForPort(port) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const socket = net.connect({ host: '127.0.0.1', port: Number(port) }, () => {
        socket.end();
        resolve();
      });
      socket.on('error', () => {
        socket.destroy();
        if (Date.now() - started > 20000) reject(new Error('Local PostgreSQL did not accept connections.'));
        else setTimeout(attempt, 300);
      });
    };
    attempt();
  });
}
