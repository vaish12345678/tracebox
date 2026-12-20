import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri, {
    autoIndex: true,
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`[TraceBox] MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}
