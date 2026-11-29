import { useCallback, useEffect, useState } from 'react';
import { ApiError, listLeads } from '../services/leadsApi';
import type { LeadsPage, StatusLead } from '../types/lead';

interface State {
  key: string; // identifica a consulta a que este resultado pertence
  data: LeadsPage | null;
  error: ApiError | null;
}

function toApiError(err: unknown): ApiError {
  return err instanceof ApiError
    ? err
    : new ApiError('Erro inesperado. Tente novamente.', 0, 'UNKNOWN');
}

export function useLeads(page: number, status: StatusLead | undefined) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<State>({ key: '', data: null, error: null });

  const requestKey = `${page}|${status ?? ''}|${attempt}`;

  useEffect(() => {
    const controller = new AbortController();

    listLeads({ page, status }, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, data, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, data: null, error: toApiError(err) });
      });

    return () => controller.abort();
  }, [page, status, requestKey]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  // Derivado: carregando = o último resultado guardado não é da consulta atual.
  const isLoading = state.key !== requestKey;

  return {
    data: state.data,
    isLoading,
    error: isLoading ? null : state.error,
    retry,
  };
}