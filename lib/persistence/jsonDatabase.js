'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

const DEFAULT_DATA_DIR = path.resolve(__dirname, '../../data');

function getDataDir() {
  if (process.env.DATA_DIR) return process.env.DATA_DIR;
  if (process.env.NODE_ENV === 'test') {
    if (!global.__testDataDir) {
      global.__testDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'patio-test-data-'));
    }
    return global.__testDataDir;
  }
  return DEFAULT_DATA_DIR;
}

function getDataFile() {
  if (process.env.DATA_FILE) return process.env.DATA_FILE;
  return path.join(getDataDir(), 'database.json');
}

let writeLock = Promise.resolve();
let pendingSnapshot = null;
let flushPromise = null;

function extrairColecoes(state) {
  const s = state || {};
  return {
    _timestamp: new Date().toISOString(),
    _versao: s.versao || 1,
    tenant_config: s.cfg || {},
    boxes: Array.isArray(s.boxes) ? s.boxes : [],
    ordens_servico: Array.isArray(s.os) ? s.os : [],
    clientes: Array.isArray(s.clientes) ? s.clientes : [],
    fornecedores: Array.isArray(s.fornecedores) ? s.fornecedores : (Array.isArray(s.suppliers) ? s.suppliers : []),
    transportadores: Array.isArray(s.transportadores) ? s.transportadores : [],
    produtos_servicos: {
      pecas: Array.isArray(s.pecas) ? s.pecas : [],
      servicos: Array.isArray(s.servicos) ? s.servicos : []
    },
    kardex_movimentacoes: Array.isArray(s.kardex_movimentacoes) ? s.kardex_movimentacoes : (Array.isArray(s.inventoryMovements) ? s.inventoryMovements : []),
    financeiro_lancamentos: {
      contas: Array.isArray(s.contas) ? s.contas : [],
      movimentos: Array.isArray(s.movimentos) ? s.movimentos : [],
      pix_transacoes: Array.isArray(s.pix_transacoes) ? s.pix_transacoes : []
    },
    compras: Array.isArray(s.compras) ? s.compras : (Array.isArray(s.purchaseOrders) ? s.purchaseOrders : []),
    notas_fiscais: Array.isArray(s.notas_fiscais) ? s.notas_fiscais : [],
    usuarios: Array.isArray(s.usuarios) ? s.usuarios : [],
    auditoria: Array.isArray(s.auditoria) ? s.auditoria : []
  };
}

async function flushPendingSnapshots() {
  while (pendingSnapshot) {
    const job = pendingSnapshot;
    pendingSnapshot = null;
    const tempFile = path.join(job.dataDir, `database.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`);
    try {
      await fs.promises.mkdir(job.dataDir, { recursive: true });
      const jsonStr = JSON.stringify(extrairColecoes(job.state), null, 2);
      await fs.promises.writeFile(tempFile, jsonStr, 'utf8');
      await fs.promises.rename(tempFile, job.dbFile);
    } catch (err) {
      await fs.promises.unlink(tempFile).catch(() => {});
      console.warn(`[JSON_DATABASE] Aviso ao persistir ${job.dbFile}:`, err.message);
    }
  }
}

function salvarSnapshotDatabase(state) {
  if (process.env.DISABLE_JSON_SNAPSHOT === 'true') {
    return Promise.resolve({ skipped: true });
  }
  pendingSnapshot = {
    state,
    dataDir: getDataDir(),
    dbFile: getDataFile()
  };

  if (!flushPromise) {
    writeLock = writeLock.then(() => flushPendingSnapshots());
    flushPromise = writeLock.finally(() => {
      flushPromise = null;
    });
  }

  return flushPromise;
}

function carregarSnapshotDatabase() {
  const dbFile = getDataFile();
  try {
    if (fs.existsSync(dbFile)) {
      const content = fs.readFileSync(dbFile, 'utf8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.warn(`[JSON_DATABASE] Aviso ao ler ${dbFile}:`, err.message);
  }
  return null;
}

module.exports = {
  get DATA_DIR() { return getDataDir(); },
  get DB_FILE() { return getDataFile(); },
  getDataDir,
  getDataFile,
  salvarSnapshotDatabase,
  carregarSnapshotDatabase,
  extrairColecoes
};
