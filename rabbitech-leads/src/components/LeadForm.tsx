import { useState, type ChangeEvent, type FormEvent } from 'react';
import { ORIGENS, type NovoLead } from '../types/lead';
import { formatTelefone } from '../utils/formatTelefone';
import {
  validateLead,
  type FormErrors,
  type FormValues,
} from '../utils/validateLead';
import { ErrorMessage } from './ErrorMessage';
import { FormField } from './FormField';

interface LeadFormProps {
  onSubmit: (lead: NovoLead) => Promise<void>;
}

const INITIAL_VALUES: FormValues = { nome: '', email: '', telefone: '', origem: '' };

// Transformações aplicadas ao valor digitado, por campo.
const FORMATTERS: Partial<Record<keyof FormValues, (value: string) => string>> = {
  telefone: formatTelefone,
};

export function LeadForm({ onSubmit }: LeadFormProps) {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(field: keyof FormValues) {
    return (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const raw = event.target.value;
      const value = FORMATTERS[field]?.(raw) ?? raw; // aplica a máscara, se houver
      setValues((current) => ({ ...current, [field]: value }));
      setErrors((current) => ({ ...current, [field]: undefined }));
      setServerError(null); // a mensagem do servidor ficou desatualizada
      setSuccess(false);
    };
  }

  // Props comuns a todos os campos: valor, mudança e atributos de acessibilidade.
  function fieldProps(field: keyof FormValues) {
    const error = errors[field];
    return {
      id: `lead-${field}`,
      value: values[field],
      onChange: handleChange(field),
      'aria-invalid': error ? true : undefined,
      'aria-describedby': error ? `lead-${field}-error` : undefined,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const { errors: validationErrors, lead } = validateLead(values);
    setErrors(validationErrors);
    if (!lead) return; // inválido: nem chama a API

    setServerError(null);
    setSuccess(false);
    setIsSubmitting(true);
    try {
      await onSubmit(lead);
      setValues(INITIAL_VALUES); // só limpa em caso de sucesso
      setSuccess(true);
    } catch (err) {
      // Os valores digitados ficam intactos.
      setServerError(
        err instanceof Error ? err.message : 'Erro inesperado. Tente novamente.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="lead-form" onSubmit={handleSubmit} noValidate>
      <h2>Novo lead</h2>

      <fieldset disabled={isSubmitting}>
        <FormField id="lead-nome" label="Nome" error={errors.nome}>
          <input type="text" autoComplete="off" {...fieldProps('nome')} />
        </FormField>

        <FormField id="lead-email" label="E-mail" error={errors.email}>
          <input type="email" autoComplete="off" {...fieldProps('email')} />
        </FormField>

        <FormField id="lead-telefone" label="Telefone" error={errors.telefone}>
          <input
            type="tel"
            inputMode="tel"
            maxLength={15}
            autoComplete="off"
            placeholder="(11) 91234-5678"
            {...fieldProps('telefone')}
          />
        </FormField>

        <FormField id="lead-origem" label="Origem" error={errors.origem}>
          <select {...fieldProps('origem')}>
            <option value="">Selecione...</option>
            {ORIGENS.map((origem) => (
              <option key={origem} value={origem}>
                {origem}
              </option>
            ))}
          </select>
        </FormField>

        <button type="submit">
          {isSubmitting ? 'Salvando...' : 'Cadastrar lead'}
        </button>
      </fieldset>

      {serverError && <ErrorMessage message={serverError} />}
      {success && (
        <p className="success" role="status">
          Lead cadastrado com sucesso.
        </p>
      )}
    </form>
  );
}