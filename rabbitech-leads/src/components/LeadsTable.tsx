import type { Lead } from '../types/lead';

interface LeadsTableProps {
  leads: Lead[];
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR');

export function LeadsTable({ leads }: LeadsTableProps) {
  if (leads.length === 0) {
    return <p className="empty">Nenhum lead encontrado.</p>;
  }

  return (
    <table className="leads-table">
      <thead>
        <tr>
          <th>Nome</th>
          <th>E-mail</th>
          <th>Telefone</th>
          <th>Origem</th>
          <th>Status</th>
          <th>Criado em</th>
        </tr>
      </thead>
      <tbody>
        {leads.map((lead) => (
          <tr key={lead.id}>
            <td>{lead.nome}</td>
            <td>{lead.email}</td>
            <td>{lead.telefone}</td>
            <td>{lead.origem}</td>
            <td>
              <span className="badge" data-status={lead.status}>
                {lead.status}
              </span>
            </td>
            <td>{dateFormatter.format(new Date(lead.criadoEm))}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}