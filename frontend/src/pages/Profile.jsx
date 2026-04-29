import { useEffect, useState } from 'react';
import { profileStyles } from '../assets/dummyStyles';
import { Edit2, Lock, Mail, Save, User, X } from 'lucide-react';
import axios from 'axios';

const API_BASE = 'http://localhost:4000/api';

const Profile = () => {
  const [user, setUser] = useState({ name: '', email: '' });
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: '', email: '' });
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem('token');
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    axios.get(`${API_BASE}/user/me`, { headers })
      .then((res) => {
        const u = res.data.user || res.data;
        setUser(u);
        setProfileForm({ name: u.name, email: u.email });
      })
      .catch(console.error);
  }, []);

  const handleProfileSave = async () => {
    setProfileError('');
    setProfileSuccess('');
    setLoading(true);
    try {
      const res = await axios.put(`${API_BASE}/user/profile`, profileForm, { headers });
      setUser(res.data.user);
      setEditingProfile(false);
      setProfileSuccess('Profile updated successfully.');
      setTimeout(() => setProfileSuccess(''), 3000);
    } catch (err) {
      setProfileError(err?.response?.data?.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await axios.put(`${API_BASE}/user/password`, {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      }, { headers });
      setPasswordSuccess('Password changed successfully.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => { setPasswordSuccess(''); setShowPasswordModal(false); }, 2000);
    } catch (err) {
      setPasswordError(err?.response?.data?.message || 'Failed to change password.');
    } finally {
      setLoading(false);
    }
  };

  const initial = user.name?.charAt(0)?.toUpperCase() || 'U';

  return (
    <div className={profileStyles.container}>
      <div className={profileStyles.mainContainer}>
        {/* Header */}
        <div className={profileStyles.header}>
          <div className={profileStyles.avatar}>
            <span className="text-3xl font-bold text-slate-800">{initial}</span>
          </div>
          <h1 className={profileStyles.userName}>{user.name || 'User'}</h1>
          <p className={profileStyles.userEmail}>{user.email}</p>
        </div>

        {/* Content */}
        <div className={profileStyles.content}>
          <div className={profileStyles.grid}>
            {/* Personal Info */}
            <div className={profileStyles.card}>
              <div className="flex justify-between items-center mb-4">
                <h2 className={profileStyles.cardTitle}>
                  <User className={profileStyles.icon} /> Personal Info
                </h2>
                {!editingProfile ? (
                  <button onClick={() => { setEditingProfile(true); setProfileError(''); setProfileSuccess(''); }}
                    className={profileStyles.editButton}>
                    <Edit2 className="w-4 h-4 inline mr-1" /> Edit
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button onClick={handleProfileSave} disabled={loading} className={profileStyles.editButton}>
                      <Save className="w-4 h-4 inline mr-1" /> Save
                    </button>
                    <button onClick={() => { setEditingProfile(false); setProfileForm({ name: user.name, email: user.email }); }}
                      className="text-[#C8C8FF]/70 hover:text-white font-medium text-sm">
                      <X className="w-4 h-4 inline" />
                    </button>
                  </div>
                )}
              </div>

              {profileSuccess && <p className="text-sm text-green-600 mb-3">{profileSuccess}</p>}
              {profileError && <p className={profileStyles.errorText}>{profileError}</p>}

              <div className="space-y-4">
                <div>
                  <label className={profileStyles.label}>Full Name</label>
                  {editingProfile ? (
                    <input value={profileForm.name} onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                      className={profileStyles.input} />
                  ) : (
                    <p className="text-white font-medium mt-1">{user.name}</p>
                  )}
                </div>
                <div>
                  <label className={profileStyles.label}>Email</label>
                  {editingProfile ? (
                    <input type="email" value={profileForm.email} onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                      className={profileStyles.input} />
                  ) : (
                    <p className="text-white font-medium mt-1">{user.email}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Security */}
            <div className={profileStyles.card}>
              <h2 className={profileStyles.cardTitle}>
                <Lock className={profileStyles.icon} /> Security
              </h2>
              <div className="space-y-3 mt-4">
                <div className={profileStyles.securityItem}>
                  <div>
                    <p className="font-medium text-white text-sm">Password</p>
                    <p className={profileStyles.securityText}>Last changed recently</p>
                  </div>
                  <button onClick={() => { setShowPasswordModal(true); setPasswordError(''); setPasswordSuccess(''); }}
                    className={profileStyles.changeButton}>
                    Change
                  </button>
                </div>
                <div className={profileStyles.securityItem}>
                  <div>
                    <p className="font-medium text-white text-sm">Email</p>
                    <p className={profileStyles.securityText}>{user.email}</p>
                  </div>
                  <Mail className="w-4 h-4 text-[#C8C8FF]/50" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Password Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className={profileStyles.modalContent}>
            <div className={profileStyles.modalHeader}>
              <h2 className={profileStyles.modalTitle}>Change Password</h2>
              <button onClick={() => setShowPasswordModal(false)}><X className="w-5 h-5 text-[#C8C8FF]/60" /></button>
            </div>

            {passwordSuccess && <p className="text-sm text-green-600 mb-3">{passwordSuccess}</p>}
            {passwordError && <p className={profileStyles.errorText}>{passwordError}</p>}

            <form onSubmit={handlePasswordChange} className="space-y-4 mt-4">
              {['currentPassword', 'newPassword', 'confirmPassword'].map((field) => (
                <div key={field}>
                  <label className={profileStyles.passwordLabel}>
                    {field === 'currentPassword' ? 'Current Password' : field === 'newPassword' ? 'New Password' : 'Confirm New Password'}
                  </label>
                  <input type="password" value={passwordForm[field]}
                    onChange={(e) => setPasswordForm((p) => ({ ...p, [field]: e.target.value }))}
                    className={profileStyles.input} required />
                </div>
              ))}
              <div className="flex gap-3 mt-2">
                <button type="submit" disabled={loading} className={profileStyles.buttonPrimary}>
                  {loading ? 'Saving...' : 'Update Password'}
                </button>
                <button type="button" onClick={() => setShowPasswordModal(false)} className={profileStyles.buttonSecondary}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;





