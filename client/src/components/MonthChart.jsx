import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { SLOTS, formatDate } from '../shared.js';

const COLORS = {
  morning_fasting: '#2563eb',
  after_breakfast: '#d97706',
  after_lunch: '#16a34a',
  after_dinner: '#9333ea',
};

/** One row per day of the month up to the selected date, one column per slot (missing readings stay empty). */
function toRows(readings, from, to) {
  const byDate = new Map();
  for (const r of readings) {
    if (!byDate.has(r.date)) byDate.set(r.date, {});
    byDate.get(r.date)[r.slot] = r.value;
  }
  const rows = [];
  const lastDay = Number(to.slice(8, 10));
  for (let day = 1; day <= lastDay; day += 1) {
    const date = `${from.slice(0, 8)}${String(day).padStart(2, '0')}`;
    rows.push({ date, day, ...byDate.get(date) });
  }
  return rows;
}

const monthName = (iso) =>
  new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, 1)),
  );

export default function MonthChart({ readings, from, to }) {
  const rows = toRows(readings, from, to);
  return (
    <section className="card chart-card" aria-label="Readings chart">
      <div className="report-head">
        <h2>Readings in {monthName(from)}</h2>
        <p className="muted small">mg/dl by day, {formatDate(from, { year: false })} – {formatDate(to)}</p>
      </div>
      {readings.length === 0 ? (
        <div className="empty">
          <p className="empty-title">Nothing to chart yet</p>
          <p className="muted small">Readings you add this month will appear here.</p>
        </div>
      ) : (
        <div className="chart">
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={rows} margin={{ top: 8, right: 16, bottom: 4, left: -8 }}>
              <CartesianGrid stroke="#eef0f4" vertical={false} />
              <XAxis dataKey="day" tickLine={false} axisLine={{ stroke: '#d6d9e0' }} tick={{ fontSize: 12, fill: '#6b7280' }} />
              <YAxis domain={[0, 'auto']} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
              <Tooltip
                labelFormatter={(_day, payload) => (payload?.[0] ? formatDate(payload[0].payload.date) : '')}
                formatter={(value, name) => [`${value} mg/dl`, name]}
              />
              {SLOTS.map((s) => (
                <Line key={s.key} type="linear" dataKey={s.key} name={s.label} stroke={COLORS[s.key]}
                  strokeWidth={2} dot={{ r: 3 }} connectNulls isAnimationActive={false} />
              ))}
            </LineChart>
          </ResponsiveContainer>
          <ul className="legend" aria-label="Legend">
            {SLOTS.map((s) => (
              <li key={s.key}><span className="dot" style={{ background: COLORS[s.key] }} />{s.label}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
