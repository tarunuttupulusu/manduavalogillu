// Storage backends for the DataStore.
//
// The store keeps everything in memory and calls persist() after each change.
// - JsonFilePersistence: writes server/data/db.json (local development).
// - MongoPersistence: MongoDB Atlas. One collection per list (products, orders, ...)
//   plus a `meta` collection for objects (website content, settings, counters).
//   Only changed documents are written. Run a single server instance with this
//   setup, since each instance keeps its own in-memory copy.
const fs = require('fs');
const mongoose = require('mongoose');

class JsonFilePersistence {
  constructor(file) {
    this.file = file;
    this.name = 'JSON file';
  }

  async load() {
    if (!fs.existsSync(this.file)) return null;
    return JSON.parse(fs.readFileSync(this.file, 'utf-8'));
  }

  persist(data) {
    try {
      // Write to a temp file then rename, so a crash mid-write never leaves a half-written db.json.
      fs.writeFileSync(this.file + '.tmp', JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(this.file + '.tmp', this.file);
    } catch (err) {
      console.error('Error saving db.json:', err.message);
    }
  }

  async flush() {}
}

// Reads db.json once and never writes (Vercel without a database: its files are read-only).
class ReadOnlyPersistence extends JsonFilePersistence {
  constructor(file) {
    super(file);
    this.name = 'read-only catalogue (db.json) - set MONGODB_URI to enable saving';
  }

  persist() {}
}

class MongoPersistence {
  constructor(uri, listKeys) {
    this.uri = uri;
    this.listKeys = listKeys;
    this.name = 'MongoDB';
    this.snapshot = {}; // key -> Map(id -> json string) of what is in the database
    this.timer = null;
    this.pending = null;
    this.writing = Promise.resolve();
  }

  async load() {
    if (mongoose.connection.readyState !== 1) await mongoose.connect(this.uri, { serverSelectionTimeoutMS: 15000 });
    this.db = mongoose.connection.db;
    const data = {};
    let empty = true;
    for (const key of this.listKeys) {
      const docs = await this.db.collection(key).find({}).toArray();
      if (docs.length) empty = false;
      data[key] = docs.map(({ _id, ...rest }) => ({ id: _id, ...rest }));
      this.snapshot[key] = new Map(data[key].map((d) => [String(d.id), JSON.stringify(d)]));
    }
    const metaDocs = await this.db.collection('meta').find({}).toArray();
    this.snapshot.meta = new Map();
    for (const doc of metaDocs) {
      empty = false;
      data[doc._id] = doc.value;
      this.snapshot.meta.set(doc._id, JSON.stringify(doc.value));
    }
    return empty ? null : data;
  }

  persist(data) {
    this.pending = data;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 250);
  }

  async flush() {
    clearTimeout(this.timer);
    const data = this.pending;
    this.pending = null;
    if (!data) return this.writing;
    this.writing = this.writing.then(() => this.write(data)).catch((err) => {
      console.error('MongoDB save failed:', err.message);
    });
    return this.writing;
  }

  async write(data) {
    for (const key of this.listKeys) {
      const prev = this.snapshot[key] || new Map();
      const next = new Map();
      const ops = [];
      for (const item of data[key] || []) {
        const id = String(item.id);
        const json = JSON.stringify(item);
        next.set(id, json);
        if (prev.get(id) !== json) {
          const { id: _ignored, ...rest } = item;
          ops.push({ replaceOne: { filter: { _id: id }, replacement: rest, upsert: true } });
        }
      }
      for (const id of prev.keys()) {
        if (!next.has(id)) ops.push({ deleteOne: { filter: { _id: id } } });
      }
      if (ops.length) await this.db.collection(key).bulkWrite(ops, { ordered: false });
      this.snapshot[key] = next;
    }
    const metaKeys = Object.keys(data).filter((k) => !this.listKeys.includes(k));
    for (const key of metaKeys) {
      const json = JSON.stringify(data[key]);
      if (this.snapshot.meta.get(key) !== json) {
        await this.db.collection('meta').replaceOne({ _id: key }, { value: data[key] }, { upsert: true });
        this.snapshot.meta.set(key, json);
      }
    }
  }
}

module.exports = { JsonFilePersistence, MongoPersistence, ReadOnlyPersistence };
