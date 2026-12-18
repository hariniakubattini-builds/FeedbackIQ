import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import { useAuth } from '../../context/AuthContext';

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await signup({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to create account.');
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
                AI Feedback Synthesizer
              </div>
            </div>
          </Link>
          <Link to="/login" style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--color-primary)' }}>
            Sign in
          </Link>
        </header>

        <section className="auth-form-box">
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 30,
                fontWeight: 700,
                letterSpacing: '-0.02em',
              }}
            >
              Create your account
            </h1>
            <p style={{ color: 'var(--color-text-secondary)', marginTop: 6 }}>
              Start turning raw customer feedback into prioritized actions and persistent AI insights.
            </p>
          </div>

          {error ? (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="signup-name">
                Full name
              </label>
              <div className="input-icon-wrap">
                <User size={16} className="input-icon-left" />
                <input
                  id="signup-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="form-input input-with-left"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="signup-email">
                Email address
              </label>
              <div className="input-icon-wrap">
                <Mail size={16} className="input-icon-left" />
                <input
                  id="signup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@company.com"
                  className="form-input input-with-left"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="signup-password">
                Password
              </label>
              <div className="input-icon-wrap">
                <Lock size={16} className="input-icon-left" />
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="form-input input-with-left input-with-right"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="input-action-right"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="signup-confirm">
                Confirm password
              </label>
              <div className="input-icon-wrap">
                <Lock size={16} className="input-icon-left" />
                <input
                  id="signup-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="form-input input-with-left"
                  autoComplete="new-password"
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ padding: '11px 16px' }}>
              <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
              Log in
            </Link>
          </p>
        </section>

        <footer style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
          FeedbackIQ — AI-Powered User Feedback Synthesizer
        </footer>
      </main>

      <aside className="auth-showcase-side">
        <div className="mono" style={{ fontSize: 12, color: '#9CA3AF' }}>
          WORKSPACE ONBOARDING
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18, margin: 'auto 0' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, lineHeight: 1.25 }}>
            From CSV upload to executive action plan in seconds.
          </h2>
          <p style={{ color: '#9CA3AF', fontSize: 15, lineHeight: 1.6 }}>
            Every uploaded dataset is stored cleanly in SQLite, synthesized by Groq, and remembered across time with Hindsight so recurring customer pain points never slip through the cracks.
          </p>
        </div>
        <div style={{ fontSize: 12.5, color: '#9CA3AF' }}>
          Built with React, FastAPI, SQLite, Groq &amp; Hindsight SDK.
        </div>
      </aside>
    </div>
  );
}
