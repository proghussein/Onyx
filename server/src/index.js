import express, { Router } from 'express';
import helmet from 'helmet';
import compression from 'compression';
import cors from 'cors';
import morgan from 'morgan';
import { config, UPLOAD_DIR, CLIENT_DIST } from './config.js';
import { seedIfEmpty } from './db/seed.js';
import { db } from './db/index.js';
import { requireAuth } from './middleware/auth.js';
import { HttpError } from './lib/util.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import pagesRoutes from './routes/pages.js';
import globalsRoutes from './routes/globals.js';
import mediaRoutes from './routes/media.js';
import { collections, entries } from './routes/collections.js';
import { menus, settings, messages, users, stats } from './routes/misc.js';
import { seo, spaHandler, hasClientBuild } from './routes/seo.js';

seedIfEmpty();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    contentSecurityPolicy: false, // pages may embed maps / videos chosen by the client
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    frameguard: { action: 'sameorigin' }, // the builder previews the site in a same-origin iframe
  }),
);
app.use(compression());
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '10mb' }));
if (!config.isProd) app.use(morgan('dev'));

// Uploaded files. SVGs are sandboxed so an uploaded file can never run scripts on this origin.
app.use(
  '/uploads',
  express.static(UPLOAD_DIR, {
    maxAge: '30d',
    setHeaders: (res, file) => {
      if (file.endsWith('.svg')) res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:");
    },
  }),
);

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);

const admin = Router();
admin.use(requireAuth);
admin.use('/pages', pagesRoutes);
admin.use('/globals', globalsRoutes);
admin.use('/collections', collections);
admin.use('/entries', entries);
admin.use('/media', mediaRoutes);
admin.use('/menus', menus);
admin.use('/settings', settings);
admin.use('/messages', messages);
admin.use('/users', users);
admin.use('/stats', stats);
app.use('/api/admin', admin);

app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Endpoint not found')));
app.use(seo);

if (hasClientBuild()) {
  app.use(express.static(CLIENT_DIST, { index: false, maxAge: '7d' }));
  app.get('/{*splat}', spaHandler);
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || (err.code === 'LIMIT_FILE_SIZE' ? 413 : 500);
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 && config.isProd ? 'Server error' : err.message, details: err.details });
});

const server = app.listen(config.port, () => {
  console.log(`\n  ✔ Onyx CMS API  → http://localhost:${config.port}`);
  if (hasClientBuild()) console.log(`  ✔ Website      → http://localhost:${config.port}`);
});

// Hosting platforms stop containers with SIGTERM: finish open requests and close SQLite cleanly.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 8000).unref();
  });
}
