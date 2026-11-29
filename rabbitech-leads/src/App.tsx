import { useState } from 'react';
import { ErrorMessage } from './components/ErrorMessage';
import { LeadsTable } from './components/LeadsTable';
import { Pagination } from './components/Pagination';
import { useLeads } from './hooks/useLeads';
import './App.css';

export default function App() {
  const [page, setPage] = useState(1);
  const { data, isLoading, error, retry } = useLeads(page, undefined);

  return (
    <main className="container">
      <h1>Leads</h1>

      {error && <ErrorMessage message={error.message} onRetry={retry} />}

      {!error && !data && (
        <p className="loading" role="status">
          Carregando leads...
        </p>
      )}

      {data && (
        <section aria-busy={isLoading}>
          <p className="summary" role="status">
            {data.total} leads{isLoading && ' · Atualizando...'}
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