import { env } from '../config/env.js';

const MAX_MEMORY_RECORDS = 500;

class SensorStore {
  constructor() {
    this.latest = null;
    this.memoryHistory = [];
    this.mongoCollection = null;
    this.mongoClient = null;
    this.storageMode = 'memory';
  }

  async init() {
    if (!env.mongodbUri) {
      this.storageMode = 'memory';
      return;
    }

    try {
      const mongodb = await import('mongodb');
      const client = new mongodb.MongoClient(env.mongodbUri);
      await client.connect();
      const db = client.db();
      this.mongoCollection = db.collection('sensor_readings');
      await this.mongoCollection.createIndex({ timestamp: -1 });
      this.mongoClient = client;
      this.storageMode = 'mongodb';
      console.log('[SensorStore] Connected to MongoDB for historical records.');
    } catch (err) {
      console.warn(
        `[SensorStore] MongoDB unavailable (${err.message}). Falling back to in-memory history.`
      );
      this.storageMode = 'memory';
    }
  }

  async saveReading(record) {
    this.latest = record;
    this.memoryHistory.push(record);
    if (this.memoryHistory.length > MAX_MEMORY_RECORDS) {
      this.memoryHistory.shift();
    }

    if (this.mongoCollection) {
      try {
        await this.mongoCollection.insertOne({ ...record });
      } catch (err) {
        console.error('[SensorStore] MongoDB insert failed:', err.message);
      }
    }
  }

  getLatest() {
    return this.latest;
  }

  async getHistory(limit = 50) {
    const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 500);
    if (this.mongoCollection) {
      try {
        const docs = await this.mongoCollection
          .find({}, { projection: { _id: 0 } })
          .sort({ timestamp: -1 })
          .limit(safeLimit)
          .toArray();
        return docs.reverse();
      } catch (err) {
        console.error('[SensorStore] MongoDB query failed:', err.message);
      }
    }
    return this.memoryHistory.slice(-safeLimit);
  }

  async close() {
    if (this.mongoClient) {
      await this.mongoClient.close();
    }
  }
}

export const sensorStore = new SensorStore();
