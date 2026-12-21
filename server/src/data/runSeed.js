import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { initializeDataStore } from '../services/repository.js';

await connectDatabase();
await initializeDataStore();
await disconnectDatabase();
console.log('[Seed] Done.');
