import StatusBadge from './StatusBadge.jsx';
import { STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';

export default function ApplicationList({ items, onEdit, onDelete, onStatusChange }) {
  if (!items.length) {
    return (
      <div className="empty">
        <p>No applications match these filters.</p>
        <p className="muted">Add one with the “+ New application” button.</p>
      </div>
    );
  }

  return (
    <ul className="app-list">
      {items.map((a) => (
        <li key={a._id} className="app-card">
          <div className="app-main">
            <div className="app-title">
              <h3>{a.role}</h3>
              <StatusBadge status={a.status} />
            </div>
            <p className="app-company">
              {a.jobUrl ? <a href={a.jobUrl} target="_blank" rel="noreferrer">{a.company} ↗</a> : a.company}
              {a.location && <span className="muted"> · {a.location}</span>}
              {a.salary && <span className="muted"> · {a.salary}</span>}
            </p>
            <p className="app-meta muted">
              {/* A wishlist item has not been applied to yet, so show when it was saved instead. */}
              {a.status === 'wishlist' ? `Saved ${formatDate(a.createdAt)}` : `Applied ${formatDate(a.appliedDate)}`}
              {a.followUpDate && <> · Follow up {formatDate(a.followUpDate)}</>}
            </p>
            {a.notes && <p className="app-notes">{a.notes}</p>}
          </div>
          <div className="app-actions">
            <select
              aria-label={`Change status for ${a.company}`}
              value={a.status}
              onChange={(e) => onStatusChange(a, e.target.value)}
            >
              {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <button className="btn btn-ghost" onClick={() => onEdit(a)}>Edit</button>
            <button className="btn btn-danger" onClick={() => onDelete(a)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
