import { Router } from 'express';
import { connectDB, getDatabaseStatus } from '../config/db.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    await connectDB();
  } catch (err) {
    return res.status(503).json({
      ok: false,
      database: getDatabaseStatus(),
      error: 'Database connection failed.',
    });
  }

  const database = getDatabaseStatus();
  const isConnected = database === 'connected';

  return res.status(isConnected ? 200 : 503).json({
    ok: isConnected,
    database,
  });
});

export default router;
