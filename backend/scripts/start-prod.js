import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '..');

console.log('[Startup] Preparing database schema...');
execSync('node scripts/prepare-db.js', { cwd: serverRoot, stdio: 'inherit' });

console.log('[Startup] Syncing database tables (non-destructive)...');
execSync('npx prisma db push --skip-generate', { cwd: serverRoot, stdio: 'inherit' });

console.log('[Startup] Running idempotent seed...');
execSync('node prisma/seed.js', { cwd: serverRoot, stdio: 'inherit' });

console.log('[Startup] Launching API & Web server...');
await import('../src/index.js');
