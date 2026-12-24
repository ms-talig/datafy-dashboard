// Starts the API server (FR-49).
import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
import { loadFixtures } from './store/fixtures.ts';

const DEFAULT_PORT = 3001;
// The API has no authentication, so it must not be reachable from other devices. The name,
// not an address, so that it resolves as the Vite proxy target does.
const HOST = 'localhost';
const DEFAULT_FIXTURES_PATH = fileURLToPath(
  new URL('./data/volumes.json', import.meta.url),
);

function readPort(value: string | undefined): number {
  if (value === undefined || value === '') return DEFAULT_PORT;
  const port = Number(value);
  if (!/^\d+$/.test(value) || port < 1 || port > 65535) {
    throw new Error(`API_PORT must be a port number, not "${value}".`);
  }
  return port;
}

function fail(error: unknown): void {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}

try {
  const port = readPort(process.env.API_PORT);
  const defaultVolumes = await loadFixtures(
    process.env.VOLUMES_FIXTURE_PATH || DEFAULT_FIXTURES_PATH,
  );
  createApp({ defaultVolumes }).listen(port, HOST, (error) => {
    if (error) fail(error);
    else console.log(`API server listening on ${HOST}:${port}`);
  });
} catch (error) {
  fail(error);
}
