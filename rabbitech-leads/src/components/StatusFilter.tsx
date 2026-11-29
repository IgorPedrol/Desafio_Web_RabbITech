import { STATUS, type StatusLead } from '../types/lead';

interface StatusFilterProps {
  value: StatusLead | undefined;
  onChange: (status: StatusLead | undefined) => void;
}

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <label className="filter">
      Status
      <select
        value={value ?? ''}
        onChange={(event) =>
          onChange(STATUS.find((status) => status === event.target.value))
        }
      >
        <option value="">Todos</option>
        {STATUS.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>
    </label>
  );
}