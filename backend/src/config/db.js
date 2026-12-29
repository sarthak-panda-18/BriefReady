import dns from 'node:dns';
import mongoose from 'mongoose';

// On some Windows setups (IPv6 router DNS), Node's c-ares resolver falls back
// to 127.0.0.1 and fails Atlas SRV lookups with ECONNREFUSED.
const dnsServers = dns.getServers();
if (
  dnsServers.length === 0 ||
  dnsServers.every((s) => s === '127.0.0.1' || s === '::1')
) {
  dns.setServers(['1.1.1.1', '8.8.8.8']);
}

// Reuse the connection across requests (especially important on Vercel serverless).
const cached = globalThis._mongooseCache || { conn: null, promise: null };
globalThis._mongooseCache = cached;

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export async function connectDB() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    return null;
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false,
      })
      .then((mongooseInstance) => mongooseInstance)
      .catch((error) => {
        cached.promise = null;
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export function getDatabaseStatus() {
  const stateCode = mongoose.connection.readyState;
  return READY_STATES[stateCode] || 'unknown';
}
