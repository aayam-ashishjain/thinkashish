import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import pool from './db.js';
import { requireAdmin } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminPostsRoutes from './routes/adminPosts.js';
import adminSettingsRoutes from './routes/adminSettings.js';
import adminVideosRoutes from './routes/adminVideos.js';
import adminCrmRoutes from './routes/adminCrm.js';
import adminMediaRoutes from './routes/adminMedia.js';
import adminCategoriesRoutes from './routes/adminCategories.js';
import adminAiRoutes from './routes/adminAi.js';
import adminMailingRoutes from './routes/adminMailing.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const allowedOrigins = (process.env.CORS_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      return cb(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '12mb' }));

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'connected', ts: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);

app.use('/api/admin/posts', requireAdmin, adminPostsRoutes);
app.use('/api/admin/categories', requireAdmin, adminCategoriesRoutes);
app.use('/api/admin/ai', requireAdmin, adminAiRoutes);
app.use('/api/admin/mailing', requireAdmin, adminMailingRoutes);
app.use('/api/admin/settings', requireAdmin, adminSettingsRoutes);
app.use('/api/admin/videos', requireAdmin, adminVideosRoutes);
app.use('/api/admin/crm', requireAdmin, adminCrmRoutes);
app.use('/api/admin/media', requireAdmin, adminMediaRoutes);

app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`ThinkPress API listening on port ${PORT}`);
});
