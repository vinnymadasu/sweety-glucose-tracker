import { formatRange } from '../shared.js';

/** Highest, lowest, average and count for one report, or a friendly empty state. */
export default function ReportCard({ report, emptyHint }) {
  const empty = report.count === 0;
  return (
    <section className="card report-card" aria-label={`${report.title} report`}>
      <div className="report-head stacked">
        <h2>{report.title}</h2>
        <p className="range">{formatRange(report.from, report.to)}</p>
        <p className="muted small">{report.subtitle}</p>
      </div>
      {empty ? (
        <div className="empty">
          <p className="empty-title">No readings in this period</p>
          <p className="muted small">{emptyHint}</p>
        </div>
      ) : (
        <>
          <dl className="stats">
            <div>
              <dt>Highest</dt>
              <dd>{report.highest}<span> mg/dl</span></dd>
            </div>
            <div>
              <dt>Lowest</dt>
              <dd>{report.lowest}<span> mg/dl</span></dd>
            </div>
            <div>
              <dt>Average</dt>
              <dd>{report.average.toFixed(1)}<span> mg/dl</span></dd>
            </div>
            <div>
              <dt>Readings</dt>
              <dd>{report.count}</dd>
            </div>
          </dl>
          {report.readings && (
            <ul className="day-list">
              {report.readings.map((r) => (
                <li key={r.id}>
                  <span>{r.slotLabel}</span>
                  <strong>{r.value} mg/dl</strong>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
