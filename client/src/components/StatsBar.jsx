import { STATUSES } from '../utils/constants.js';
import { formatDate } from '../utils/format.js';

export default function StatsBar({ stats, activeStatus, onSelectStatus }) {
  if (!stats) return null;
  return (
    <section className="stats">
      <div className="stat-cards">
        <button
          className={`stat-card ${!activeStatus ? 'active' : ''}`}
          onClick={() => onSelectStatus('')}
        >
          <span className="stat-value">{stats.total}</span>
          <span className="stat-label">Total</span>
        </button>
        {STATUSES.map((s) => (
          <button
            key={s.value}
            className={`stat-card stat-${s.value} ${activeStatus === s.value ? 'active' : ''}`}
            onClick={() => onSelectStatus(activeStatus === s.value ? '' : s.value)}
          >
            <span className="stat-value">{stats.byStatus[s.value]}</span>
            <span className="stat-label">{s.label}</span>
          </button>
        ))}
        <div className="stat-card stat-static" title="Share of submitted applications that reached interview, offer or rejection">
          <span className="stat-value">{stats.responseRate}%</span>
          <span className="stat-label">Response rate</span>
        </div>
      </div>

      {stats.upcomingFollowUps.length > 0 && (
        <div className="followups">
          <strong>⏰ Upcoming follow-ups:</strong>
          {stats.upcomingFollowUps.map((a) => (
            <span key={a._id} className="followup-chip">
              {a.company} · {formatDate(a.followUpDate)}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
