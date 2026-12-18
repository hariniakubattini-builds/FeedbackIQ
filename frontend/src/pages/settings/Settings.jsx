import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  KeyRound,
  LogOut,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import ChartCard from '../../components/ChartCard';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import { feedbackService } from '../../services/feedbackService';

export default function Settings() {
  const { user, setUser, dateRange, setDateRange, logout } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [role, setRole] = useState(user?.role || 'Product Lead');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  const [dataMsg, setDataMsg] = useState('');
  const [dataErr, setDataErr] = useState('');
  const [busyData, setBusyData] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);
    try {
      const updated = await authService.updateProfile({
        full_name: fullName.trim(),
        role: role.trim(),
      });
      setUser(updated);
      setProfileMsg('Profile information updated.');
    } catch (err) {
      setProfileErr(err.message || 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    if (newPassword.length < 6) {
      setPwdErr('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdErr('New passwords do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      await authService.updatePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPwdMsg('Password changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwdErr(err.message || 'Unable to update password.');
    } finally {
      setSavingPwd(false);
    }
  };

  const handleLoadSample = async () => {
    setBusyData(true);
    setDataMsg('');
    setDataErr('');
    try {
      const res = await feedbackService.loadSampleDataset();
      setDataMsg(`Sample dataset loaded (${res.rows_imported} records). Visit Dashboard to inspect.`);
    } catch (err) {
      setDataErr(err.message || 'Unable to load sample data.');
    } finally {
      setBusyData(false);
    }
  };

  const handleClearData = async (scope) => {
    setBusyData(true);
    setDataMsg('');
    setDataErr('');
    try {
      await feedbackService.clearAllData(scope);
      setDataMsg(
        scope === 'sample'
          ? 'Sample demo records cleared.'
          : 'All workspace feedback, analysis, and action records cleared.'
      );
    } catch (err) {
      setDataErr(err.message || 'Unable to clear data.');
    } finally {
      setBusyData(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>Manage your user profile, password, dashboard preferences, and SQLite dataset storage.</p>
        </div>
        <button type="button" className="btn btn-danger" onClick={handleLogout}>
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>

      <section className="grid-2">
        <ChartCard title="User Profile &amp; Account" subtitle="Update your name and role shown across FeedbackIQ">
          {profileMsg ? (
            <div className="alert alert-success" style={{ marginBottom: 12 }}>
              <CheckCircle2 size={16} />
              <span>{profileMsg}</span>
            </div>
          ) : null}
          {profileErr ? (
            <div className="alert alert-error" style={{ marginBottom: 12 }}>
              <AlertCircle size={16} />
              <span>{profileErr}</span>
            </div>
          ) : null}

          <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input className="form-input" value={user?.email || ''} disabled />
            </div>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                className="form-input"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Role / Team</label>
              <input
                className="form-input"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <User size={15} />
              <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </form>
        </ChartCard>

        <ChartCard title="Password Update" subtitle="Change your account password">
          {pwdMsg ? (
            <div className="alert alert-success" style={{ marginBottom: 12 }}>
              <CheckCircle2 size={16} />
              <span>{pwdMsg}</span>
            </div>
          ) : null}
          {pwdErr ? (
            <div className="alert alert-error" style={{ marginBottom: 12 }}>
              <AlertCircle size={16} />
              <span>{pwdErr}</span>
            </div>
          ) : null}

          <form onSubmit={handleUpdatePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                className="form-input"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                className="form-input"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                className="form-input"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={savingPwd}>
              <KeyRound size={15} />
              <span>{savingPwd ? 'Updating...' : 'Update Password'}</span>
            </button>
          </form>
        </ChartCard>
      </section>

      <section className="grid-2">
        <ChartCard title="Dashboard Preferences" subtitle="Configure default reporting window">
          <div className="form-group">
            <label className="form-label">Default Date Range</label>
            <select
              className="form-select"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
              <option value="all">All available dates</option>
            </select>
          </div>
        </ChartCard>

        <ChartCard title="Data Management" subtitle="Manage sample demo data or reset SQLite workspace datasets">
          {dataMsg ? (
            <div className="alert alert-success" style={{ marginBottom: 12 }}>
              <CheckCircle2 size={16} />
              <span>{dataMsg}</span>
            </div>
          ) : null}
          {dataErr ? (
            <div className="alert alert-error" style={{ marginBottom: 12 }}>
              <AlertCircle size={16} />
              <span>{dataErr}</span>
            </div>
          ) : null}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busyData}
              onClick={handleLoadSample}
            >
              <Sparkles size={15} color="#4F46E5" />
              <span>Load Sample Dataset</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={busyData}
              onClick={() => handleClearData('sample')}
            >
              <Database size={15} />
              <span>Remove Sample Data Only</span>
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={busyData}
              onClick={() => handleClearData('all')}
            >
              <Trash2 size={15} />
              <span>Reset All Workspace Data</span>
            </button>
          </div>
        </ChartCard>
      </section>
    </div>
  );
}
