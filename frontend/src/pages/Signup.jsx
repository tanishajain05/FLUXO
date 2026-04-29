import { useState } from 'react';
import { signupStyles } from '../assets/dummyStyles';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, TrendingUp, User } from 'lucide-react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

const Signup = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/user/register`, {
        name: form.name,
        email: form.email,
        password: form.password,
      });
      navigate('/login');
    } catch (err) {
      setError(err?.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={signupStyles.pageContainer}>
      <div className={signupStyles.cardContainer}>
        <div className={signupStyles.header}>
          <button onClick={() => navigate('/login')} className={signupStyles.backButton}>
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className={signupStyles.avatar}>
            <TrendingUp className="w-10 h-10 text-white" />
          </div>
          <h1 className={signupStyles.headerTitle}>Create Account</h1>
          <p className={signupStyles.headerSubtitle}>Start tracking your finances</p>
        </div>

        <div className={signupStyles.formContainer}>
          {error && <p className={signupStyles.apiError}>{error}</p>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={signupStyles.label}>Full Name</label>
              <div className={signupStyles.inputContainer}>
                <span className={signupStyles.inputIcon}><User className="w-5 h-5" /></span>
                <input type="text" name="name" value={form.name} onChange={handleChange}
                  placeholder="Your name" required className={signupStyles.input} />
              </div>
            </div>

            <div>
              <label className={signupStyles.label}>Email</label>
              <div className={signupStyles.inputContainer}>
                <span className={signupStyles.inputIcon}><Mail className="w-5 h-5" /></span>
                <input type="email" name="email" value={form.email} onChange={handleChange}
                  placeholder="you@gmail.com" required className={signupStyles.input} />
              </div>
            </div>

            <div>
              <label className={signupStyles.label}>Password</label>
              <div className={signupStyles.inputContainer}>
                <span className={signupStyles.inputIcon}><Lock className="w-5 h-5" /></span>
                <input type={showPassword ? 'text' : 'password'} name="password" value={form.password}
                  onChange={handleChange} placeholder="Min 8 characters" required className={signupStyles.passwordInput} />
                <button type="button" onClick={() => setShowPassword((p) => !p)} className={signupStyles.passwordToggle}>
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className={signupStyles.label}>Confirm Password</label>
              <div className={signupStyles.inputContainer}>
                <span className={signupStyles.inputIcon}><Lock className="w-5 h-5" /></span>
                <input type={showConfirm ? 'text' : 'password'} name="confirmPassword" value={form.confirmPassword}
                  onChange={handleChange} placeholder="Repeat password" required className={signupStyles.passwordInput} />
                <button type="button" onClick={() => setShowConfirm((p) => !p)} className={signupStyles.passwordToggle}>
                  {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className={`${signupStyles.button} ${loading ? signupStyles.buttonDisabled : ''}`}>
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className={signupStyles.signInContainer}>
            <span className={signupStyles.signInText}>Already have an account? </span>
            <Link to="/login" className={signupStyles.signInLink}>Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;

