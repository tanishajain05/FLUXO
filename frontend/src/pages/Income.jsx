import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { incomeStyles, modalStyles } from '../assets/dummyStyles';
import {
  ArrowUp, BarChart2, CreditCard, Download, Edit2, Gift,
  Home, IndianRupee, PiggyBank, Plus, Trash2, TrendingUp, X
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine
} from 'recharts';

const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Savings', 'Gift', 'Other'];
const CATEGORY_ICONS = {
  Salary: <ArrowUp className="w-4 h-4" />,
  Freelance: <CreditCard className="w-4 h-4" />,
  Savings: <PiggyBank className="w-4 h-4" />,
  Gift: <Gift className="w-4 h-4" />,
  Other: <IndianRupee className="w-4 h-4" />,
};
const emptyForm = { description: '', amount: '', category: 'Salary', date: new Date().toISOString().split('T')[0] };

// ── Chart range tabs ──────────────────────────────────────────────────────────
const CHART_RANGES = ['weekly', 'monthly', 'yearly'];

const buildChartData = (transactions, range) => {
  const now = new Date();

  if (range === 'weekly') {
    // Last 7 days — label Mon, Tue …
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (6 - i));
      return d;
    });
    return days.map((d) => {
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      const amount = transactions
        .filter((t) => new Date(t.date).toDateString() === d.toDateString())
        .reduce((s, t) => s + t.amount, 0);
      return { label, amount };
    });
  }

  if (range === 'monthly') {
    // Days 1–31 of current month
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      const amount = transactions
        .filter((t) => {
          const d = new Date(t.date);
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear() && d.getDate() === day;
        })
        .reduce((s, t) => s + t.amount, 0);
      return { label: String(day), amount };
    });
  }

  // yearly — Jan–Dec
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months.map((label, i) => {
    const amount = transactions
      .filter((t) => {
        const d = new Date(t.date);
        return d.getFullYear() === now.getFullYear() && d.getMonth() === i;
      })
      .reduce((s, t) => s + t.amount, 0);
    return { label, amount };
  });
};

// Custom tooltip
const CustomTooltip = ({ active, payload, label, color }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1e293b', border: '1px solid rgba(163,163,204,0.25)', borderRadius: '12px', padding: '10px 14px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
      <p style={{ color: '#ffffff', fontWeight: 600, marginBottom: 4, fontSize: 13 }}>{label}</p>
      <p style={{ color: color || '#10b981', fontSize: 13 }}>Income : ₹{Number(payload[0].value).toLocaleString('en-IN')}</p>
    </div>
  );
};

