import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { apiRequest, DOC_STATUS, STATUS_LABELS } from "../api";
import { useAuth } from "../context/AuthContext";
import { CHART_THEMES, useTheme } from "../theme";
import { ErrorBox, Loading, StatusBadge } from "../components/Feedback";
import Window from "../components/Window";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const { username } = useAuth();
  const { theme } = useTheme();
  const C = CHART_THEMES[theme];
  const TOOLTIP_STYLE = { ...C.tooltip, borderRadius: 0, fontFamily: "Lora, serif" };
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    try {
      setStats(await apiRequest("/stats/"));
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!stats) return <Loading />;

  const statusData = Object.entries(stats.by_status).map(([key, value]) => ({
    key, name: STATUS_LABELS[key], value,
  }));
  const docData = Object.entries(stats.documents_by_status)
    .map(([key, value]) => ({ key, name: DOC_STATUS[key], value }))
    .filter((d) => d.value > 0);
  const submitted = stats.by_status.submitted + stats.by_status.accepted + stats.by_status.rejected;

  const tiles = [
    { n: stats.total_scholarships, label: "on the shelf", icon: "📚" },
    { n: stats.by_status.preparing, label: "in progress", icon: "✍️" },
    { n: submitted, label: "sent off", icon: "✉️" },
    { n: stats.pending_tasks, label: "tasks left", icon: "📝" },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <p className="eyebrow">today at your desk</p>
          <h1>{greeting()}, {username} ☕</h1>
        </div>
        <Link className="btn btn-primary" to="/scholarships/new">+ Add scholarship</Link>
      </div>

      <div className="stat-grid">
        {tiles.map((t) => (
          <div className="stat" key={t.label}>
            <span className="stat-icon" aria-hidden="true">{t.icon}</span>
            <span className="stat-n">{t.n}</span>
            <span className="stat-label">{t.label}</span>
          </div>
        ))}
      </div>

      <div className="two-col">
        <Window title="coming_up.txt" icon="⏳" tone="burgundy">
          {stats.upcoming.length === 0 ? (
            <p className="muted empty-note">Nothing due. Time for another cup. ☕</p>
          ) : (
            <ul className="deadline-list">
              {stats.upcoming.map((s) => (
                <li key={s.id}>
                  <span className={`due-chip ${s.days_left <= 7 ? "hot" : ""}`}>
                    {s.days_left === 0 ? "today" : `${s.days_left}d`}
                  </span>
                  <Link to={`/scholarships/${s.id}`}>{s.name}</Link>
                  <StatusBadge status={s.status} label={STATUS_LABELS[s.status]} />
                </li>
              ))}
            </ul>
          )}
        </Window>

        <Window title="documents.cat" icon="🗂️" tone="sage">
          {docData.length === 0 ? (
            <p className="muted empty-note">The drawer is empty. <Link to="/documents">Add a document</Link></p>
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <PieChart>
                <Pie
                  data={docData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80}
                  stroke={C.line} strokeWidth={2} label isAnimationActive={false}
                >
                  {docData.map((d) => <Cell key={d.key} fill={C.docs[d.key]} />)}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontFamily: "Lora, serif" }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Window>
      </div>

      <Window title="by_status.chart" icon="📊" tone="ink">
        {stats.total_scholarships === 0 ? (
          <p className="muted empty-note">No scholarships yet. Your shelf is waiting.</p>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={statusData}>
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={C.grid} />
              <XAxis dataKey="name" fontSize={12} stroke={C.axis} tick={{ fontFamily: "Lora, serif", fill: C.axis }} />
              <YAxis allowDecimals={false} fontSize={12} stroke={C.axis} tick={{ fill: C.axis }} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: C.cursor }} />
              <Bar dataKey="value" stroke={C.line} strokeWidth={2} isAnimationActive={false}>
                {statusData.map((d) => <Cell key={d.key} fill={C.status[d.key]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </Window>
    </div>
  );
}
