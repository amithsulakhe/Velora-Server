import { spawn } from 'child_process';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { MongoBinary } from 'mongodb-memory-server';
import { logger } from '../utils/logger.js';

function portOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: '127.0.0.1' }, () => {
      socket.end();
      resolve(true);
    });
    socket.on('error', () => resolve(false));
  });
}

async function waitForPort(port) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (await portOpen(port)) return true;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return false;
}

export async function startEmbeddedMongo() {
  const port = Number(process.env.MONGO_PORT || 27017);
  if (await portOpen(port)) {
    logger.info('mongo.embedded.reuse', { port });
    return `mongodb://127.0.0.1:${port}/velora`;
  }

  const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const dbPath = path.join(serverRoot, 'data', 'db');
  fs.mkdirSync(dbPath, { recursive: true });
  const lock = path.join(dbPath, 'mongod.lock');
  if (fs.existsSync(lock)) fs.rmSync(lock, { force: true });

  logger.info('mongo.embedded.download', { message: 'Resolving MongoDB binary' });
  const binary = await MongoBinary.getPath();
  const child = spawn(binary, [
    '--dbpath', dbPath,
    '--port', String(port),
    '--bind_ip', '127.0.0.1',
  ], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  });
  child.unref();

  const ready = await waitForPort(port);
  if (!ready) {
    throw new Error('Embedded MongoDB did not start. Check server/data/db or set MONGODB_URI.');
  }
  logger.info('mongo.embedded.ready', { port });
  return `mongodb://127.0.0.1:${port}/velora`;
}