const Income = () => {
  const { transactions, allTransactions, addTransaction, editTransaction, deleteTransaction, timeFrame, setTimeFrame } = useOutletContext();
  const incomes = (allTransactions || transactions).filter((t) => t.type === 'income');

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [chartRange, setChartRange] = useState('monthly');

  const totalIncome = incomes.reduce((s, t) => s + t.amount, 0);
  const avgIncome = incomes.length > 0 ? totalIncome / incomes.length : 0;
  const topCategory = incomes.length > 0
    ? Object.entries(incomes.reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + t.amount; return acc; }, {}))
        .sort((a, b) => b[1] - a[1])[0][0]
    : '—';

  const chartData = useMemo(() => buildChartData(incomes, chartRange), [incomes, chartRange]);
  const today = new Date().getDate();

  const openAdd = () => { setForm(emptyForm); setEditId(null); setError(''); setShowModal(true); };
  const openEdit = (t) => {
    setForm({ description: t.description, amount: t.amount, category: t.category, date: t.date?.split('T')[0] || '' });
    setEditId(t.id); setError(''); setShowModal(true);
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.description || !form.amount || !form.date) { setError('All fields are required.'); return; }
    setLoading(true);
    try {
      if (editId) await editTransaction(editId, { ...form, amount: Number(form.amount), type: 'income' });
      else await addTransaction({ ...form, amount: Number(form.amount), type: 'income' });
      setShowModal(false);
    } catch { setError('Failed to save. Please try again.'); }
    finally { setLoading(false); }
  };
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this income entry?')) return;
    await deleteTransaction(id, 'income');
  };

  const rangeLabel = { weekly: 'This Week', monthly: 'This Month', yearly: 'This Year' };

  return (
    <div className={incomeStyles.wrapper}>
      {/* Header */}
      <div className={incomeStyles.headerContainer}>
        <div className={incomeStyles.header}>
          <div>
            <h1 className={incomeStyles.headerTitle}>Income</h1>
            <p className={incomeStyles.headerSubtitle}>Track all your income sources</p>
          </div>
          <button onClick={openAdd} className={incomeStyles.addButton}>
            <Plus className="w-5 h-5" /> Add Income
          </button>
        </div>
        <div className={incomeStyles.timeFrameContainer}>
          <div className="flex gap-1 bg-[#292966] p-1 rounded-xl">
            {['daily', 'weekly', 'monthly'].map((f) => (
              <button key={f} onClick={() => setTimeFrame(f)}
                className={`px-3 py-1.5 text-sm rounded-lg transition-all capitalize ${timeFrame === f ? 'bg-blue-600 text-white shadow font-medium' : 'text-[#C8C8FF]/70 hover:text-white'}`}>
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className={incomeStyles.summaryGrid}>
        <div className="card-3d rounded-2xl p-5 bg-gradient-to-br from-emerald-500/10 to-teal-500/5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-sky-300/60">Total Income</p>
              <p className="text-2xl font-bold text-sky-100 mt-1">₹{totalIncome.toLocaleString('en-IN')}</p>
            </div>
            <div className={incomeStyles.iconGreen}><TrendingUp className={`w-5 h-5 ${incomeStyles.textGreen}`} /></div>
          </div>
        </div>
        <div className="card-3d rounded-2xl p-5 bg-gradient-to-br from-sky-500/10 to-blue-500/5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-sky-300/60">Avg per Entry</p>
              <p className="text-2xl font-bold text-sky-100 mt-1">₹{Math.round(avgIncome).toLocaleString('en-IN')}</p>
            </div>
            <div className={incomeStyles.iconBlue}><IndianRupee className={`w-5 h-5 ${incomeStyles.textBlue}`} /></div>
          </div>
        </div>
        <div className="card-3d rounded-2xl p-5 bg-gradient-to-br from-violet-500/10 to-indigo-500/5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-sky-300/60">Top Source</p>
              <p className="text-2xl font-bold text-sky-100 mt-1">{topCategory}</p>
            </div>
            <div className={incomeStyles.iconPurple}><Home className={`w-5 h-5 ${incomeStyles.textPurple}`} /></div>
          </div>
        </div>
      </div>

      {/* ── Trend Chart ── */}
      <div className="card-3d rounded-2xl p-5 bg-gradient-to-br from-[#132338] to-[#0f1e30]">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-[#5C5C99]" />
            Income Trends
            <span className="text-xs text-[#C8C8FF]/50 font-normal">({rangeLabel[chartRange]})</span>
          </h3>
          <div className="flex gap-1 bg-[#292966] p-1 rounded-xl">
            {CHART_RANGES.map((r) => (
              <button key={r} onClick={() => setChartRange(r)}
                className={`px-3 py-1.5 text-xs rounded-lg transition-all capitalize font-medium ${chartRange === r ? 'bg-[#5C5C99] text-white shadow' : 'text-[#C8C8FF]/70 hover:text-white'}`}>
                {r}
              </button>
            ))}
          </div>
        </div>

        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: '#475569', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
              axisLine={false}
              tickLine={false}
              interval={chartRange === 'monthly' ? 1 : 0}
            />
            <YAxis
              tick={{ fill: '#475569', fontSize: 11, fontFamily: 'Inter, sans-serif' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => v === 0 ? '₹0' : `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
              width={45}
            />
            <Tooltip content={<CustomTooltip color="#10b981" />} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
            {chartRange === 'monthly' && (
              <ReferenceLine x={String(today)} stroke="#3b82f6" strokeDasharray="4 4" strokeWidth={1.5} />
            )}
            <Bar dataKey="amount" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={32} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Transaction List */}
      <div className={incomeStyles.listContainer}>
        <div className="flex justify-between items-center mb-5">
          <h3 className={incomeStyles.sectionTitle}>
            <ArrowUp className="w-5 h-5 text-[#5C5C99]" />
            Income Entries
            <span className={incomeStyles.incomeCountBadge}>{incomes.length}</span>
          </h3>
          <button className={incomeStyles.exportButton}>
            <Download className="w-4 h-4" /> Export
          </button>
        </div>

        <div className={incomeStyles.transactionList}>
          {incomes.length === 0 ? (
            <div className={incomeStyles.emptyStateContainer}>
              <div className={incomeStyles.emptyStateIcon}><ArrowUp className="w-8 h-8 text-[#5C5C99]" /></div>
              <p className={incomeStyles.emptyStateText}>No income entries yet</p>
              <p className={incomeStyles.emptyStateSubtext}>Add your first income to get started</p>
              <button onClick={openAdd} className={`${incomeStyles.emptyStateButton} mx-auto`}>
                <Plus className="w-4 h-4" /> Add Income
              </button>
            </div>
          ) : (
            incomes.map((t) => (
              <div key={t.id} className="flex items-center justify-between p-3 hover:bg-[#5C5C99]/15 rounded-xl transition-all border border-[#A3A3CC]/15 mb-2 group">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[#5C5C99]/25 rounded-lg text-white">
                    {CATEGORY_ICONS[t.category] || <IndianRupee className="w-4 h-4" />}
                  </div>
                  <div>
                    <p className="font-medium text-white">{t.description}</p>
                    <p className="text-xs text-[#C8C8FF]/50">{t.category} · {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <p className="font-bold text-[#5C5C99]">+₹{t.amount.toLocaleString('en-IN')}</p>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(t)} className="p-1.5 text-blue-400 hover:bg-blue-500/20 rounded-lg"><Edit2 className="w-4 h-4" /></button>
                    <button onClick={() => handleDelete(t.id)} className="p-1.5 text-red-400 hover:bg-red-500/20 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className={modalStyles.overlay}>
          <div className={modalStyles.modalContainer}>
            <div className={modalStyles.modalHeader}>
              <h2 className={modalStyles.modalTitle}>{editId ? 'Edit Income' : 'Add Income'}</h2>
              <button onClick={() => setShowModal(false)} className={modalStyles.closeButton}><X className="w-5 h-5" /></button>
            </div>
            {error && <p className="text-sm text-red-400 mb-3">{error}</p>}
            <form onSubmit={handleSubmit} className={modalStyles.form}>
              <div>
                <label className={modalStyles.label}>Description</label>
                <input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="e.g. Monthly salary" className={modalStyles.input('focus:ring-emerald-500')} required />
              </div>
              <div>
                <label className={modalStyles.label}>Amount (₹)</label>
                <input type="number" min="1" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="0" className={modalStyles.input('focus:ring-emerald-500')} required />
              </div>
              <div>
                <label className={modalStyles.label}>Category</label>
                <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className={modalStyles.input('focus:ring-emerald-500')}>
                  {INCOME_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className={modalStyles.label}>Date</label>
                <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                  className={modalStyles.input('focus:ring-emerald-500')} required />
              </div>
              <button type="submit" disabled={loading}
                className={modalStyles.submitButton('bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400')}>
                {loading ? 'Saving...' : editId ? 'Update Income' : 'Add Income'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Income;








