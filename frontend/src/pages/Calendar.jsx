import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api";
import { ErrorBox, Loading } from "../components/Feedback";
import Window from "../components/Window";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Local YYYY-MM-DD (avoids timezone shifts from toISOString)
function ymd(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// 6 weeks of days covering the month, starting on Monday
function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const start = new Date(year, month, 1 - offset);
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

export default function Calendar() {
  const today = new Date();
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(ymd(today));

  const days = useMemo(() => monthGrid(view.year, view.month), [view]);
  const rangeStart = ymd(days[0]);
  const rangeEnd = ymd(days[days.length - 1]);

  async function load() {
    setError("");
    try {
      setEvents(await apiRequest(`/calendar/?start=${rangeStart}&end=${rangeEnd}`));
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeStart, rangeEnd]);

  function move(delta) {
    const d = new Date(view.year, view.month + delta, 1);
    setView({ year: d.getFullYear(), month: d.getMonth() });
  }

  function goToday() {
    setView({ year: today.getFullYear(), month: today.getMonth() });
    setSelected(ymd(today));
  }

  const byDate = {};
  for (const e of events || []) (byDate[e.date] ||= []).push(e);

  const monthName = new Date(view.year, view.month, 1).toLocaleString("en-GB", { month: "long", year: "numeric" });
  const todayKey = ymd(today);
  const selectedEvents = byDate[selected] || [];
  const monthPrefix = `${view.year}-${String(view.month + 1).padStart(2, "0")}`;
  const monthEvents = (events || []).filter((e) => e.date.startsWith(monthPrefix));

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">due dates on the board</p>
          <h1>Calendar</h1>
        </div>
        <div className="legend">
          <span><i className="dot dot-deadline" /> deadline</span>
          <span><i className="dot dot-task" /> task</span>
          <span><i className="dot dot-done" /> done</span>
        </div>
      </div>

      <ErrorBox message={error} onRetry={load} />

      <Window
        title={`${monthName.toLowerCase().replace(" ", "_")}.cal`}
        icon="🗓️"
        tone="burgundy"
        className="calendar-window"
        actions={
          <span className="cal-nav">
            <button onClick={() => move(-1)} aria-label="Previous month">◀</button>
            <button onClick={goToday}>today</button>
            <button onClick={() => move(1)} aria-label="Next month">▶</button>
          </span>
        }
      >
        {!events && !error ? (
          <Loading />
        ) : (
          <div className="cal-grid">
            {WEEKDAYS.map((w) => <div key={w} className="cal-weekday">{w}</div>)}
            {days.map((d) => {
              const key = ymd(d);
              const items = byDate[key] || [];
              const outside = d.getMonth() !== view.month;
              return (
                <button
                  key={key}
                  className={[
                    "cal-day",
                    outside && "outside",
                    key === todayKey && "today",
                    key === selected && "selected",
                  ].filter(Boolean).join(" ")}
                  onClick={() => setSelected(key)}
                >
                  <span className="cal-num">{d.getDate()}</span>
                  <span className="cal-items">
                    {items.slice(0, 3).map((e) => (
                      <span key={e.id} className={`cal-chip chip-${e.kind}${e.done ? " chip-done" : ""}`}>
                        {e.kind === "deadline" ? "📌 " : ""}{e.title}
                      </span>
                    ))}
                    {items.length > 3 && <span className="cal-more">+{items.length - 3} more</span>}
                  </span>
                  <span className="cal-dots">
                    {items.map((e) => (
                      <i key={e.id} className={`dot dot-${e.done ? "done" : e.kind}`} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </Window>

      <div className="two-col">
        <Window
          title={`${new Date(selected + "T00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }).toLowerCase()}.txt`}
          icon="📖"
          tone="sage"
        >
          {selectedEvents.length === 0 ? (
            <p className="muted empty-note">Nothing due this day. A quiet reading day. ☕</p>
          ) : (
            <EventList items={selectedEvents} />
          )}
        </Window>

        <Window title="this_month.txt" icon="📚" tone="ink">
          {monthEvents.length === 0 ? (
            <p className="muted empty-note">
              Nothing this month. Add deadlines on the <Link to="/scholarships">Shelf</Link> or due dates to checklist tasks.
            </p>
          ) : (
            <EventList items={monthEvents} showDate />
          )}
        </Window>
      </div>
    </div>
  );
}

function EventList({ items, showDate }) {
  return (
    <ul className="event-list">
      {items.map((e) => (
        <li key={e.id} className={e.done ? "done" : ""}>
          {showDate && (
            <span className="event-date">
              {new Date(e.date + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </span>
          )}
          <i className={`dot dot-${e.done ? "done" : e.kind}`} />
          <span className="event-text">
            <Link to={`/scholarships/${e.scholarship_id}`}>{e.title}</Link>
            <small className="muted">
              {e.kind === "deadline" ? " · application deadline" : ` · task for ${e.scholarship}`}
            </small>
          </span>
        </li>
      ))}
    </ul>
  );
}
