import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { STATUS, countLeads, createLead, listLeads } from './leads.js';

const PORT = Number(process.env.PORT ?? 3001);
/** Fração das requisições que falha de propósito (0 a 1). */
const FAIL_RATE = Number(process.env.FAIL_RATE ?? 0.1);
/** Faixa de latência artificial, em milissegundos. */
const MIN_DELAY = Number(process.env.MIN_DELAY ?? 300);
const MAX_DELAY = Number(process.env.MAX_DELAY ?? 800);

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 10;
const MAX_BODY_BYTES = 100 * 1024;

const salesCsv = readFileSync(fileURLToPath(new URL('../data/vendas_brutas.csv', import.meta.url)));

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function sendError(res, statusCode, code, message) {
  sendJson(res, statusCode, { error: { code, message } });
}

function applyCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];

    function collect(chunk) {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        chunks.length = 0;
        req.off('data', collect);
        req.resume();
        reject(Object.assign(new Error('payload'), { code: 'PAYLOAD_TOO_LARGE' }));
        return;
      }
      chunks.push(chunk);
    }

    req.on('data', collect);
    req.once('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.once('error', reject);
  });
}

function parsePagination(params) {
  const rawPage = Number(params.get('page'));
  const rawLimit = Number(params.get('limit'));

  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, MAX_LIMIT) : DEFAULT_LIMIT;

  return { page, limit };
}

async function handle(req, res, url) {
  const rota = `${req.method} ${url.pathname}`;

  if (rota === 'GET /health') {
    return sendJson(res, 200, { data: { status: 'ok', leads: countLeads() } });
  }

  if (rota === 'GET /leads') {
    const status = url.searchParams.get('status');
    if (status !== null && !STATUS.includes(status)) {
      return sendError(
        res,
        400,
        'INVALID_INPUT',
        `Status inválido. Use um destes: ${STATUS.join(', ')}.`,
      );
    }

    const { page, limit } = parsePagination(url.searchParams);
    return sendJson(res, 200, { data: listLeads({ page, limit, status }) });
  }

  if (rota === 'POST /leads') {
    let raw;
    try {
      raw = await readBody(req);
    } catch (error) {
      if (error?.code === 'PAYLOAD_TOO_LARGE') {
        res.setHeader('Connection', 'close');
        return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'O corpo da requisição é grande demais.');
      }
      return sendError(res, 400, 'INVALID_JSON', 'Não foi possível ler o corpo da requisição.');
    }

    let body;
    try {
      body = JSON.parse(raw || 'null');
    } catch {
      return sendError(res, 400, 'INVALID_JSON', 'O corpo da requisição não é um JSON válido.');
    }

    const { erro, lead } = createLead(body);
    if (erro) {
      return sendError(res, 400, 'INVALID_INPUT', erro);
    }
    return sendJson(res, 201, { data: lead });
  }

  if (rota === 'GET /sales.csv') {
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Length': salesCsv.length,
      'Content-Disposition': 'inline; filename="vendas_brutas.csv"',
      'Cache-Control': 'no-store',
    });
    return res.end(salesCsv);
  }

  return sendError(res, 404, 'NOT_FOUND', 'Rota não encontrada.');
}

const server = createServer(async (req, res) => {
  applyCors(res);

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

  // O /health e a exportação de vendas não sofrem latência nem falha:
  // servem para o candidato saber que a API está no ar.
  const instavel = url.pathname !== '/health' && url.pathname !== '/sales.csv';

  if (instavel) {
    await sleep(MIN_DELAY + Math.random() * Math.max(0, MAX_DELAY - MIN_DELAY));

    if (Math.random() < FAIL_RATE) {
      return sendError(
        res,
        500,
        'INTERNAL_ERROR',
        'Falha temporária no servidor. Tente novamente.',
      );
    }
  }

  try {
    await handle(req, res, url);
  } catch (error) {
    console.error('erro inesperado', error);
    if (!res.headersSent) {
      sendError(res, 500, 'INTERNAL_ERROR', 'Falha temporária no servidor. Tente novamente.');
    }
  }
});

server.listen(PORT, () => {
  console.log(`RabbITech API em http://localhost:${PORT}`);
  console.log(`  GET  /leads?page=1&limit=10&status=Novo`);
  console.log(`  POST /leads`);
  console.log(`  GET  /sales.csv`);
  console.log(`  GET  /health`);
  console.log(
    `  latência ${MIN_DELAY}-${MAX_DELAY}ms · falha proposital em ${Math.round(FAIL_RATE * 100)}% das chamadas`,
  );
});
