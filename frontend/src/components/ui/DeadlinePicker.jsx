import { useMemo, useState } from 'react';
import { LayoutGroup, motion } from 'motion/react';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const TIME_SLOTS = [
  { label: '9:00 AM', unavailable: false },
  { label: '9:30 AM', unavailable: false },
  { label: '10:00 AM', unavailable: false },
  { label: '10:30 AM', unavailable: false },
  { label: '11:00 AM', unavailable: false },
  { label: '11:30 AM', unavailable: true },
  { label: '12:00 PM', unavailable: false },
  { label: '12:30 PM', unavailable: false },
  { label: '1:00 PM', unavailable: false },
  { label: '2:00 PM', unavailable: true },
  { label: '2:30 PM', unavailable: false },
  { label: '3:00 PM', unavailable: false },
];

function toIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIso(str) {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function formatShort(d) {
  if (!d) return 'Select date';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Combined animated Deadline Picker:
 * 1) Dark/Light Calendar Date Range Picker (start -> target deadline + milestone alerts)
 * 2) Glowing spring-animated Time Selection Grid with live layoutId sliding pill
 */
export default function DeadlinePicker({ value, onChange }) {
  const today = useMemo(() => {
    const t = new Date();
    return new Date(t.getFullYear(), t.getMonth(), t.getDate());
  }, []);

  const initialEnd = parseIso(value);
  const [viewYear, setViewYear] = useState((initialEnd || today).getFullYear());
  const [viewMonth, setViewMonth] = useState((initialEnd || today).getMonth());
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(initialEnd);
  const [hoverDate, setHoverDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState('10:00 AM');
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [confirmed, setConfirmed] = useState(false);

  // Build Monday-first calendar grid
  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth, 1);
    const startWeekday = (first.getDay() + 6) % 7; // Mon = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const list = [];
    for (let i = startWeekday - 1; i >= 0; i--) {
      list.push({ date: new Date(viewYear, viewMonth - 1, prevMonthDays - i), outside: true });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      list.push({ date: new Date(viewYear, viewMonth, day), outside: false });
    }
    while (list.length < 42) {
      const nextDay = list.length - (startWeekday + daysInMonth) + 1;
      list.push({ date: new Date(viewYear, viewMonth + 1, nextDay), outside: true });
    }
    return list;
  }, [viewYear, viewMonth]);

  // Quick 7-day strip anchored at selected deadline (or today)
  const quickDays = useMemo(() => {
    const anchor = startDate || today;
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(anchor);
      d.setDate(anchor.getDate() + i);
      return d;
    });
  }, [startDate, today]);

  function changeMonth(delta) {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  }

  function handleDayClick(d) {
    setConfirmed(false);
    const iso = toIsoDate(d);
    if (!startDate || (startDate && endDate)) {
      setStartDate(d);
      setEndDate(null);
      return;
    }
    if (d < startDate) {
      setEndDate(startDate);
      setStartDate(d);
      onChange?.(toIsoDate(startDate));
    } else {
      setEndDate(d);
      onChange?.(iso);
    }
  }

  const activeEnd = endDate || hoverDate;

  const isSameDay = (a, b) =>
    a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  const isInRange = (d) => {
    if (!startDate || !activeEnd) return false;
    const min = startDate < activeEnd ? startDate : activeEnd;
    const max = startDate < activeEnd ? activeEnd : startDate;
    return d > min && d < max;
  };

  function handleConfirm() {
    const target = endDate || startDate;
    if (target) {
      onChange?.(toIsoDate(target));
      setConfirmed(true);
    }
  }

  return (
    <LayoutGroup id="br-deadline-picker">
    <div className="br-dl-stack">
      {/* Part 1: Interactive Calendar Date Range Card */}
      <div className="br-dl-card">
        <div className="br-dl-header">
          <div>
            <h4>Target Deadline</h4>
            <p className="muted">Pick your project start and launch date.</p>
          </div>
          <label className="br-dl-switch" title="Milestone alerts">
            <input
              type="checkbox"
              checked={alertsEnabled}
              onChange={(e) => setAlertsEnabled(e.target.checked)}
            />
            <span className="br-dl-slider" />
          </label>
        </div>

        <div className="br-dl-month-bar">
          <button
            type="button"
            className="br-dl-nav-btn"
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
          >
            ‹
          </button>
          <strong>
            {MONTH_NAMES[viewMonth]} {viewYear}
          </strong>
          <button
            type="button"
            className="br-dl-nav-btn"
            onClick={() => changeMonth(1)}
            aria-label="Next month"
          >
            ›
          </button>
        </div>

        <div className="br-dl-weekdays">
          {WEEKDAYS.map((wd) => (
            <span key={wd}>{wd}</span>
          ))}
        </div>

        <div
          className="br-dl-grid"
          onMouseLeave={() => setHoverDate(null)}
        >
          {cells.map(({ date, outside }, idx) => {
            const isStart = isSameDay(date, startDate);
            const isEnd = isSameDay(date, endDate);
            const inRange = isInRange(date);

            return (
              <button
                key={idx}
                type="button"
                className={`br-dl-day ${outside ? 'is-outside' : ''} ${
                  isStart || isEnd ? 'is-edge' : ''
                } ${inRange ? 'is-in-range' : ''}`}
                onClick={() => handleDayClick(date)}
                onMouseEnter={() => {
                  if (startDate && !endDate) setHoverDate(date);
                }}
              >
                {(isStart || isEnd) && (
                  <motion.span
                    layoutId={isStart ? 'dl-start-pill' : 'dl-end-pill'}
                    className="br-dl-edge-pill"
                    transition={{ type: 'spring', stiffness: 280, damping: 26, mass: 0.7 }}
                  />
                )}
                <span className="br-dl-day-num">{date.getDate()}</span>
              </button>
            );
          })}
        </div>

        <div className="br-dl-summary-row">
          <div className="br-dl-field-box">
            <small>Start date</small>
            <strong>{formatShort(startDate)}</strong>
          </div>
          <div className="br-dl-field-box">
            <small>Deadline</small>
            <strong>{formatShort(endDate)}</strong>
          </div>
        </div>
      </div>

      {/* Part 2: Animated Glowing Time Selection Grid */}
      <div className="br-dl-card">
        <div className="br-dl-header" style={{ marginBottom: 10 }}>
          <div>
            <h4>Handover Time</h4>
            <p className="muted">Choose a preferred review / sign-off slot.</p>
          </div>
        </div>

        {/* 7-day quick selector strip */}
        <div className="br-time-days">
          {quickDays.map((d) => {
            const selected = isSameDay(d, endDate || startDate);
            return (
              <button
                key={toIsoDate(d)}
                type="button"
                className={`br-time-day ${selected ? 'active' : ''}`}
                onClick={() => {
                  setEndDate(d);
                  onChange?.(toIsoDate(d));
                  setConfirmed(false);
                }}
              >
                {selected && (
                  <motion.span
                    layoutId="br-time-day-glow"
                    className="br-time-day-glow"
                    transition={{ type: 'spring', stiffness: 280, damping: 24, mass: 0.65 }}
                  />
                )}
                <span className="br-td-label">
                  {d.toLocaleDateString('en-US', { weekday: 'short' })}
                </span>
                <strong className="br-td-num">{d.getDate()}</strong>
              </button>
            );
          })}
        </div>

        {/* 3x4 glowing sliding time slot grid */}
        <div className="br-time-grid">
          {TIME_SLOTS.map((slot) => {
            const isSelected = selectedTime === slot.label;
            return (
              <button
                key={slot.label}
                type="button"
                disabled={slot.unavailable}
                className={`br-time-slot ${isSelected ? 'active' : ''} ${
                  slot.unavailable ? 'is-disabled' : ''
                }`}
                onClick={() => {
                  setSelectedTime(slot.label);
                  setConfirmed(false);
                }}
              >
                {isSelected && (
                  <motion.span
                    layoutId="br-time-slot-glow"
                    className="br-time-slot-glow"
                    transition={{ type: 'spring', stiffness: 260, damping: 24, mass: 0.7 }}
                  />
                )}
                <span className="br-time-slot-text">{slot.label}</span>
              </button>
            );
          })}
        </div>

        <div className="br-time-footer">
          <div className="br-time-meta">
            <strong>
              {formatShort(endDate || startDate)}, {selectedTime}
            </strong>
            <small className="muted">
              {alertsEnabled ? 'Milestone reminders enabled' : 'Reminders muted'}
            </small>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleConfirm}
          >
            {confirmed ? 'Confirmed ✓' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
    </LayoutGroup>
  );
}
