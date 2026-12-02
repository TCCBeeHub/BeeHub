import { calculateTccProgress } from "./tcc-progress";

export function TccProgress({ tcc }) {
  const { completedFields, totalFields, percentage } = calculateTccProgress(tcc);

  return (
    <div className="tcc-progress">
      <div className="tcc-progress-heading">
        <strong>Progresso do TCC</strong>
        <span>{percentage}%</span>
      </div>
      <div
        className="tcc-progress-track"
        role="progressbar"
        aria-label="Progresso do TCC"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
      >
        <div className="tcc-progress-fill" style={{ width: `${percentage}%` }} />
      </div>
      <small>
        {completedFields} de {totalFields} campos preenchidos. Os links precisam ser URLs válidas.
      </small>
    </div>
  );
}
