import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import healthRouter from './routes/health.js';
import reviewRouter from './routes/review.js';
import authRouter from './routes/auth.js';
import projectsRouter from './routes/projects.js';
import freelancersRouter from './routes/freelancers.js';
import requestsRouter from './routes/requests.js';
import profileRouter from './routes/profile.js';
import clientProjectsRouter from './routes/clientProjects.js';
import trustRouter from './routes/trust.js';
import transcribeRouter from './routes/transcribe.js';
import freelancerModuleRouter from './freelancer/routes/index.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

const app = express();

function getAllowedOrigin() {
  return (process.env.FRONTEND_URL || '').trim().replace(/\/$/, '');
}

const corsOptions = {
  origin(origin, callback) {
    const allowedOrigin = getAllowedOrigin();

    // Allow requests without an Origin header (e.g. curl, server health checks, same-origin proxy).
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigin && origin === allowedOrigin) {
      return callback(null, true);
    }

    const corsError = new Error('Origin not allowed by CORS.');
    corsError.status = 403;
    return callback(corsError);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
};

app.use(cors(corsOptions));
app.use(cookieParser());
app.use('/api/transcribe', transcribeRouter);
app.use('/api/profile', express.json({ limit: '1mb' }), profileRouter);
app.use(express.json({ limit: '100kb' }));

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/review', reviewRouter);
app.use('/api/projects', projectsRouter);
app.use('/api/freelancers', freelancersRouter);
app.use('/api/requests', requestsRouter);
app.use('/api/client-projects', clientProjectsRouter);
app.use('/api/trust', trustRouter);
app.use('/api/freelancer', express.json({ limit: '1mb' }), freelancerModuleRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
