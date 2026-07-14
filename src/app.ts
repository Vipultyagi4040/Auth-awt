import express from 'express';
import authRoutes from './routes/auth.routes';

const app = express();

app.use(express.json());

// Serve the preview UI (public/index.html) from the same origin.
app.use(express.static('public'));

app.get('/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/', authRoutes);

export default app;
