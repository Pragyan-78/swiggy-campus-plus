import mongoose from 'mongoose';
import { env } from './env.js';

let dbState = {
  connected: false,
  mode: 'memory', // 'mongodb' | 'memory'
  uriHost: null,
  lastError: null,
};

export async function connectDatabase() {
  if (!env.mongoUri) {
    dbState = { connected: false, mode: 'memory', uriHost: null, lastError: null };
    console.log('[DB] MONGO_URI not set — running with seeded in-memory MongoDB-compatible store.');
    return dbState;
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.mongoUri, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 20,
    });
    const host = mongoose.connection.host;
    dbState = { connected: true, mode: 'mongodb', uriHost: host, lastError: null };
    console.log(`[DB] Connected to MongoDB at ${host}/${mongoose.connection.name}`);
    mongoose.connection.on('disconnected', () => {
      dbState.connected = false;
      console.warn('[DB] MongoDB disconnected');
    });
    mongoose.connection.on('reconnected', () => {
      dbState.connected = true;
      console.log('[DB] MongoDB reconnected');
    });
    return dbState;
  } catch (err) {
    dbState = { connected: false, mode: 'memory', uriHost: null, lastError: err.message };
    console.warn(`[DB] MongoDB unavailable (${err.message}). Falling back to seeded in-memory store.`);
    return dbState;
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function getDbState() {
  return { ...dbState };
}
