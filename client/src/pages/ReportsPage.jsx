import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatDate, todayLocal } from '../shared.js';
import ReportCard from '../components/ReportCard.jsx';
import MonthChart from '../components/MonthChart.jsx';

export default function ReportsPage() {
  const [date, setDate] = useState(todayLocal());
  const [reports, setReports] = useState(null);
  const [monthReadings, setMonthReadings] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    setError('');
    Promise.all([api.reports(date), api.listReadings({ from: `${date.slice(0, 8)}01`, to: date, limit: 200 })])
      .then(([r, list]) => {
        if (cancelled) return;
        setReports(r);
        setMonthReadings(list.data);
      })
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [date]);

  return (
    <div className="page">
      <div className="page-head with-control">
        <div>
          <h1>Reports</h1>
          <p className="muted">Highest, lowest and average reading for the day, the month so far and last month.</p>
        </div>
        <label className="date-picker">
          <span>Selected date</span>
          <input type="date" value={date} max={todayLocal()} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {error && <p className="banner error-banner" role="alert">{error}</p>}
      {reports && (
        <>
          <div className="report-grid">
            <ReportCard report={reports.daily} emptyHint={`Nothing recorded on ${formatDate(reports.daily.from)}.`} />
            <ReportCard report={reports.monthToDate} emptyHint="Nothing recorded so far this month." />
            <ReportCard report={reports.monthly} emptyHint="Nothing recorded last month." />
          </div>
          <MonthChart readings={monthReadings} from={reports.monthToDate.from} to={reports.monthToDate.to} />
        </>
      )}
    </div>
  );
}
