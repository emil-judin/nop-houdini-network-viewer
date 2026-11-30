/**
 * Where the browser tests reach the test server (`tests/e2e/server.mjs`).
 *
 * The port comes from `NOP_E2E_PORT` (default 4173), so two checkouts can run the browser tests at
 * the same time, each on its own port. The second origin, for cross-site cases, is the next port.
 * `server.mjs` reads the same variable.
 */

/** Port of the main origin: `NOP_E2E_PORT`, or 4173. */
export const E2E_PORT = readPort(process.env.NOP_E2E_PORT);

/** The main origin: the playground, the library build, the fixtures and the test host pages. */
export const ORIGIN = `http://localhost:${E2E_PORT}`;

/** A second origin with the same files and CORS allowed, for cross-site cases. */
export const CROSS_ORIGIN = `http://localhost:${E2E_PORT + 1}`;

function readPort(value: string | undefined): number {
  if (value === undefined || value === '') return 4173;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1024 || port > 65534) {
    throw new Error(`NOP_E2E_PORT must be a whole number from 1024 to 65534, not "${value}"`);
  }
  return port;
}
