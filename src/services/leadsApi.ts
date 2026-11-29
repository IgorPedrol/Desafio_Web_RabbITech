import type { Lead, LeadsPage, NovoLead, StatusLead } from '../types/lead';

const API_URL = 'http://localhost:3001';

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch (err) {
    // Requisição cancelada de propósito: repassa, não é um erro de rede.
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique se a API está no ar.',
      0,
      'NETWORK_ERROR',
    );
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // corpo vazio ou não-JSON: tratado abaixo
  }

  if (!response.ok) {
    const apiError = (body as { error?: { code?: string; message?: string } } | null)?.error;
    throw new ApiError(
      apiError?.message ?? `Erro inesperado (HTTP ${response.status}).`,
      response.status,
      apiError?.code ?? 'UNKNOWN',
    );
  }

  return (body as { data: T }).data;
}

interface ListLeadsParams {
  page: number;
  limit?: number;
  status?: StatusLead; // ausente = todos
}

export function listLeads(
  { page, limit = 10, status }: ListLeadsParams,
  signal?: AbortSignal,
): Promise<LeadsPage> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (status) params.set('status', status);
  return request<LeadsPage>(`/leads?${params}`, { signal });
}

export function createLead(lead: NovoLead): Promise<Lead> {
  return request<Lead>('/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lead),
  });
}