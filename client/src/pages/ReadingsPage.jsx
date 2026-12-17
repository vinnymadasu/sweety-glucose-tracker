import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { formatDate } from '../shared.js';
import ReadingForm from '../components/ReadingForm.jsx';

const PAGE_SIZE = 10;

export default function ReadingsPage() {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [editing, setEditing] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async (target) => {
    try {
      setResult(await api.listReadings({ page: target, limit: PAGE_SIZE }));
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 3000);
    return () => clearTimeout(timer);
  }, [notice]);

  const onSaved = (reading, how) => {
    setEditing(null);
    setNotice(`${reading.slotLabel} reading of ${reading.value} mg/dl on ${formatDate(reading.date)} ${how}.`);
    load(page);
  };

  const onDelete = async (reading) => {
    await api.deleteReading(reading.id);
    setConfirmId(null);
    if (editing?.id === reading.id) setEditing(null);
    setNotice(`Reading of ${reading.value} mg/dl on ${formatDate(reading.date)} deleted.`);
    // Step back a page if this was the last row on it
    const lastOnPage = result.data.length === 1 && page > 1;
    if (lastOnPage) setPage(page - 1);
    else load(page);
  };

  const pagination = result?.pagination;

  return (
    <div className="page">
      <div className="page-head">
        <h1>Readings</h1>
        <p className="muted">Up to four readings a day: morning (fasting), after breakfast, after lunch and after dinner.</p>
      </div>
      {notice && <p className="banner success-banner" role="status">{notice}</p>}
      <div className="readings-layout">
        <ReadingForm editing={editing} onSaved={onSaved} onCancel={() => setEditing(null)} />
        <section className="card" aria-label="Your readings">
          <h2>Your readings</h2>
          {loadError && <p className="banner error-banner">{loadError}</p>}
          {result && result.data.length === 0 && (
            <div className="empty">
              <p className="empty-title">No readings yet</p>
              <p className="muted">Add your first reading with the form.</p>
            </div>
          )}
          {result && result.data.length > 0 && (
            <>
              <table className="readings-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Time slot</th>
                    <th className="num">mg/dl</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {result.data.map((r) => (
                    <tr key={r.id} className={editing?.id === r.id ? 'selected' : undefined}>
                      <td>{formatDate(r.date)}</td>
                      <td>{r.slotLabel}</td>
                      <td className="num strong">{r.value}</td>
                      <td className="row-actions">
                        {confirmId === r.id ? (
                          <>
                            <span className="muted small">Delete?</span>
                            <button type="button" className="danger small-button" onClick={() => onDelete(r)}>Yes</button>
                            <button type="button" className="secondary small-button" onClick={() => setConfirmId(null)}>No</button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="link-button" onClick={() => setEditing(r)}>Edit</button>
                            <button type="button" className="link-button danger-link" onClick={() => setConfirmId(r.id)}>Delete</button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="pager">
                <button type="button" className="secondary small-button" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  ‹ Previous
                </button>
                <span className="muted small">
                  Page {pagination.page} of {pagination.totalPages} · {pagination.total} readings
                </span>
                <button type="button" className="secondary small-button" disabled={page >= pagination.totalPages}
                  onClick={() => setPage(page + 1)}>
                  Next ›
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
