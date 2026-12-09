import { existsSync } from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

/**
 * Load local `.env` files for development. Real process env always wins, and
 * the repository-root file is shared by the API, Prisma CLI and Docker.
 */
const candidates = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../../.env'),
  path.resolve(import.meta.dirname, '../../../../.env'),
];

for (const file of candidates) {
  if (existsSync(file)) {
    dotenv.config({ path: file, override: false });
  }
}
