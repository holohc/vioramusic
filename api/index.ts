import express, { type Request, type Response, type NextFunction } from 'express';
import { apiRouter } from '../server/apiRouter';

const app = express();
app.disable('x-powered-by');

// Safe Diagnostic Logging Middleware (Requirement 6: records failing route, error category, HTTP status without logging API keys or sensitive data)
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();
  const originalUrl = req.originalUrl || req.url;

  // Safe path reconstruction for Vercel catch-all rewrites
  if (req.query?.path && (req.url === '/' || req.url.startsWith('/?') || req.url.startsWith('/api?'))) {
    const segments = Array.isArray(req.query.path) ? req.query.path.join('/') : String(req.query.path);
    req.url = `/${segments.replace(/^\/+/, '')}`;
  }

  res.on('finish', () => {
    const duration = Date.now() - start;
    if (res.statusCode >= 400) {
      console.warn(
        `[Vercel API Diagnostic] ${req.method} ${originalUrl} -> HTTP ${res.statusCode} (${duration}ms) [Category: ${
          res.statusCode >= 500 ? 'SERVER_ERROR' : 'CLIENT_OR_ROUTING_ERROR'
        }]`
      );
    }
  });

  next();
});

// Production CORS Middleware
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  if (_req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

app.use(express.json({ limit: '1mb' }));

// Mount router under both '/api' and '/'
app.use('/api', apiRouter);
app.use('/', apiRouter);

// Safe 404 Catch-All
app.use((req: Request, res: Response) => {
  console.warn(`[Vercel API Diagnostic] Route not found: ${req.method} ${req.originalUrl || req.url}`);
  res.status(404).json({
    error: 'API route not found',
    requestedPath: req.originalUrl || req.url,
    category: 'ROUTING_ERROR',
  });
});

export default app;
