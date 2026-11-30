import { useState } from 'react';
import { ErrorMessage } from './components/ErrorMessage';
import { LeadForm } from './components/LeadForm';
import { LeadsTable } from './components/LeadsTable';
import { Pagination } from './components/Pagination';
import { StatusFilter } from './components/StatusFilter';
import { useLeads } from './hooks/useLeads';
import { createLead } from './services/leadsApi';
import type { NovoLead, StatusLead } from './types/lead';
import './App.css';

export default function App() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<StatusLead | undefined>(undefined);
  const { data, isLoading, error, retry } = useLeads(page, status);

  function handleStatusChange(next: StatusLead | undefined) {
    setStatus(next);
    setPage(1);
  }

  async function handleCreate(lead: NovoLead) {
    await createLead(lead); // se falhar, lança e o formulário mostra o erro
    setStatus(undefined); // opcional (Ajuste 2): apague esta linha se não o aplicou
    setPage(1);
    retry();
  }

  return (
    <>
      <header className="app-header">RabbITech · Gestão de clientes</header>

      <main className="container">
        <h1>Leads</h1>

        <LeadForm onSubmit={handleCreate} />

        <div className="toolbar">
          <h2>Lista</h2>
          <StatusFilter value={status} onChange={handleStatusChange} />
        </div>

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
    </>
  );
}