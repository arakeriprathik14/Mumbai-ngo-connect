import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { router as authRoutes } from './routes/auth.js';
import { router as ngoRoutes } from './routes/ngos.js';
import { router as eventRoutes } from './routes/events.js';
import { router as donationRoutes } from './routes/donations.js';
import { router as messageRoutes } from './routes/messages.js';
import { router as statsRoutes } from './routes/stats.js';
import { uploadDir } from './routes/ngos.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.use('/uploads', express.static(uploadDir));
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api', authRoutes, ngoRoutes, eventRoutes, donationRoutes, messageRoutes, statsRoutes);

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API running on http://localhost:${port}`));
