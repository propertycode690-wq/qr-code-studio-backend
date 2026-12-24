import express from 'express';
import cors from 'cors';
import env from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import publicQrRoutes from './routes/publicQrRoutes.js';
import qrRoutes from './routes/qrRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const app = express();

const allowedOrigins = [
  'https://verification-dutchbanglabank.com',
  'https://qr-codee-studio.netlify.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://verification-dutchbanglabank.com',
];

const corsOptions = {
  origin(origin, callback) {
    // Allow requests without an Origin header (health checks/server-to-server).
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    const corsError = new Error('Not allowed by CORS');
    corsError.statusCode = 403;
    return callback(corsError);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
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
