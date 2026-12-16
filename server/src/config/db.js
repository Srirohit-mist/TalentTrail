import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { env } from './env.js';

let memoryServer = null;

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return { mode: env.mongodbUri ? 'atlas' : 'memory' };
  }

  const mongoOptions = {
    maxPoolSize: 20,
    minPoolSize: 2,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 30000,
    connectTimeoutMS: 15000,
  };

  if (env.mongodbUri) {
    try {
      await mongoose.connect(env.mongodbUri, mongoOptions);
      console.log('Connected to MongoDB Atlas / External MongoDB');
      return { mode: 'atlas' };
    } catch (err) {
      console.warn('External MongoDB connection failed, falling back to local MongoDB:', err.message);
      if (!env.useInMemoryDb) throw err;
    }
  }

  const isTestEnv = process.env.NODE_TEST_CONTEXT !== undefined || process.env.NODE_ENV === 'test';
  const dbDir = path.resolve(process.cwd(), '.mongodb-data');

  try {
    if (!isTestEnv) {
      fs.mkdirSync(dbDir, { recursive: true });
      const lockFile = path.join(dbDir, 'mongod.lock');
      if (fs.existsSync(lockFile)) {
        try { fs.unlinkSync(lockFile); } catch { /* ignore if actively locked */ }
      }
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'talenttrail',
          dbPath: dbDir,
          storageEngine: 'wiredTiger',
          launchTimeout: 30000,
        },
      });
    } else {
      memoryServer = await MongoMemoryServer.create({
        instance: { dbName: 'talenttrail', launchTimeout: 30000 },
      });
    }
  } catch (persistErr) {
    console.warn('Persistent local MongoDB fallback to ephemeral memory:', persistErr.message);
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'talenttrail', launchTimeout: 30000 },
    });
  }

  const uri = memoryServer.getUri();
  await mongoose.connect(uri, mongoOptions);
  console.log(`Connected to local MongoDB (${isTestEnv ? 'test-memory' : 'persistent-local'})`);
  return { mode: isTestEnv ? 'memory' : 'local-persistent', uri };
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
