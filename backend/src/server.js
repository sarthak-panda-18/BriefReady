import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  try {
    const conn = await connectDB();
    if (conn) {
      console.log('MongoDB connected.');
    } else {
      console.warn('MONGODB_URI is not set. Starting without a database connection.');
    }
  } catch (err) {
    console.warn('MongoDB connection failed on startup:', err.message);
  }

  app.listen(PORT, () => {
    console.log(`BriefReady backend running on http://localhost:${PORT}`);
  });
}

start();
