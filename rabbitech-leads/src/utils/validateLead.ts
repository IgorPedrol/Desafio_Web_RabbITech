import { ORIGENS, type NovoLead } from '../types/lead';


export interface FormValues {
  nome: string;
  email: string;
  telefone: string;
  origem: string;
}

export type FormErrors = Partial<Record<keyof FormValues, string>>;

// Mesmo regex do servidor
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NOME_MAX = 120;

export function validateLead(values: FormValues): {
  errors: FormErrors;
  lead: NovoLead | null;
} {
  const nome = values.nome.trim();
  const email = values.email.trim();
  const telefone = values.telefone.trim();
  const origem = ORIGENS.find((o) => o === values.origem);

  const errors: FormErrors = {};

  if (!nome) errors.nome = 'Informe o nome.';
  else if (nome.length > NOME_MAX) {
    errors.nome = `O nome deve ter no máximo ${NOME_MAX} caracteres.`;
  }

  if (!email) errors.email = 'Informe o e-mail.';
  else if (!EMAIL_RE.test(email)) errors.email = 'Informe um e-mail válido.';

  if (!telefone) errors.telefone = 'Informe o telefone.';

  if (!origem) errors.origem = 'Selecione a origem.';


  if (Object.keys(errors).length > 0 || !origem) {
    return { errors, lead: null };
  }

  return { errors, lead: { nome, email, telefone, origem } };
}