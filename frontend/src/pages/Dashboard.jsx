import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  ArrowDown, ArrowUp, BarChart2, IndianRupee, PieChart,
  Plus, ShoppingCart, TrendingUp, Wallet, X
} from 'lucide-react';
import { modalStyles } from '../assets/dummyStyles';

const fmt = (n) => `₹${Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// Semi-circle gauge component
const Gauge = ({ value, max, color, label, amount, sublabel }) => {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const radius = 40;
  const circ = Math.PI * radius; // half circle
  const dash = (pct / 100) * circ;

  return (
    <div className="bg-gradient-to-br from-[#0f2540] to-[#0c1e35] rounded-2xl p-5 border border-sky-500/10 shadow-[6px_6px_16px_rgba(0,0,0,0.5),-2px_-2px_8px_rgba(56,189,248,0.06)] flex flex-col items-center" style={{color: '#ffffff'}}>
      <p className={`text-sm font-semibold mb-3 ${color}`}>{label}</p>
      <div className="relative w-24 h-14 overflow-hidden">
        <svg viewBox="0 0 100 50" className="w-full">
          <path d="M5,50 A45,45 0 0,1 95,50" fill="none" stroke="#1e293b" strokeWidth="10" strokeLinecap="round" />
          <path
            d="M5,50 A45,45 0 0,1 95,50"
            fill="none"
            stroke="currentColor"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * 141.37} 141.37`}
            className={color}
          />
        </svg>
        <p className="absolute bottom-0 left-1/2 -translate-x-1/2 text-xs font-bold" style={{color: '#ffffff'}}>{Math.round(pct)}%</p>
      </div>
      <p className="text-xl font-bold mt-2" style={{color: '#ffffff'}}>{fmt(amount)}</p>
      <p className="text-xs mt-1" style={{color: 'rgba(255,255,255,0.8)'}}>{sublabel}</p>
    </div>
  );
};

const emptyForm = { description: '', amount: '', category: 'Salary', date: new Date().toISOString().split('T')[0], type: 'income' };
const INCOME_CATS = ['Salary', 'Freelance', 'Savings', 'Gift', 'Other'];
const EXPENSE_CATS = ['Food', 'Housing', 'Transport', 'Shopping', 'Entertainment', 'Utilities', 'Healthcare', 'Other'];

