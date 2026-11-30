import mongoose from "mongoose";
import { getDataDbName } from "@/lib/data-db";

const uri = process.env.MONGODB_URI;

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const g = globalThis as typeof globalThis & { mongooseCache?: Cache };
const cache: Cache = g.mongooseCache ?? { conn: null, promise: null };
g.mongooseCache = cache;

export async function connectDb() {
  if (!uri) throw new Error("MONGODB_URI is not set");
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, {
      bufferCommands: false,
      dbName: getDataDbName(),
    });
  }
  cache.conn = await cache.promise;
  return cache.conn;
}