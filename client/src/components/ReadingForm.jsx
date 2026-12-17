import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { SLOTS, todayLocal, validateReadingForm } from '../shared.js';
import Field from './Field.jsx';

const empty = () => ({ date: todayLocal(), slot: '', value: '' });

/**
 * Add a reading, or edit one when `editing` is set. Simple rules are checked in the browser first;
 * the server checks everything again, including one-per-slot and four-per-day, and its messages
 * are shown under the field they belong to.
 */
export default function ReadingForm({ editing, onSaved, onCancel }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setErrors({});
    setForm(editing ? { date: editing.date, slot: editing.slot, value: String(editing.value) } : empty());
  }, [editing]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const onSubmit = async (event) => {
    event.preventDefault();
    const localErrors = validateReadingForm(form);
    setErrors(localErrors);
    if (Object.keys(localErrors).length) return;

    setBusy(true);
    try {
      const body = { date: form.date, slot: form.slot, value: Number(form.value) };
      const saved = editing ? await api.updateReading(editing.id, body) : await api.createReading(body);
      if (!editing) setForm({ ...empty(), date: form.date });
      onSaved(saved, editing ? 'updated' : 'added');
    } catch (err) {
      setErrors(Object.keys(err.errors || {}).length ? err.errors : { form: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="card reading-form" onSubmit={onSubmit} noValidate aria-label={editing ? 'Edit reading' : 'Add a reading'}>
      <h2>{editing ? 'Edit reading' : 'Add a reading'}</h2>
      {errors.form && <p className="banner error-banner" role="alert">{errors.form}</p>}
      <Field id="date" label="Date" error={errors.date}>
        <input id="date" type="date" max={todayLocal()} value={form.date} onChange={set('date')}
          aria-invalid={Boolean(errors.date)} />
      </Field>
      <Field id="slot" label="Time slot" error={errors.slot}>
        <select id="slot" value={form.slot} onChange={set('slot')} aria-invalid={Boolean(errors.slot)}>
          <option value="">Choose a slot…</option>
          {SLOTS.map((s) => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>
      </Field>
      <Field id="value" label="Glucose (mg/dl)" error={errors.value} hint="A whole number from 40 to 600.">
        <input id="value" type="number" inputMode="numeric" placeholder="e.g. 112" value={form.value}
          onChange={set('value')} aria-invalid={Boolean(errors.value)} />
      </Field>
      <div className="actions">
        <button type="submit" className="primary" disabled={busy}>
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Add reading'}
        </button>
        {editing && (
          <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
        )}
      </div>
    </form>
  );
}
