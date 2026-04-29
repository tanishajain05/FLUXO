import { useState } from 'react';
import { Bell, CreditCard, Globe, Moon, Palette, Shield, Trash2, User } from 'lucide-react';

const Section = ({ icon: Icon, title, children }) => (
  <div className="card-3d rounded-xl p-5 mb-4">
    <div className="flex items-center gap-2.5 mb-5 pb-4 border-b border-white/8">
      <div className="p-1.5 bg-indigo-500/15 rounded-md">
        <Icon className="w-4 h-4 text-indigo-400" />
      </div>
      <h2 className="text-sm font-semibold text-slate-800 uppercase tracking-wide">{title}</h2>
    </div>
    <div className="space-y-4">{children}</div>
  </div>
);

const Toggle = ({ label, description, checked, onChange }) => (
  <div className="flex items-center justify-between gap-4">
    <div>
      <p className="text-sm font-medium text-slate-800">{label}</p>
      {description && <p className="text-xs text-slate-700 mt-0.5">{description}</p>}
    </div>
    <button
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-5.5 rounded-full transition-colors flex-shrink-0 ${checked ? 'bg-indigo-600' : 'bg-white/10'}`}
      style={{ height: '22px', width: '40px' }}
    >
      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
  </div>
);

const Select = ({ label, value, onChange, options }) => (
  <div className="flex items-center justify-between gap-4">
    <p className="text-sm font-medium text-slate-800">{label}</p>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-white/5 border border-white/10 rounded-lg px-3 py-1.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
    >
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
);

const Settings = () => {
  const [settings, setSettings] = useState({
    // Notifications
    emailAlerts: true,
    anomalyAlerts: true,
    recurringReminders: true,
    weeklyReport: false,
    // Display
    currency: 'INR',
    dateFormat: 'DD/MM/YYYY',
    language: 'en',
    // Privacy
    twoFactor: false,
    sessionTimeout: '30',
    // Budget
    monthlyBudget: '',
    savingsGoalPercent: '20',
  });

  const set = (key) => (val) => setSettings((p) => ({ ...p, [key]: val }));

  const [saved, setSaved] = useState(false);
  const handleSave = () => {
    localStorage.setItem('fluxo_settings', JSON.stringify(settings));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto py-2">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-700 mt-1">Manage your preferences and account settings</p>
      </div>

      {/* Notifications */}
      <Section icon={Bell} title="Notifications">
        <Toggle label="Email Alerts" description="Receive important alerts via email"
          checked={settings.emailAlerts} onChange={set('emailAlerts')} />
        <Toggle label="Anomaly Alerts" description="Get notified when unusual spending is detected"
          checked={settings.anomalyAlerts} onChange={set('anomalyAlerts')} />
        <Toggle label="Recurring Reminders" description="Remind me before recurring charges"
          checked={settings.recurringReminders} onChange={set('recurringReminders')} />
        <Toggle label="Weekly Summary" description="Receive a weekly spending report"
          checked={settings.weeklyReport} onChange={set('weeklyReport')} />
      </Section>

      {/* Display */}
      <Section icon={Globe} title="Display & Locale">
        <Select label="Currency" value={settings.currency} onChange={set('currency')}
          options={[{ value: 'INR', label: '₹ Indian Rupee' }, { value: 'USD', label: '$ US Dollar' }, { value: 'EUR', label: '€ Euro' }, { value: 'GBP', label: '£ British Pound' }]} />
        <Select label="Date Format" value={settings.dateFormat} onChange={set('dateFormat')}
          options={[{ value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' }, { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' }, { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' }]} />
        <Select label="Language" value={settings.language} onChange={set('language')}
          options={[{ value: 'en', label: 'English' }, { value: 'hi', label: 'Hindi' }]} />
      </Section>

      {/* Budget */}
      <Section icon={CreditCard} title="Budget & Goals">
        <div>
          <p className="text-sm font-medium text-slate-800 mb-1.5">Monthly Budget (₹)</p>
          <p className="text-xs text-slate-700 mb-2">Set a spending limit to track against</p>
          <input type="number" value={settings.monthlyBudget} onChange={(e) => set('monthlyBudget')(e.target.value)}
            placeholder="e.g. 30000"
            className="w-full bg-white/5 border border-white/10 rounded-lg px-3.5 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 placeholder-slate-600" />
        </div>
        <Select label="Savings Target" value={settings.savingsGoalPercent} onChange={set('savingsGoalPercent')}
          options={[{ value: '10', label: '10% of income' }, { value: '20', label: '20% of income' }, { value: '30', label: '30% of income' }, { value: '50', label: '50% of income' }]} />
      </Section>

      {/* Security */}
      <Section icon={Shield} title="Security">
        <Toggle label="Two-Factor Authentication" description="Add an extra layer of security to your account"
          checked={settings.twoFactor} onChange={set('twoFactor')} />
        <Select label="Session Timeout" value={settings.sessionTimeout} onChange={set('sessionTimeout')}
          options={[{ value: '15', label: '15 minutes' }, { value: '30', label: '30 minutes' }, { value: '60', label: '1 hour' }, { value: '0', label: 'Never' }]} />
      </Section>

      {/* Danger Zone */}
      <Section icon={Trash2} title="Danger Zone">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-800">Clear All Transactions</p>
            <p className="text-xs text-slate-700 mt-0.5">Permanently delete all income and expense records</p>
          </div>
          <button className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-lg text-sm font-medium transition-colors"
            onClick={() => window.confirm('Are you sure? This cannot be undone.') && alert('Feature coming soon')}>
            Clear Data
          </button>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-800">Delete Account</p>
            <p className="text-xs text-slate-700 mt-0.5">Permanently remove your account and all data</p>
          </div>
          <button className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-lg text-sm font-medium transition-colors"
            onClick={() => alert('Please contact support to delete your account')}>
            Delete
          </button>
        </div>
      </Section>

      {/* Save */}
      <div className="flex justify-end gap-3 mt-2">
        <button onClick={handleSave}
          className={`px-5 py-2.5 rounded-lg font-medium text-sm transition-all ${saved ? 'bg-emerald-600 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}>
          {saved ? '✓ Saved' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
};

export default Settings;