const Dashboard = () => {
  const { transactions, addTransaction, timeFrame, setTimeFrame } = useOutletContext();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const label = timeFrame === 'daily' ? 'Today' : timeFrame === 'weekly' ? 'This Week' : 'This Month';

  const income = transactions.filter((t) => t.type === 'income');
  const expenses = transactions.filter((t) => t.type === 'expense');
  const totalIncome = income.reduce((s, t) => s + t.amount, 0);
  const totalExpense = expenses.reduce((s, t) => s + t.amount, 0);
  const totalSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((totalSavings / totalIncome) * 100) : 0;

  // all-time for balance cards
  const allIncome = useMemo(() => income.reduce((s, t) => s + t.amount, 0), [income]);
  const allExpense = useMemo(() => expenses.reduce((s, t) => s + t.amount, 0), [expenses]);

  // expense distribution by category
  const distribution = useMemo(() =>
    Object.entries(
      expenses.reduce((acc, t) => { acc[t.category] = (acc[t.category] || 0) + t.amount; return acc; }, {})
    ).sort((a, b) => b[1] - a[1]),
    [expenses]
  );

  const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.description || !form.amount || !form.date) { setError('All fields required.'); return; }
    setSaving(true);
    try {
      await addTransaction({ ...form, amount: Number(form.amount) });
      setShowModal(false);
      setForm(emptyForm);
    } catch { setError('Failed to save.'); }
    finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">

      {/* Hero Banner */}
      <div className="card-3d rounded-2xl p-6 bg-gradient-to-r from-sky-600/20 via-teal-600/15 to-emerald-600/20 border border-emerald-500/20">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold text-white">Finance Dashboard</h2>
            <p className="text-[#C8C8FF]/70 text-sm mt-1">Track your income and expenses</p>
          </div>
          <button
            onClick={() => { setForm(emptyForm); setError(''); setShowModal(true); }}
            className="flex items-center gap-2 bg-[#5C5C99] hover:bg-[#6e6eb3] text-white px-5 py-2.5 rounded-xl font-medium shadow-lg transition-all"
          >
            <Plus className="w-4 h-4" /> Add Transaction
          </button>
        </div>

        {/* Timeframe selector */}
        <div className="flex gap-1 bg-[#2e2e72] p-1 rounded-xl border border-[#A3A3CC]/20 w-fit mt-5">
          {['daily', 'weekly', 'monthly'].map((f) => (
            <button key={f} onClick={() => setTimeFrame(f)}
              className={`px-4 py-1.5 text-sm rounded-lg font-medium transition-all capitalize ${timeFrame === f ? 'bg-[#5C5C99] text-white shadow' : 'text-[#C8C8FF]/70 hover:text-white'}`}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* 3 Mini Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Balance */}
        <div className="card-3d rounded-2xl p-4 bg-gradient-to-br bg-[rgba(9,51,85,0.97)]">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-blue-500/20 rounded-lg"><Wallet className="w-4 h-4 text-[#5C5C99]" /></div>
            <span className="text-sm text-[#C8C8FF]/70">Total Balance</span>
          </div>
          <p className="text-2xl font-bold text-white">{fmt(allIncome - allExpense)}</p>
          <div className="flex gap-2 mt-2">
            <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">+{fmt(allIncome)}</span>
            <span className="text-xs bg-rose-500/20 text-rose-400 px-2 py-0.5 rounded-full border border-rose-500/20">-{fmt(allExpense)}</span>
          </div>
        </div>

        {/* This Month Expenses */}
        <div className="card-3d rounded-2xl p-4 bg-gradient-to-br bg-[rgba(9,51,85,0.97)]">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-rose-500/20 rounded-lg"><ArrowDown className="w-4 h-4 text-rose-400" /></div>
            <span className="text-sm text-[#C8C8FF]/70">This Month Expenses</span>
          </div>
          <p className="text-2xl font-bold text-white">{fmt(totalExpense)}</p>
          <p className="text-xs text-rose-400 mt-2 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> 0% increase from Last Month
          </p>
        </div>

        {/* This Month Savings */}
        <div className="card-3d rounded-2xl p-4 bg-gradient-to-br bg-[rgba(9,51,85,0.97)]">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-indigo-500/20 rounded-lg"><IndianRupee className="w-4 h-4 text-indigo-400" /></div>
            <span className="text-sm text-[#C8C8FF]/70">This Month Savings</span>
          </div>
          <p className="text-2xl font-bold text-white">{fmt(totalSavings)}</p>
          <p className="text-xs text-[#5C5C99] mt-2 flex items-center gap-1">
            <BarChart2 className="w-3 h-3" /> {savingsRate}% of income
          </p>
        </div>
      </div>

      {/* 3 Gauge Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Gauge label="Income" color="text-emerald-400" value={totalIncome} max={totalIncome || 1} amount={totalIncome} sublabel={`${label} data`} />
        <Gauge label="Spent" color="text-rose-400" value={totalExpense} max={totalIncome || 1} amount={totalExpense} sublabel={`${label} data`} />
        <Gauge label="Savings" color="text-[#5C5C99]" value={totalSavings > 0 ? totalSavings : 0} max={totalIncome || 1} amount={totalSavings} sublabel={`${label} data`} />
      </div>

      {/* Expense Distribution */}
      <div className="card-3d rounded-2xl p-5 bg-gradient-to-br from-[#0f2540] to-[#0c1e35]">
        <h3 className="text-base font-bold text-white flex items-center gap-2 mb-4">
          <PieChart className="w-5 h-5 text-[#5C5C99]" />
          Expense Distribution
          <span className="text-xs text-[#C8C8FF]/50 font-normal">({label})</span>
        </h3>
        {distribution.length === 0 ? (
          <div className="h-32 flex items-center justify-center text-[#C8C8FF]/50 text-sm">No expense data yet</div>
        ) : (
          <div className="space-y-3">
            {distribution.map(([cat, amt], i) => (
              <div key={cat} className="flex items-center gap-3">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-sm text-[#C8C8FF] flex-1">{cat}</span>
                <div className="flex-1 bg-[rgba(9,51,85,0.97)] rounded-full h-1.5 mx-2">
                  <div className="h-1.5 rounded-full" style={{ width: `${totalExpense > 0 ? (amt / totalExpense) * 100 : 0}%`, backgroundColor: COLORS[i % COLORS.length] }} />
                </div>
                <span className="text-sm font-medium text-[#C8C8FF]">{fmt(amt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Income */}
      <div className="card-3d rounded-2xl p-5 bg-gradient-to-br bg-[rgba(9,51,85,0.97)]">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ArrowUp className="w-5 h-5 text-emerald-400" />
            Recent Income
            <span className="text-xs text-[#C8C8FF]/50 font-normal">({label})</span>
          </h3>
          <span className="text-xs bg-emerald-500/20 text-emerald-400 px-2.5 py-1 rounded-full border border-emerald-500/20">
            {income.length} records
          </span>
        </div>
        {income.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-[#C8C8FF]/50">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mb-3 border border-emerald-500/20">
              <IndianRupee className="w-7 h-7 text-emerald-500/50" />
            </div>
            <p className="text-sm">No income transactions</p>
          </div>
        ) : (
          <div className="space-y-2">
            {income.slice(0, 5).map((t) => (
              <div key={t.id} className="flex justify-between items-center p-3 hover:bg-[#5C5C99]/15 rounded-xl transition-colors">
                <div>
                  <p className="text-sm font-medium text-white">{t.description}</p>
                  <p className="text-xs text-[#C8C8FF]/50">{t.category} · {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                </div>
                <span className="text-sm font-bold text-emerald-400">+{fmt(t.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Expenses */}
      <div className="card-3d rounded-2xl p-5 bg-gradient-to-br bg-[rgba(9,51,85,0.97)]">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <ArrowDown className="w-5 h-5 text-rose-400" />
            Recent Expenses
            <span className="text-xs text-[#C8C8FF]/50 font-normal">({label})</span>
          </h3>
          <span className="text-xs bg-rose-500/20 text-rose-400 px-2.5 py-1 rounded-full border border-rose-500/20">
            {expenses.length} records
          </span>
        </div>
        {expenses.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-[#C8C8FF]/50">
            <div className="w-14 h-14 rounded-full bg-rose-500/10 flex items-center justify-center mb-3 border border-rose-500/20">
              <ShoppingCart className="w-7 h-7 text-rose-500/50" />
            </div>
            <p className="text-sm">No expense transactions</p>
          </div>
        ) : (
          <div className="space-y-2">
            {expenses.slice(0, 5).map((t) => (
              <div key={t.id} className="flex justify-between items-center p-3 hover:bg-[#5C5C99]/15 rounded-xl transition-colors">
                <div>
                  <p className="text-sm font-medium text-white">{t.description}</p>
                  <p className="text-xs text-[#C8C8FF]/50">{t.category} · {new Date(t.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</p>
                </div>
                <span className="text-sm font-bold text-rose-400">-{fmt(t.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Transaction Modal */}
      {showModal && (
        <div className={modalStyles.overlay}>
          <div className={modalStyles.modalContainer}>
            <div className={modalStyles.modalHeader}>
              <h2 className={modalStyles.modalTitle}>Add Transaction</h2>
              <button onClick={() => setShowModal(false)} className={modalStyles.closeButton}><X className="w-5 h-5" /></button>
            </div>
            {error && <p className="text-sm text-red-400 mb-3">{error}</p>}
            <form onSubmit={handleSubmit} className={modalStyles.form}>
              {/* Type toggle */}
              <div className={modalStyles.typeButtonContainer}>
                <button type="button" onClick={() => setForm((p) => ({ ...p, type: 'income', category: 'Salary' }))}
                  className={modalStyles.typeButton(form.type === 'income', 'bg-emerald-600')}>
                  Income
                </button>
                <button type="button" onClick={() => setForm((p) => ({ ...p, type: 'expense', category: 'Food' }))}
                  className={modalStyles.typeButton(form.type === 'expense', 'bg-rose-600')}>
                  Expense
                </button>
              </div>
              <div>
                <label className={modalStyles.label}>Description</label>
                <input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="e.g. Monthly salary" className={modalStyles.input('focus:ring-blue-500')} required />
              </div>
              <div>
                <label className={modalStyles.label}>Amount (₹)</label>
                <input type="number" min="1" value={form.amount} onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
                  placeholder="0" className={modalStyles.input('focus:ring-blue-500')} required />
              </div>
              <div>
                <label className={modalStyles.label}>Category</label>
                <select value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className={modalStyles.input('focus:ring-blue-500')}>
                  {(form.type === 'income' ? INCOME_CATS : EXPENSE_CATS).map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className={modalStyles.label}>Date</label>
                <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                  className={modalStyles.input('focus:ring-blue-500')} required />
              </div>
              <button type="submit" disabled={saving}
                className={modalStyles.submitButton('bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600')}>
                {saving ? 'Saving...' : 'Add Transaction'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;








