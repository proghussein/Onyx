import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const ROOT = path.resolve(__dirname, '..');

// Load the project's .env file (if present) without extra dependencies.
for (const file of [path.join(ROOT, '.env'), path.join(ROOT, '../.env')]) {
  if (fs.existsSync(file)) {
    process.loadEnvFile(file);
    break;
  }
}
export const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(ROOT, 'uploads'));
export const CLIENT_DIST = path.resolve(ROOT, '../client/dist');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/** JWT secret: from env, otherwise generated once and persisted in the data folder. */
function loadSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  const file = path.join(DATA_DIR, '.jwt-secret');
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8').trim();
  const secret = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(file, secret);
  return secret;
}

export const config = {
  // In development PORT may belong to the Vite dev server, so the API uses API_PORT (default 4000).
  port: Number(process.env.API_PORT || (process.env.NODE_ENV === 'production' ? process.env.PORT : '')) || 4000,
  isProd: process.env.NODE_ENV === 'production',
  jwtSecret: loadSecret(),
  jwtExpires: process.env.JWT_EXPIRES || '7d',
  // RENDER_EXTERNAL_URL is set automatically on Render
  siteUrl: (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, ''),
  maxUploadMB: Number(process.env.MAX_UPLOAD_MB) || 25,
  corsOrigin: process.env.CORS_ORIGIN || true,
  admin: {
    email: process.env.ADMIN_EMAIL || 'admin@example.com',
    password: process.env.ADMIN_PASSWORD || 'Admin@12345',
    isDefault: !process.env.ADMIN_PASSWORD,
  },
  // Optional editor account created together with the demo content (e.g. for a client preview)
  editor:
    process.env.EDITOR_EMAIL && process.env.EDITOR_PASSWORD
      ? { email: process.env.EDITOR_EMAIL, password: process.env.EDITOR_PASSWORD }
      : null,
};

export const LANGS = ['ar', 'en'];
