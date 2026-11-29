export const ORIGENS = ['Site', 'Indicação', 'Evento'] as const;
export const STATUS = ['Novo', 'Em contato', 'Convertido'] as const;

export type Origem = (typeof ORIGENS)[number];
export type StatusLead = (typeof STATUS)[number];

export interface Lead {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  origem: Origem;
  status: StatusLead;
  criadoEm: string;
}

export interface LeadsPage {
  items: Lead[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface NovoLead {
  nome: string;
  email: string;
  telefone: string;
  origem: Origem;
}