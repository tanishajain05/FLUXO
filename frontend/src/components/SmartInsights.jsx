import { useEffect, useState } from 'react';
import axios from 'axios';
import {
  Activity, AlertTriangle, BarChart2, Calendar,
  CheckCircle, Lightbulb, RefreshCw, Target, TrendingUp, X, Zap
} from 'lucide-react';

const API = 'http://localhost:4000/api/smart';
const hdrs = () => {
  const t = localStorage.getItem('token');
  return t ? { Authorization: `Bearer ${t}` } : {};
};
const fmt = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

// ── Reusable card ────────────────────────────────────────────────────────────
const Card = ({ icon: Icon, iconColor, title, children, loading }) => (
  <div className="card-3d rounded-2xl p-5">
    <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100">
      <div className={`p-1.5 rounded-lg ${iconColor}`}>
        <Icon className="w-4 h-4" />
      </div>
      <h3 className="text-sm font-semibold text-slate-800 uppercase tracking-wide">{title}</h3>
      {loading && <RefreshCw className="w-3.5 h-3.5 text-slate-400 animate-spin ml-auto" />}
    </div>
    {children}
  </div>
);

// ── Health score ring ────────────────────────────────────────────────────────
const ScoreRing = ({ score }) => {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  const color = score >= 80 ? '#10b981' : score >= 60 ? '#3b82f6' : score >= 40 ? '#f59e0b' : '#f43f5e';
  return (
    <div className="relative w-24 h-24 mx-auto">
      <svg viewBox="0 0 88 88" className="w-full h-full -rotate-90">
        <circle cx="44" cy="44" r={r} fill="none" stroke="#f1f5f9" strokeWidth="8" />
        <circle cx="44" cy="44" r={r} fill="none" stroke={color} strokeWidth="8"
          strokeLinecap="round" strokeDasharray={`${dash} ${circ}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-slate-800">{score}</span>
        <span className="text-xs text-slate-500">/100</span>
      </div>
    </div>
  );
};

// ── Goal form ────────────────────────────────────────────────────────────────
const GoalForm = ({ onResult }) => {
  const [form, setForm] = useState({ name: '', targetAmount: '' });
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API}/goals`, { goal: { name: form.name, targetAmount: Number(form.targetAmount) } }, { headers: hdrs() });
      onResult(res.data.data);
    } catch { /* silent */ } finally { setLoading(false); }
  };
  return (
    <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2 mt-3">
      <input value={form.name} onChange={(e) => setForm(p => ({ ...p, name: e.target.value }))}
        placeholder="Goal name (e.g. New Laptop)" required
        className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-400" />
      <input type="number" value={form.targetAmount} onChange={(e) => setForm(p => ({ ...p, targetAmount: e.target.value }))}
        placeholder="Target ₹" required min="1"
        className="w-28 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-800 text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-400" />
      <button type="submit" disabled={loading}
        className="bg-[#56e3d7] hover:bg-[#38c5b8] text-slate-900 px-4 py-2 rounded-lg text-sm font-medium transition-colors">
        {loading ? '...' : 'Analyse'}
      </button>
    </form>
  );
};

