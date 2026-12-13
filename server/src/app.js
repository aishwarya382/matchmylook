import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/authRoutes.js';
import lookRoutes from './routes/lookRoutes.js';
import stylistRoutes from './routes/stylistRoutes.js';
import matchRoutes from './routes/matchRoutes.js';
import sellerRoutes from './routes/sellerRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { getDbStatus } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const app = express();

// Trust proxy when deployed behind Render / Railway / Nginx
app.set('trust proxy', 1);

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS configuration
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error('Origin not allowed by CORS');
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true,
  })
);

// Global API rate limiter
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests from this IP. Please try again later.',
    },
  })
);

app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));

// Health check
app.get('/api/health', (req, res) => {
  const database = getDbStatus();
  res.status(database.connected ? 200 : 503).json({
    success: database.connected,
    service: 'matchmylook-api',
    database,
    timestamp: new Date().toISOString(),
  });
});

// Guard DB-backed routes with a fast 503 when MongoDB is disconnected
app.use('/api', (req, res, next) => {
  if (req.path === '/health') return next();
  if (!getDbStatus().connected) {
    return res.status(503).json({
      success: false,
      message: 'Database is not connected. Check MongoDB status and server/.env MONGO_URI.',
    });
  }
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/looks', lookRoutes);
app.use('/api/stylist', stylistRoutes);
app.use('/api/match', matchRoutes);
app.use('/api/seller', sellerRoutes);
app.use('/api/admin', adminRoutes);

// 404 & Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
