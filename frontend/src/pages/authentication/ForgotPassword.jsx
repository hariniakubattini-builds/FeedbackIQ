import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, Mail } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import { authService } from '../../services/authService';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.forgotPassword({
        email: email.trim(),
        new_password: newPassword,
      });
      setSuccess(res?.message || 'Password updated. You can now sign in with your new password.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-layout">
      <main className="auth-form-side">
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link to="/login" className="brand-link">
            <BrandLogo size={36} darkBg={false} />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 18 }}>
                FeedbackIQ
              </div>
              <div style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
                Account Recovery
              </div>
            </div>
          </Link>
          <Link to="/login" style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--color-primary)' }}>
            Back to Login
          </Link>
        </header>

        <section className="auth-form-box">
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 28,
                fontWeight: 700,
                letterSpacing: '-0.02em',
              }}
            >
              Reset your password
            </h1>
            <p style={{ color: 'var(--color-text-secondary)', marginTop: 6 }}>
              Enter your registered email and choose a new password for your FeedbackIQ account.
            </p>
          </div>

          {error ? (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
            </div>
          ) : null}

          {success ? (
            <div className="alert alert-success" role="status">
              <span>{success}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="reset-email">
                Account email
              </label>
              <div className="input-icon-wrap">
                <Mail size={16} className="input-icon-left" />
                <input
                  id="reset-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="form-input input-with-left"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reset-password">
                New password
              </label>
              <div className="input-icon-wrap">
                <Lock size={16} className="input-icon-left" />
                <input
                  id="reset-password"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="form-input input-with-left"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reset-confirm">
                Confirm new password
              </label>
              <div className="input-icon-wrap">
                <KeyRound size={16} className="input-icon-left" />
                <input
                  id="reset-confirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="form-input input-with-left"
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ padding: '11px 16px' }}>
              <span>{submitting ? 'Updating password...' : 'Reset Password'}</span>
            </button>
          </form>

          <Link
            to="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              fontSize: 13.5,
              color: 'var(--color-text-secondary)',
            }}
          >
            <ArrowLeft size={15} />
            <span>Return to Sign In</span>
          </Link>
        </section>

        <footer style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
          FeedbackIQ — Customer Intelligence Platform
        </footer>
      </main>

      <aside className="auth-showcase-side">
        <div className="mono" style={{ fontSize: 12, color: '#9CA3AF' }}>
          SECURITY &amp; ACCESS
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, margin: 'auto 0' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700 }}>
            Your historical customer memory stays safe.
          </h2>
          <p style={{ color: '#9CA3AF', fontSize: 15, lineHeight: 1.6 }}>
            Resetting your account password preserves all uploaded datasets, Groq AI synthesis records, action tracking tasks, and Hindsight persistent memories.
          </p>
        </div>
        <div style={{ fontSize: 12.5, color: '#9CA3AF' }}>
          Password hashes are stored securely in SQLite.
        </div>
      </aside>
    </div>
  );
}
