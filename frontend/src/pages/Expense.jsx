import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { expensePageStyles, modalStyles } from '../assets/dummyStyles';
import {
  ArrowDown, BarChart2, Car, Download, Edit2, Gift, Home,
  IndianRupee, Plus, ShoppingCart, Trash2, TrendingDown, Utensils, X, Zap
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine
} from 'recharts';
import { checkAnomaly, suggestCategoryFromAPI } from '../components/SmartInsights';

import SmartInsights from '../components/SmartInsights';

const EXPENSE_CATEGORIES = ['Food', 'Housing', 'Transport', 'Shopping', 'Entertainment', 'Utilities', 'Healthcare', 'Other'];
const CATEGORY_ICONS = {
  Food: <Utensils className="w-4 h-4" />,
  Housing: <Home className="w-4 h-4" />,
  Transport: <Car className="w-4 h-4" />,
  Shopping: <ShoppingCart className="w-4 h-4" />,
  Entertainment: <Gift className="w-4 h-4" />,
  Utilities: <Zap className="w-4 h-4" />,
  Other: <IndianRupee className="w-4 h-4" />,
};
const emptyForm = { description: '', amount: '', category: 'Food', date: new Date().toISOString().split('T')[0] };
const CHART_RANGES = ['weekly', 'monthly', 'yearly'];

const buildChartData = (transactions, range) => {
  const now = new Date();

  if (range === 'weekly') {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (6 - i));
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      const amount = transactions
        .filter((t) => new Date(t.date).toDateString() === d.toDateString())
        .reduce((s, t) => s + t.amount, 0);
      return { label, amount };
    });
  }

  if (range === 'monthly') {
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

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1e293b', border: '1px solid rgba(163,163,204,0.25)', borderRadius: '12px', padding: '10px 14px', boxShadow: '0 8px 24px rgba(0,0,0,0.4)' }}>
      <p style={{ color: '#ffffff', fontWeight: 600, marginBottom: 4, fontSize: 13 }}>{label}</p>
      <p style={{ color: '#f43f5e', fontSize: 13 }}>Expense : ₹{Number(payload[0].value).toLocaleString('en-IN')}</p>
    </div>
  );
};

