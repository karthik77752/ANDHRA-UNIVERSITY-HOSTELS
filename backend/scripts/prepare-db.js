import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '..');
const schemaPath = path.join(serverRoot, 'prisma', 'schema.prisma');
const generatedClientDir = path.join(serverRoot, 'node_modules', '.prisma', 'client');

const dbUrl = process.env.DATABASE_URL || '';
const isPostgres = dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://');
const targetProvider = isPostgres ? 'postgresql' : 'sqlite';

const currentSchema = fs.readFileSync(schemaPath, 'utf8');
const updatedSchema = currentSchema.replace(
  /provider\s*=\s*"(sqlite|postgresql)"/,
  `provider = "${targetProvider}"`
);

const providerChanged = updatedSchema !== currentSchema;
if (providerChanged) {
  fs.writeFileSync(schemaPath, updatedSchema, 'utf8');
  console.log(`[DB Prepare] Switched Prisma datasource provider to "${targetProvider}".`);
} else {
  console.log(`[DB Prepare] Prisma datasource provider is "${targetProvider}".`);
}

if (providerChanged || !fs.existsSync(generatedClientDir)) {
  execSync('npx prisma generate', { cwd: serverRoot, stdio: 'inherit' });
} else {
  console.log('[DB Prepare] Prisma Client already up-to-date.');
}
