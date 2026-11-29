import { useState } from 'react';
import { ErrorMessage } from './components/ErrorMessage';
import { LeadsTable } from './components/LeadsTable';
import { Pagination } from './components/Pagination';
import { StatusFilter } from './components/StatusFilter';
import { useLeads } from './hooks/useLeads';
import type { StatusLead } from './types/lead';
import './App.css';

export default function App() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<StatusLead | undefined>(undefined);
  const { data, isLoading, error, retry } = useLeads(page, status);

  // Os dois set... no mesmo handler: o React agrupa e faz uma só renderização.
  function handleStatusChange(next: StatusLead | undefined) {
    setStatus(next);
    setPage(1);
  }

  return (
    <main className="container">
      <header className="toolbar">
        <h1>Leads</h1>
        <StatusFilter value={status} onChange={handleStatusChange} />
      </header>

      {error && <ErrorMessage message={error.message} onRetry={retry} />}

      {!error && !data && (
        <p className="loading" role="status">
          Carregando leads...
        </p>
      )}

      {data && (
        <section aria-busy={isLoading}>
          <p className="summary" role="status">
            {data.total} {data.total === 1 ? 'lead' : 'leads'}
            {isLoading && ' · Atualizando...'}
          </p>
          <div className={isLoading ? 'table-wrapper is-loading' : 'table-wrapper'}>
            <LeadsTable leads={data.items} />
          </div>
          <Pagination
            page={page}
            totalPages={data.totalPages}
            disabled={isLoading}
            onPageChange={setPage}
          />
        </section>
      )}
    </main>
  );
}