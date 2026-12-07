'use strict';

const zlib = require('zlib');
const crypto = require('crypto');
const { all } = require('../../db');

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function buildZipBuffer(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(String(entry.name || 'arquivo.txt').replace(/\\/g, '/'), 'utf8');
    const raw = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(String(entry.data || ''), 'utf8');
    const comp = zlib.deflateRawSync(raw);
    const crc = crc32(raw);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0x5421, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);

    locals.push(local, comp);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x5421, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comp.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);

    centrals.push(central);
    offset += local.length + comp.length;
  }

  const centralDir = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...locals, centralDir, eocd]);
}

function csvCell(v) {
  return `"${String(v ?? '').replace(/"/g, '""')}"`;
}

function sha256Hex(str) {
  return crypto.createHash('sha256').update(String(str || ''), 'utf8').digest('hex');
}

async function gerarPacoteContadorMensal({ tenantId, competencia = null, state = {} }) {
  if (!tenantId) throw new Error('TenantId é obrigatório.');
  const comp = /^\d{4}-\d{2}$/.test(String(competencia || '')) ? String(competencia) : new Date().toISOString().slice(0, 7);

  const docs = await all(
    'SELECT * FROM fiscal_documents WHERE tenant_id = ? AND substr(created_at, 1, 7) = ? ORDER BY created_at ASC',
    [tenantId, comp]
  );
  const events = await all(
    'SELECT e.* FROM fiscal_events e WHERE e.tenant_id = ? AND substr(e.created_at, 1, 7) = ? ORDER BY e.created_at ASC',
    [tenantId, comp]
  );
  const inuts = await all(
    'SELECT * FROM fiscal_inutilizacoes WHERE tenant_id = ? AND substr(created_at, 1, 7) = ? ORDER BY created_at ASC',
    [tenantId, comp]
  );
  const manifs = await all(
    'SELECT * FROM fiscal_manifestacoes WHERE tenant_id = ? AND substr(created_at, 1, 7) = ? ORDER BY created_at ASC',
    [tenantId, comp]
  );

  const entries = [];
  const docLines = ['id;modelo;serie;numero;status;chave_acesso;valor_total;icms;icms_st;pis;cofins;iss;cbs;ibs;emitido_em'];
  const summary = {
    competencia: comp,
    tenantId,
    geradoEm: new Date().toISOString(),
    documentosEmitidos: docs.length,
    porModelo: { nfe55: 0, nfce65: 0, nfse: 0 },
    eventos: events.length,
    inutilizacoes: inuts.length,
    manifestacoes: manifs.length,
    xmlsRecebidos: 0,
    totais: { valorTotal: 0, icms: 0, icmsSt: 0, pis: 0, cofins: 0, iss: 0, cbs: 0, ibs: 0 },
    valorInventarioEstoque: 0,
    arquivosNoZip: 0
  };

  for (const d of docs) {
    const totais = JSON.parse(d.totais_json || '{}');
    const reforma = JSON.parse(d.reforma_tributaria_json || '{}');
    if (d.modelo === '55') summary.porModelo.nfe55++;
    else if (d.modelo === '65') summary.porModelo.nfce65++;
    else if (d.modelo === 'NFS-e') summary.porModelo.nfse++;

    if (d.status === 'autorizado') {
      summary.totais.valorTotal = Number((summary.totais.valorTotal + Number(totais.valorTotalDocumento || 0)).toFixed(2));
      summary.totais.icms = Number((summary.totais.icms + Number(totais.valorICMS || 0)).toFixed(2));
      summary.totais.icmsSt = Number((summary.totais.icmsSt + Number(totais.valorICMSST || 0)).toFixed(2));
      summary.totais.pis = Number((summary.totais.pis + Number(totais.valorPIS || 0)).toFixed(2));
      summary.totais.cofins = Number((summary.totais.cofins + Number(totais.valorCOFINS || 0)).toFixed(2));
      summary.totais.iss = Number((summary.totais.iss + Number(totais.valorISS || 0)).toFixed(2));
      summary.totais.cbs = Number((summary.totais.cbs + Number(reforma.valorCBS || totais.valorCBS || 0)).toFixed(2));
      summary.totais.ibs = Number((summary.totais.ibs + Number(reforma.valorIBS || totais.valorIBS || 0)).toFixed(2));
    }

    docLines.push([
      d.id, d.modelo, d.serie, d.numero, d.status, d.chave_acesso || '',
      Number(totais.valorTotalDocumento || 0).toFixed(2), Number(totais.valorICMS || 0).toFixed(2),
      Number(totais.valorICMSST || 0).toFixed(2), Number(totais.valorPIS || 0).toFixed(2),
      Number(totais.valorCOFINS || 0).toFixed(2), Number(totais.valorISS || 0).toFixed(2),
      Number(reforma.valorCBS || 0).toFixed(2), Number(reforma.valorIBS || 0).toFixed(2), d.created_at
    ].map(csvCell).join(';'));

    if (d.xml_oficial) {
      if (d.xml_sha256 && sha256Hex(d.xml_oficial) !== d.xml_sha256) {
        throw new Error(`Integridade do XML não confirmada para documento ${d.id}.`);
      }
      const modTag = String(d.modelo || 'doc').replace(/[^a-zA-Z0-9_-]/g, '');
      entries.push({ name: `xmls_emitidos/${modTag}_s${d.serie}_n${d.numero}_${d.status}_${d.id}.xml`, data: d.xml_oficial });
    }
  }

  for (const ev of events) {
    const det = JSON.parse(ev.detalhes_json || '{}');
    if (det.xml) {
      entries.push({ name: `xmls_eventos/${ev.tipo_evento}_seq${ev.sequencial}_${ev.fiscal_document_id}.xml`, data: det.xml });
    }
  }
  for (const inut of inuts) {
    if (inut.xml_oficial) {
      entries.push({ name: `xmls_eventos/inutilizacao_m${inut.modelo}_s${inut.serie}_${inut.numero_inicial}_${inut.numero_final}.xml`, data: inut.xml_oficial });
    }
  }
  for (const mf of manifs) {
    if (mf.xml_oficial) {
      entries.push({ name: `xmls_eventos/manifesto_${mf.tipo_manifesto}_${mf.chave_acesso}.xml`, data: mf.xml_oficial });
    }
  }

  const xmlsRecebidos = (Array.isArray(state.fiscalXmlsRecebidos) ? state.fiscalXmlsRecebidos : [])
    .filter(x => !x.dataEmissao || String(x.dataEmissao).startsWith(comp));
  summary.xmlsRecebidos = xmlsRecebidos.length;
  xmlsRecebidos.forEach((xr, idx) => {
    const body = xr.xml || xr.xmlOriginal || JSON.stringify(xr, null, 2);
    const ext = (xr.xml || xr.xmlOriginal) ? 'xml' : 'json';
    const key = String(xr.chave || xr.numero || idx + 1).replace(/[^a-zA-Z0-9_-]/g, '');
    entries.push({ name: `xmls_recebidos/entrada_${key}.${ext}`, data: body });
  });

  const invLines = ['codigo;descricao;ncm;unidade;saldo_fisico;custo_medio_cmp;valor_total'];
  const pecas = Array.isArray(state.pecas) ? state.pecas : [];
  for (const p of pecas) {
    const qtd = Number(p.qtd ?? p.saldo ?? 0);
    const cmp = Number(p.custoMedio ?? p.custo ?? 0);
    const val = Number((qtd * cmp).toFixed(2));
    summary.valorInventarioEstoque = Number((summary.valorInventarioEstoque + val).toFixed(2));
    invLines.push([
      p.codigo || p.cod || p.id || '', p.nome || p.descricao || '', p.ncm || '',
      p.unidade || 'UN', qtd, cmp.toFixed(4), val.toFixed(2)
    ].map(csvCell).join(';'));
  }

  entries.push({ name: 'resumo_mensal_contador.csv', data: docLines.join('\n') });
  entries.push({ name: 'inventario_bloco_h.csv', data: invLines.join('\n') });
  summary.arquivosNoZip = entries.length + 1;
  entries.push({ name: 'resumo_fiscal.json', data: JSON.stringify(summary, null, 2) });

  return {
    filename: `pacote-contador-torqos-${comp}.zip`,
    buffer: buildZipBuffer(entries),
    summary
  };
}

module.exports = {
  buildZipBuffer,
  gerarPacoteContadorMensal
};
