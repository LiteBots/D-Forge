/* D-Forge · magazyn danych.
   Dane trzymane są w pamięci serwera (szybkie odczyty) i zapisywane na bieżąco do MongoDB.
   Bez adresu MongoDB (praca lokalna) zapis idzie do pliku data/dev-db.json.
   Uwaga: aplikacja zakłada JEDNĄ instancję serwera (Railway: replicas = 1). */
'use strict';
const fs = require('fs');
const path = require('path');

const COLS = ['products', 'users', 'companies', 'orders', 'threads', 'coupons', 'lists', 'subscribers'];
const byNewest = (a, b) => (b.createdAt || 0) - (a.createdAt || 0);

async function createStore(opts) {
  const data = { settings: null, seq: 1, traffic: {}, views: {}, log: [] };
  COLS.forEach(c => { data[c] = []; });
  const sessions = new Map();
  let queue = Promise.resolve();
  const enqueue = fn => { queue = queue.then(fn).catch(e => console.error('[db] błąd zapisu:', e.message)); return queue; };
  const strip = d => { const x = Object.assign({}, d); delete x._id; return x; };

  let db = null, client = null, saveTimer = null;
  const file = opts.file;

  if (opts.mongoUrl) {
    const { MongoClient } = require('mongodb');
    client = new MongoClient(opts.mongoUrl, { serverSelectionTimeoutMS: 20000 });
    await client.connect();
    db = client.db(opts.dbName || 'dforge');
    for (const c of COLS) data[c] = (await db.collection(c).find({}).toArray()).map(strip).sort(byNewest);
    const meta = db.collection('meta');
    const st = await meta.findOne({ _id: 'settings' });
    data.settings = st ? st.value : null;
    const sq = await meta.findOne({ _id: 'seq' });
    data.seq = sq ? sq.value : 1;
    (await db.collection('traffic').find({}).toArray()).forEach(d => { data.traffic[d._id] = strip(d); });
    (await db.collection('views').find({}).toArray()).forEach(d => { data.views[d._id] = d.n || 0; });
    data.log = (await db.collection('log').find({}).sort({ at: -1 }).limit(2000).toArray()).map(strip);
    (await db.collection('sessions').find({ exp: { $gt: Date.now() } }).toArray()).forEach(d => sessions.set(d._id, strip(d)));
    await db.collection('sessions').deleteMany({ exp: { $lt: Date.now() } });
    await db.collection('log').createIndex({ at: -1 });
    console.log('[db] MongoDB połączone, baza „' + db.databaseName + '”: ' + data.products.length + ' produktów, ' + data.orders.length + ' zamówień, ' + data.users.length + ' kont');
  } else if (file && fs.existsSync(file)) {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    Object.assign(data, j.data);
    (j.sessions || []).forEach(([k, v]) => { if (v.exp > Date.now()) sessions.set(k, v); });
    console.log('[db] Tryb lokalny (bez MongoDB) – dane z pliku ' + file);
  } else {
    console.log('[db] Tryb lokalny (bez MongoDB) – nowa baza w pliku ' + file);
  }

  function saveFile() {
    if (db || !file) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify({ data, sessions: Array.from(sessions) }));
    }, 300);
  }

  // ruch i wyświetlenia zapisujemy zbiorczo co kilka sekund
  const dirtyDays = new Set(), dirtyViews = new Set();
  function flushStats() {
    if (!db) { if (dirtyDays.size || dirtyViews.size) saveFile(); dirtyDays.clear(); dirtyViews.clear(); return queue; }
    const days = Array.from(dirtyDays), views = Array.from(dirtyViews);
    dirtyDays.clear(); dirtyViews.clear();
    days.forEach(k => enqueue(() => db.collection('traffic').replaceOne({ _id: k }, Object.assign({}, data.traffic[k], { _id: k }), { upsert: true })));
    views.forEach(k => enqueue(() => db.collection('views').replaceOne({ _id: k }, { _id: k, n: data.views[k] }, { upsert: true })));
    return queue;
  }
  const statsTimer = setInterval(flushStats, 5000);
  if (statsTimer.unref) statsTimer.unref();

  const api = {
    data,
    put(col, doc) {
      const a = data[col];
      const i = a.findIndex(x => x.id === doc.id);
      if (i >= 0) a[i] = doc; else a.unshift(doc);
      if (db) enqueue(() => db.collection(col).replaceOne({ _id: doc.id }, Object.assign({}, JSON.parse(JSON.stringify(doc)), { _id: doc.id }), { upsert: true }));
      else saveFile();
      return doc;
    },
    del(col, id) {
      const a = data[col];
      const i = a.findIndex(x => x.id === id);
      if (i >= 0) a.splice(i, 1);
      if (db) enqueue(() => db.collection(col).deleteOne({ _id: id })); else saveFile();
    },
    setSettings(s) {
      data.settings = s;
      if (db) enqueue(() => db.collection('meta').replaceOne({ _id: 'settings' }, { _id: 'settings', value: JSON.parse(JSON.stringify(s)) }, { upsert: true })); else saveFile();
    },
    bumpSeq() {
      const n = data.seq++;
      const next = data.seq;
      if (db) enqueue(() => db.collection('meta').replaceOne({ _id: 'seq' }, { _id: 'seq', value: next }, { upsert: true })); else saveFile();
      return n;
    },
    addLog(e) {
      data.log.unshift(e);
      if (data.log.length > 2000) data.log.length = 2000;
      if (db) enqueue(() => db.collection('log').insertOne(Object.assign({}, e))); else saveFile();
    },
    trackDay(k, fn) {
      const d = data.traffic[k] || (data.traffic[k] = { sessions: 0, src: {}, mobileN: 0, carts: 0, pv: 0 });
      fn(d); dirtyDays.add(k);
    },
    incView(pid) { data.views[pid] = (data.views[pid] || 0) + 1; dirtyViews.add(pid); },
    /* pliki (załączniki) – nie trzymamy ich w pamięci */
    async saveFile(f) {
      if (db) { await db.collection('files').insertOne(Object.assign({}, f, { _id: f.id })); return; }
      const dir = path.join(path.dirname(file), 'files');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, f.id + '.json'), JSON.stringify(f));
    },
    async getFile(id) {
      if (!/^[\w-]{1,64}$/.test(id)) return null;
      if (db) { const f = await db.collection('files').findOne({ _id: id }); return f ? strip(f) : null; }
      const p = path.join(path.dirname(file), 'files', id + '.json');
      return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
    },
    sessions: {
      get: h => sessions.get(h),
      set(h, s) {
        sessions.set(h, s);
        if (db) enqueue(() => db.collection('sessions').replaceOne({ _id: h }, Object.assign({}, s, { _id: h }), { upsert: true })); else saveFile();
      },
      del(h) {
        sessions.delete(h);
        if (db) enqueue(() => db.collection('sessions').deleteOne({ _id: h })); else saveFile();
      }
    },
    async close() {
      clearInterval(statsTimer);
      await flushStats();
      await queue;
      if (!db && file) { clearTimeout(saveTimer); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify({ data, sessions: Array.from(sessions) })); }
      if (client) await client.close();
    }
  };
  return api;
}

module.exports = { createStore };
