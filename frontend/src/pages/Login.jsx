import { useState } from 'react';
import { loginStyles } from '../assets/dummyStyles';
import { Eye, EyeOff, Lock, Mail, TrendingUp } from 'lucide-react';
import axios from 'axios';
import { Link } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

const Login = ({ onLogin }) => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/user/login`, form);
      const { token, user } = res.data;
      onLogin(user, token);
    } catch (err) {
      setError(err?.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={loginStyles.pageContainer}>
      <div className={loginStyles.cardContainer}>
        <div className={loginStyles.header}>
          <div className={loginStyles.avatar}>
            <TrendingUp className="w-10 h-10 text-white" />
          </div>
          <h1 className={loginStyles.headerTitle}>Welcome Back</h1>
          <p className={loginStyles.headerSubtitle}>Sign in to your Fluxo account</p>
        </div>

        <div className={loginStyles.formContainer}>
          {error && (
            <div className={loginStyles.errorContainer}>
              <p className={loginStyles.errorText}>{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className={loginStyles.label}>Email</label>
              <div className={loginStyles.inputContainer}>
                <span className={loginStyles.inputIcon}><Mail className="w-5 h-5" /></span>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                  className={loginStyles.input}
                />
              </div>
            </div>

            <div>
              <label className={loginStyles.label}>Password</label>
              <div className={loginStyles.inputContainer}>
                <span className={loginStyles.inputIcon}><Lock className="w-5 h-5" /></span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  className={loginStyles.passwordInput}
                />
                <button type="button" onClick={() => setShowPassword((p) => !p)} className={loginStyles.passwordToggle}>
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className={`${loginStyles.button} ${loading ? loginStyles.buttonDisabled : ''}`}>
              {loading && <span className={loginStyles.spinner}>⏳</span>}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className={loginStyles.signUpContainer}>
            <span className={loginStyles.signUpText}>Don't have an account? </span>
            <Link to="/signup" className={loginStyles.signUpLink}>Sign up</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

