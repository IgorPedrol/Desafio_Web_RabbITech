import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const seedPath = fileURLToPath(new URL('../data/leads.json', import.meta.url));

/** @typedef {{id:string,nome:string,email:string,telefone:string,origem:string,status:string,criadoEm:string}} Lead */

/** @type {Lead[]} */
const leads = JSON.parse(readFileSync(seedPath, 'utf8'));

export const ORIGENS = ['Site', 'Indicação', 'Evento'];
export const STATUS = ['Novo', 'Em contato', 'Convertido'];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

let sequence = leads.length;

/** Lista paginada, opcionalmente filtrada por status, mais recentes primeiro. */
export function listLeads({ page, limit, status }) {
  const filtrados = status ? leads.filter((lead) => lead.status === status) : leads;
  const ordenados = [...filtrados].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));

  const total = ordenados.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const inicio = (page - 1) * limit;

  return {
    items: ordenados.slice(inicio, inicio + limit),
    page,
    limit,
    total,
    totalPages,
  };
}

/**
 * Valida o corpo de um POST /leads.
 * Devolve { erro } com mensagem em português, ou { lead } pronto para gravar.
 */
export function createLead(body) {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { erro: 'O corpo da requisição deve ser um objeto JSON.' };
  }

  const nome = typeof body.nome === 'string' ? body.nome.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const telefone = typeof body.telefone === 'string' ? body.telefone.trim() : '';
  const origem = typeof body.origem === 'string' ? body.origem : '';
  const status = typeof body.status === 'string' && body.status ? body.status : 'Novo';

  if (!nome) return { erro: 'Informe o nome do lead.' };
  if (nome.length > 120) return { erro: 'O nome deve ter no máximo 120 caracteres.' };
  if (!email) return { erro: 'Informe o e-mail do lead.' };
  if (!EMAIL_RE.test(email)) return { erro: 'Informe um e-mail válido.' };
  if (!telefone) return { erro: 'Informe o telefone do lead.' };
  if (!ORIGENS.includes(origem)) {
    return { erro: `Origem inválida. Use uma destas: ${ORIGENS.join(', ')}.` };
  }
  if (!STATUS.includes(status)) {
    return { erro: `Status inválido. Use um destes: ${STATUS.join(', ')}.` };
  }
  if (leads.some((lead) => lead.email.toLowerCase() === email.toLowerCase())) {
    return { erro: 'Já existe um lead cadastrado com este e-mail.' };
  }

  sequence += 1;
  const lead = {
    id: `lead_${String(sequence).padStart(3, '0')}`,
    nome,
    email: email.toLowerCase(),
    telefone,
    origem,
    status,
    criadoEm: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
  };

  leads.push(lead);
  return { lead };
}

export function countLeads() {
  return leads.length;
}
