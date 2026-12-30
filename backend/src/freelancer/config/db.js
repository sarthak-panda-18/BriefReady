import dns from 'node:dns';
import mongoose from 'mongoose';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getDbStatus() {
  return READY_STATES[mongoose.connection.readyState] || 'unknown';
}

/**
 * Node's c-ares resolver on some Windows setups defaults to 127.0.0.1,
 * which causes `querySrv ECONNREFUSED` for `mongodb+srv://` Atlas URIs.
 * Fall back to public DNS only when SRV is used with a loopback resolver.
 */
function ensureSrvDns(mongoUri) {
  if (!mongoUri.startsWith('mongodb+srv://')) return;

  const servers = dns.getServers();
  const onlyLoopback =
    servers.length === 0 || servers.every((s) => s === '127.0.0.1' || s === '::1');

  if (onlyLoopback) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
}

/**
 * Connects to MongoDB using Mongoose.
 * When integrating into the main BriefReady backend, skip calling connectDB()
 * and reuse the existing application connection.
 */
export async function connectDB(mongoUri) {
  if (!mongoUri) {
    console.warn('[db] MONGO_URI is not set. Starting server without a database connection.');
    return false;
  }

  try {
    ensureSrvDns(mongoUri);

    mongoose.connection.on('error', (err) => {
      console.error('[db] MongoDB connection error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
      console.warn('[db] MongoDB disconnected.');
    });

    const hasDbInUri = /mongodb(\+srv)?:\/\/[^/]+\/[^?]+/.test(mongoUri);
    await mongoose.connect(mongoUri, hasDbInUri ? {} : { dbName: 'briefready_freelancer' });
    console.log(`[db] Connected to MongoDB (db: ${mongoose.connection.name}).`);
    return true;
  } catch (err) {
    console.error('[db] Failed to connect to MongoDB:', err.message);
    return false;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