const Expense = () => {
  const { transactions, allTransactions, addTransaction, editTransaction, deleteTransaction, timeFrame, setTimeFrame } = useOutletContext();
  const expenses = (allTransactions || transactions).filter((t) => t.type === 'expense');

  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [chartRange, setChartRange] = useState('monthly');
  const [anomalyWarning, setAnomalyWarning] = useState(null);

  // Auto-suggest category when description is typed
  const handleDescriptionChange = async (val) => {
    setForm((p) => ({ ...p, description: val }));
    if (val.length > 3) {
      const suggested = await suggestCategoryFromAPI(val);
      if (suggested) setForm((p) => ({ ...p, category: suggested }));
    }
  };

  const totalExpense = expenses.reduce((s, t) => s + t.amount, 0);
  const avgExpense = expenses.length > 0 ? totalExpense / expenses.length : 0;
  const topCategory = expenses.length > 0
    ? Object.entries(expenses.reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + t.amount; return acc; }, {}))
        .sort((a, b) => b[1] - a[1])[0][0]
    : '—';

  const filtered = filterCategory === 'All' ? expenses : expenses.filter((t) => t.category === filterCategory);
  const chartData = useMemo(() => buildChartData(expenses, chartRange), [expenses, chartRange]);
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
      if (editId) await editTransaction(editId, { ...form, amount: Number(form.amount), type: 'expense' });
      else {
        // Check for anomaly before saving
        const anomaly = await checkAnomaly(form.category, Number(form.amount));
        if (anomaly?.isAnomaly) setAnomalyWarning(anomaly.message);
        await addTransaction({ ...form, amount: Number(form.amount), type: 'expense' });
      }
      setShowModal(false);
    } catch { setError('Failed to save. Please try again.'); }
    finally { setLoading(false); }
  };
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    await deleteTransaction(id, 'expense');
  };

  const rangeLabel = { weekly: 'This Week', monthly: 'This Month', yearly: 'This Year' };

  return (
    <div className={expensePageStyles.container}>
      {/* Anomaly Warning */}
      {anomalyWarning && (
        <div className="card-3d rounded-2xl p-4 border-l-4 border-yellow-400 flex items-start gap-3 mb-2">
          <span className="text-yellow-400 text-lg">⚠️</span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-yellow-300">Unusual Spending Detected</p>
            <p className="text-sm text-[#C8C8FF]/80 mt-0.5">{anomalyWarning}</p>
          </div>
          <button onClick={() => setAnomalyWarning(null)}><X className="w-4 h-4 text-[#C8C8FF]/50 hover:text-white" /></button>
        </div>
      )}
      {/* Header */}
      <div className={expensePageStyles.headerCard}>
        <div className={expensePageStyles.headerContainer}>
          <div>
            <h1 className={expensePageStyles.headerTitle}>Expenses</h1>
            <p className={expensePageStyles.headerSubtitle}>Monitor and manage your spending</p>
          </div>
          <button onClick={openAdd} className={expensePageStyles.addButton}>
            <Plus className="w-5 h-5" /> Add Expense
          </button>
        </div>
        <div className="flex justify-end mt-4">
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
      <div className={expensePageStyles.cardsGrid}>
        <div className="card-3d rounded-2xl p-5 bg-gradient-to-br from-rose-500/10 to-orange-500/5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-sky-300/60">Total Expenses</p>
              <p className="text-2xl font-bold text-sky-100 mt-1">₹{totalExpense.toLocaleString('en-IN')}</p>
            </div>
            <div className={expensePageStyles.iconOrange}><TrendingDown className={`w-5 h-5 ${expensePageStyles.textOrange}`} /></div>
          </div>
        </div>
        <div className="card-3d rounded-2xl p-5 bg-gradient-to-br from-amber-500/10 to-yellow-500/5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-sky-300/60">Avg per Entry</p>
              <p className="text-2xl font-bold text-sky-100 mt-1">₹{Math.round(avgExpense).toLocaleString('en-IN')}</p>
            </div>
            <div className={expensePageStyles.iconAmber}><IndianRupee className={`w-5 h-5 ${expensePageStyles.textAmber}`} /></div>
          </div>
        </div>
        <div className="card-3d rounded-2xl p-5 bg-gradient-to-br from-sky-500/10 to-teal-500/5">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm text-sky-300/60">Top Category</p>
              <p className="text-2xl font-bold text-sky-100 mt-1">{topCategory}</p>
            </div>
            <div className={expensePageStyles.iconYellow}><ArrowDown className={`w-5 h-5 ${expensePageStyles.textYellow}`} /></div>
          </div>
        </div>
      </div>

      {/* ── Trend Chart ── */}
      <div className="card-3d rounded-2xl p-5 bg-gradient-to-br from-[#132338] to-[#0f1e30]">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <BarChart2 className="w-5 h-5 text-rose-400" />
            Expense Trends
            <span className="text-xs text-[#C8C8FF]/50 font-normal">({rangeLabel[chartRange]})</span>
          </h3>
          <div className="flex gap-1 bg-[#292966] p-1 rounded-xl">
            {CHART_RANGES.map((r) => (
              <button key={r} onClick={() => setChartRange(r)}
                className={`px-3 py-1.5 text-xs rounded-lg transition-all capitalize font-medium ${chartRange === r ? 'bg-[#292966] text-white shadow' : 'text-[#C8C8FF]/70 hover:text-white'}`}>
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
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
            {chartRange === 'monthly' && (
              <ReferenceLine x={String(today)} stroke="#3b82f6" strokeDasharray="4 4" strokeWidth={1.5} />
            )}
            <Bar dataKey="amount" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={32} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Transaction List */}
      <div className={expensePageStyles.transactionsContainer}>
        <div className={expensePageStyles.transactionsHeader}>
          <h3 className={expensePageStyles.transactionsTitle}>
            <ArrowDown className="w-5 h-5 text-rose-400" />
            Expense Entries
            <span className="text-sm bg-rose-500/20 text-rose-300 px-2 py-1 rounded-full ml-2 border border-rose-500/20">{expenses.length}</span>
          </h3>
          <div className="flex gap-2">
            <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}
              className="text-sm bg-[#292966] border border-[#A3A3CC]/25 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:ring-2 focus:ring-rose-500">
              <option value="All">All Categories</option>
              {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <button className={expensePageStyles.exportButton}>
              <Download className="w-4 h-4" /> Export
            </button>
          </div>
        </div>

        <div className={expensePageStyles.transactionsList}>
          {filtered.length === 0 ? (
            <div className={expensePageStyles.emptyState}>
              <div className={expensePageStyles.emptyStateIcon}><ArrowDown className="w-8 h-8 text-rose-400" /></div>
              <p className={expensePageStyles.emptyStateText}>No expenses found</p>
              <p className={expensePageStyles.emptyStateSubtext}>
                {filterCategory !== 'All' ? `No entries in "${filterCategory}"` : 'Add your first expense to get started'}
              </p>
            </div>
          ) : (
            filtered.map((t) => (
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
                  <p className="font-bold text-rose-400">-₹{t.amount.toLocaleString('en-IN')}</p>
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
              <h2 className={modalStyles.modalTitle}>{editId ? 'Edit Expense' : 'Add Expense'}</h2>
              <button onClick={() => setShowModal(false)} className={modalStyles.closeButton}><X className="w-5 h-5" /></button>
            </div>
            {error && <p className="text-sm text-red-400 mb-3">{error}</p>}
            <form onSubmit={handleSubmit} className={modalStyles.form}>
              <div>
                <label className={modalStyles.label}>Description</label>
                <input value={form.description} onChange={(e) => handleDescriptionChange(e.target.value)}
                  placeholder="e.g. Grocery shopping" className={modalStyles.input('focus:ring-rose-500')} required />
              </div>
              <div>
                <label className={modalStyles.label}>Amount (₹)</label>
                <input type="number" min="1" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="0" className={modalStyles.input('focus:ring-rose-500')} required />
              </div>
              <div>
                <label className={modalStyles.label}>Category</label>
                <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className={modalStyles.input('focus:ring-rose-500')}>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className={modalStyles.label}>Date</label>
                <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                  className={modalStyles.input('focus:ring-rose-500')} required />
              </div>
              <button type="submit" disabled={loading}
                className={modalStyles.submitButton('bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-400 hover:to-orange-400')}>
                {loading ? 'Saving...' : editId ? 'Update Expense' : 'Add Expense'}
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Smart Insights Panel */}
      <SmartInsights />

    </div>
  );
};

export default Expense;








