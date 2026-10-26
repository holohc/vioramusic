import express, { type Request, type Response } from 'express';
import { apiRouter } from '../server/apiRouter';

// Vercel can invoke a catch-all function with either the full `/api/...` URL
// or a path with the `/api` prefix already removed. Mount both forms so the
// production function behaves the same as the Vite preview middleware.
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use('/api', apiRouter);
app.use('/', apiRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'API route not found' });
});

export default app;