// ── Main component ───────────────────────────────────────────────────────────
const SmartInsights = () => {
  const [forecast, setForecast] = useState(null);
  const [health, setHealth] = useState(null);
  const [patterns, setPatterns] = useState(null);
  const [duplicates, setDuplicates] = useState([]);
  const [recurring, setRecurring] = useState([]);
  const [goalRecs, setGoalRecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [budget] = useState(localStorage.getItem('fluxo_budget') || '');

  const fetchAll = async () => {
    setLoading(true);
    setError(null);
    const budgetParam = budget ? `?budget=${budget}` : '';
    try {
      const [fRes, hRes, pRes, dRes, rRes] = await Promise.all([
        axios.get(`${API}/forecast${budgetParam}`, { headers: hdrs() }),
        axios.get(`${API}/health${budgetParam}`, { headers: hdrs() }),
        axios.get(`${API}/patterns`, { headers: hdrs() }),
        axios.get(`${API}/duplicates`, { headers: hdrs() }),
        axios.get(`${API}/recurring`, { headers: hdrs() }),
      ]);
      setForecast(fRes.data.data);
      setHealth(hRes.data.data);
      setPatterns(pRes.data.data);
      setDuplicates(dRes.data.data || []);
      setRecurring(rRes.data.data || []);
    } catch (err) {
      console.error('SmartInsights error:', err.response?.data || err.message);
      setError(err.response?.data?.message || 'ML service unavailable. Make sure it is running on port 8000.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const colorMap = { emerald: 'text-emerald-600', blue: 'text-blue-600', amber: 'text-amber-600', rose: 'text-rose-600' };
  const bgMap = { emerald: 'bg-emerald-50 border-emerald-200', blue: 'bg-blue-50 border-blue-200', amber: 'bg-amber-50 border-amber-200', rose: 'bg-rose-50 border-rose-200' };

  return (
    <div className="space-y-5">
      {error && (
        <div className="card-3d rounded-2xl p-4 border-l-4 border-rose-400">
          <p className="text-sm font-semibold text-rose-600 mb-1">Smart Insights Unavailable</p>
          <p className="text-xs text-slate-700">{error}</p>
        </div>
      )}      {/* Duplicate alerts — shown at top if any */}
      {duplicates.length > 0 && (
        <div className="card-3d rounded-2xl p-4 border-l-4 border-amber-400">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span className="text-sm font-semibold text-slate-800">Possible Duplicate Transactions</span>
          </div>
          <div className="space-y-2">
            {duplicates.map((d, i) => (
              <div key={i} className="flex items-start gap-2 p-2.5 bg-amber-50 rounded-lg border border-amber-100">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                <p className="text-xs text-slate-700">{d.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Feature 5: Spending Forecast ── */}
      <Card icon={TrendingUp} iconColor="bg-blue-100 text-blue-600" title="Spending Forecast" loading={loading}>
        {forecast ? (
          <div>
            <div className="flex items-end gap-3 mb-3">
              <div>
                <p className="text-xs text-slate-500 font-medium">Projected Month-End</p>
                <p className="text-2xl font-bold text-slate-900">{fmt(forecast.forecast)}</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-xs text-slate-500 font-medium">Spent so far</p>
                <p className="text-lg font-semibold text-slate-700">{fmt(forecast.totalSoFar)}</p>
              </div>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-slate-100 rounded-full h-2 mb-2">
              <div
                className={`h-2 rounded-full transition-all ${forecast.onTrack ? 'bg-emerald-500' : 'bg-rose-500'}`}
                style={{ width: `${Math.min(100, (forecast.today / forecast.daysInMonth) * 100)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-slate-500 mb-3">
              <span>Day {forecast.today}</span>
              <span>Day {forecast.daysInMonth}</span>
            </div>
            <div className={`flex items-start gap-2 p-3 rounded-lg border text-xs ${forecast.onTrack ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
              {forecast.onTrack ? <CheckCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" /> : <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />}
              <span>{forecast.message}</span>
            </div>
            <p className="text-xs text-slate-500 mt-2">Daily average: {fmt(forecast.dailyAvg)}/day</p>
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-4">Add expenses this month to see your forecast.</p>
        )}
      </Card>

      {/* ── Feature 6: Health Score ── */}
      <Card icon={Activity} iconColor="bg-emerald-100 text-emerald-600" title="Financial Health Score" loading={loading}>
        {health ? (
          <div>
            <div className="flex items-center gap-5 mb-4">
              <ScoreRing score={health.score} />
              <div>
                <p className={`text-xl font-bold ${colorMap[health.color] || 'text-slate-800'}`}>{health.grade}</p>
                <p className="text-xs text-slate-500 mt-1">Based on this month's data</p>
                {/* Breakdown bars */}
                <div className="mt-2 space-y-1">
                  {[
                    { label: 'Savings', val: health.breakdown.savingsScore, max: 40 },
                    { label: 'Consistency', val: health.breakdown.consistencyScore, max: 20 },
                    { label: 'Budget', val: health.breakdown.budgetScore, max: 20 },
                    { label: 'Recurring', val: health.breakdown.recurringScore, max: 20 },
                  ].map(({ label, val, max }) => (
                    <div key={label} className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 w-20">{label}</span>
                      <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                        <div className="bg-teal-500 h-1.5 rounded-full" style={{ width: `${(val / max) * 100}%` }} />
                      </div>
                      <span className="text-xs text-slate-600 w-8 text-right">{val}/{max}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="space-y-1.5">
              {health.tips.map((tip, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-slate-700">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500 flex-shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-4">Add income and expenses to see your health score.</p>
        )}
      </Card>

      {/* ── Feature 8: Spending Patterns ── */}
      <Card icon={BarChart2} iconColor="bg-violet-100 text-violet-600" title="Spending Patterns" loading={loading}>
        {patterns ? (
          <div>
            {/* Cluster pills */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { label: 'Heavy Days', count: patterns.clusters.heavy.count, color: 'bg-rose-50 border-rose-200 text-rose-700' },
                { label: 'Normal Days', count: patterns.clusters.normal.count, color: 'bg-blue-50 border-blue-200 text-blue-700' },
                { label: 'Frugal Days', count: patterns.clusters.frugal.count, color: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
              ].map(({ label, count, color }) => (
                <div key={label} className={`text-center p-2.5 rounded-xl border ${color}`}>
                  <p className="text-xl font-bold">{count}</p>
                  <p className="text-xs font-medium mt-0.5">{label}</p>
                </div>
              ))}
            </div>
            {/* Weekday chart */}
            {patterns.weekdayAvg.length > 0 && (
              <div className="mb-3">
                <p className="text-xs font-semibold text-slate-700 mb-2">Avg spend by weekday</p>
                <div className="space-y-1.5">
                  {patterns.weekdayAvg.slice(0, 5).map(({ day, avg }) => {
                    const maxAvg = patterns.weekdayAvg[0].avg;
                    return (
                      <div key={day} className="flex items-center gap-2">
                        <span className="text-xs text-slate-600 w-12">{day.slice(0, 3)}</span>
                        <div className="flex-1 bg-slate-100 rounded-full h-2">
                          <div className="bg-violet-500 h-2 rounded-full" style={{ width: `${(avg / maxAvg) * 100}%` }} />
                        </div>
                        <span className="text-xs text-slate-700 w-16 text-right font-medium">{fmt(avg)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {patterns.insight && (
              <div className="flex items-start gap-2 p-2.5 bg-violet-50 rounded-lg border border-violet-100 text-xs text-violet-800">
                <Zap className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                <span>{patterns.insight}</span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500 text-center py-4">Add more expenses this month to see patterns.</p>
        )}
      </Card>

      {/* ── Recurring Subscriptions ── */}
      <Card icon={Calendar} iconColor="bg-indigo-100 text-indigo-600" title="Recurring Expenses" loading={loading}>
        {recurring.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-4">No recurring patterns detected yet.</p>
        ) : (
          <div className="space-y-2">
            {recurring.map((r, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-sm font-medium text-slate-800 capitalize">{r.description}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{r.frequency} · next ~{r.nextExpected}</p>
                </div>
                <p className="text-sm font-bold text-rose-600">{fmt(r.avgAmount)}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ── Smart Goal Planner ── */}
      <Card icon={Target} iconColor="bg-teal-100 text-teal-600" title="Smart Goal Planner" loading={false}>
        <p className="text-xs text-slate-500 mb-1">Enter a savings goal to see the fastest path to reach it.</p>
        <GoalForm onResult={setGoalRecs} />
        {goalRecs.length > 0 && (
          <div className="space-y-2 mt-4">
            {goalRecs.map((r, i) => (
              <div key={i} className="p-3 bg-teal-50 rounded-xl border border-teal-100">
                <div className="flex items-start gap-2">
                  <Lightbulb className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-800">{r.message}</p>
                </div>
                <div className="flex gap-3 mt-2 text-xs text-slate-500">
                  <span>Current: {fmt(r.currentMonthlySpend)}/mo</span>
                  <span>Save: {fmt(r.monthlySavingAmount)}/mo</span>
                  <span className="text-teal-700 font-semibold">{r.monthsSaved}mo faster</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <button onClick={fetchAll} className="w-full flex items-center justify-center gap-2 py-2.5 text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors">
        <RefreshCw className="w-4 h-4" /> Refresh Insights
      </button>
    </div>
  );
};

export { SmartInsights as default };

export async function checkAnomaly(category, amount) {
  try {
    const res = await axios.post(`${API}/anomaly`, { category, amount }, { headers: hdrs() });
    return res.data.data;
  } catch { return null; }
}

export async function suggestCategoryFromAPI(description) {
  try {
    const res = await axios.post(`${API}/categorize`, { description }, { headers: hdrs() });
    return res.data.category;
  } catch { return null; }
}
