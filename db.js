'use strict';

const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const { AsyncLocalStorage } = require('async_hooks');
const { applyDatabaseSchema } = require('./lib/persistence/dbSchema');

const txStorage = new AsyncLocalStorage();
let _spCounter = 0;

let db = null;
let currentDbPath = null;
let opening = null;
let closing = false;
const activeTxConnections = new Set();

function getDbPath() {
  if (process.env.DB_PATH) return validateDbPath(process.env.DB_PATH);
  if (process.env.NODE_ENV === 'test' || process.env.NODE_TEST_CONTEXT) {
    throw new Error('[DB_GUARD] Tentativa de executar teste contra o banco real patio.db! Defina process.env.DB_PATH antes de inicializar o banco.');
  }
  return path.join(__dirname, 'patio.db');
}

function validateDbPath(value) {
  const resolved = path.resolve(value);
  if (process.env.NODE_ENV === 'test' || process.env.NODE_TEST_CONTEXT) {
    const canonical = p => fs.existsSync(p) ? fs.realpathSync(p).toLowerCase() : path.resolve(p).toLowerCase();
    const real = path.join(__dirname, 'patio.db');
    if (canonical(resolved) === canonical(real)) throw new Error('[DB_GUARD] Banco real proibido em testes.');
    if (fs.existsSync(real) && fs.existsSync(resolved)) {
      const a = fs.statSync(real), b = fs.statSync(resolved);
      if (a.ino && a.ino === b.ino && a.dev === b.dev) throw new Error('[DB_GUARD] Alias do banco real proibido em testes.');
    }
  }
  return require('./lib/security/testPaths').assertTestResourcePath(resolved,'banco');
}

function createConnection(targetPath) {
  return new Promise((resolve, reject) => {
    const conn = new sqlite3.Database(targetPath, (err) => {
      if (err) return reject(err);
      conn.run('PRAGMA journal_mode = WAL;', (err1) => {
        if (err1) return conn.close(() => reject(err1));
        conn.run('PRAGMA busy_timeout = 5000;', (err2) => {
          if (err2) return conn.close(() => reject(err2));
          conn.run('PRAGMA synchronous = FULL;', (err3) => {
            if (err3) return conn.close(() => reject(err3));
            resolve(conn);
          });
        });
      });
    });
  });
}

function closeConn(conn) {
  return new Promise((resolve) => {
    if (!conn) return resolve();
    conn.close(() => resolve());
  });
}

function execConn(conn, method, sql, params = []) {
  return new Promise((resolve, reject) => {
    if (method === 'run') {
      conn.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
      });
    } else if (method === 'get') {
      conn.get(sql, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    } else if (method === 'all') {
      conn.all(sql, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    } else {
      reject(new Error(`Método SQLite inválido: ${method}`));
    }
  });
}

async function openDB(customPath = null) {
  if (closing) throw new Error('Banco em desligamento.');
  const targetPath=validateDbPath(customPath || getDbPath());
  if(opening) await opening;
  if(db && currentDbPath===targetPath)return;
  if(db) await closeDB();
  opening=(async()=>{db=await createConnection(targetPath);currentDbPath=targetPath;})();
  try { await opening; } finally { opening=null; }
}

async function initDB(customPath = null) {
  await openDB(customPath);
  await applyDatabaseSchema({ run, all, transaction });
}

async function run(sql, params = []) {
  const tx = txStorage.getStore();
  if (tx) {
    return tx.run(sql, params);
  }
  if (closing) throw new Error('Banco em desligamento.');
  if (!db) await openDB();
  return execConn(db, 'run', sql, params);
}

async function get(sql, params = []) {
  const tx = txStorage.getStore();
  if (tx) {
    return tx.get(sql, params);
  }
  if (closing) throw new Error('Banco em desligamento.');
  if (!db) await openDB();
  return execConn(db, 'get', sql, params);
}

async function all(sql, params = []) {
  const tx = txStorage.getStore();
  if (tx) {
    return tx.all(sql, params);
  }
  if (closing) throw new Error('Banco em desligamento.');
  if (!db) await openDB();
  return execConn(db, 'all', sql, params);
}

async function closeDB() {
  if (txStorage.getStore()) throw new Error('Não feche o banco dentro de uma transação.');
  closing = true;
  try {
  if (opening) await opening;
  await _txLock;
  for (const conn of activeTxConnections) {
    await closeConn(conn);
  }
  activeTxConnections.clear();

  if (db) {
    const cur = db;
    db = null;
    currentDbPath = null;
    await closeConn(cur);
  } else {
    currentDbPath = null;
  }
  } finally { closing = false; }
}

let _txLock = Promise.resolve();

async function transaction(fn) {
  const parentTx = txStorage.getStore();
  if (parentTx) {
    if (parentTx.nestedActive) throw new Error('Transações aninhadas concorrentes não são permitidas.');
    parentTx.nestedActive = true;
    const spName = `sp_${++_spCounter}`;
    try {
      await parentTx.run(`SAVEPOINT ${spName}`);
      const childTx = {...parentTx,nestedActive:false};
      const res = await txStorage.run(childTx,()=>fn(childTx));
      await parentTx.run(`RELEASE ${spName}`);
      return res;
    } catch (err) {
      await parentTx.run(`ROLLBACK TO ${spName}`).catch(() => {});
      await parentTx.run(`RELEASE ${spName}`).catch(() => {});
      throw err;
    } finally { parentTx.nestedActive = false; }
  }
  if(closing) throw new Error('Banco em desligamento.');

  const runRootTx = async () => {
    const targetPath = currentDbPath || getDbPath();
    const txConn = await createConnection(targetPath);
    activeTxConnections.add(txConn);

    const txObj = {
      conn: txConn,
      run: (sql, params = []) => execConn(txConn, 'run', sql, params),
      get: (sql, params = []) => execConn(txConn, 'get', sql, params),
      all: (sql, params = []) => execConn(txConn, 'all', sql, params)
    };

    return txStorage.run(txObj, async () => {
      try {
        await txObj.run('BEGIN IMMEDIATE');
        const res = await fn(txObj);
        await txObj.run('COMMIT');
        return res;
      } catch (err) {
        await txObj.run('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        activeTxConnections.delete(txConn);
        await closeConn(txConn);
      }
    });
  };

  const next = _txLock.then(runRootTx, runRootTx);
  _txLock = next.catch(() => {});
  return next;
}

function withIndependentContext(fn) {
  return txStorage.run(null, fn);
}

function runIndependent(sql, params = []) {
  return withIndependentContext(() => run(sql, params));
}

function getIndependent(sql, params = []) {
  return withIndependentContext(() => get(sql, params));
}

function allIndependent(sql, params = []) {
  return withIndependentContext(() => all(sql, params));
}

module.exports = {
  initDB,
  run,
  get,
  all,
  transaction,
  withIndependentContext,
  runIndependent,
  getIndependent,
  allIndependent,
  txStorage,
  closeDB,
  getDbPath,
  openDB
};
