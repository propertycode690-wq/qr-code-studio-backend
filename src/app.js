import express from 'express';
import cors from 'cors';
import env from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import publicQrRoutes from './routes/publicQrRoutes.js';
import qrRoutes from './routes/qrRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser requests (curl, mobile downloads, health checks) and configured origins
      if (!origin || env.allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsError = new Error(`CORS origin not allowed: ${origin}`);
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Dynamic QR Code Generator API is running',
    environment: env.nodeEnv,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/qr', qrRoutes);
app.use('/api/public', publicQrRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
