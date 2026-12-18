import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Brain, Eye, EyeOff, Lock, Mail, Sparkles, TrendingUp, CheckCircle2 } from 'lucide-react';
import BrandLogo from '../../components/BrandLogo';
import { useAuth } from '../../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password, remember });
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Unable to sign in. Please verify your credentials.');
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
          <Link
            to="/signup"
            style={{ fontSize: 13.5, fontWeight: 500, color: 'var(--color-primary)' }}
          >
            Create account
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
              Welcome back
            </h1>
            <p style={{ color: 'var(--color-text-secondary)', marginTop: 6 }}>
              Sign in to access your sentiment analytics, repeated issue rankings, and Hindsight AI memory.
            </p>
          </div>

          {error ? (
            <div className="alert alert-error" role="alert">
              <span>{error}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Email address
              </label>
              <div className="input-icon-wrap">
                <Mail size={16} className="input-icon-left" />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="form-input input-with-left"
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <label className="form-label" htmlFor="login-password">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--color-primary)' }}
                >
                  Forgot password?
                </Link>
              </div>
              <div className="input-icon-wrap">
                <Lock size={16} className="input-icon-left" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="form-input input-with-left input-with-right"
                  autoComplete="current-password"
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

            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                cursor: 'pointer',
                fontSize: 13,
                color: 'var(--color-text-secondary)',
              }}
            >
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>Remember me on this device</span>
            </label>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ padding: '11px 16px' }}>
              <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          <p style={{ textAlign: 'center', fontSize: 13.5, color: 'var(--color-text-secondary)' }}>
            New to FeedbackIQ?{' '}
            <Link to="/signup" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
              Create an account
            </Link>
          </p>
        </section>

        <footer
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 12,
            color: 'var(--color-text-muted)',
          }}
        >
          <span>Turn Customer Feedback Into Intelligent Decisions.</span>
          <span className="mono">FeedbackIQ</span>
        </footer>
      </main>

      <aside className="auth-showcase-side">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 12px',
              borderRadius: 'var(--radius-full)',
              background: 'rgba(79, 70, 229, 0.2)',
              color: '#C7D2FE',
              fontSize: 12.5,
              fontWeight: 500,
            }}
          >
            <Brain size={15} />
            <span>Groq AI + Hindsight Memory</span>
          </span>
          <span className="mono" style={{ fontSize: 12, color: '#9CA3AF' }}>
            Customer Intelligence
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 22, margin: 'auto 0' }}>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 32,
              lineHeight: 1.2,
              fontWeight: 700,
            }}
          >
            Stop reading thousands of tickets manually. Let FeedbackIQ remember and synthesize them.
          </h2>
          <p style={{ color: '#9CA3AF', fontSize: 15, lineHeight: 1.6 }}>
            Upload CSV exports from support desks, surveys, and app reviews. FeedbackIQ detects recurring problems, compares periods over time, and tracks every fix.
          </p>

          <div style={{ display: 'grid', gap: 12 }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid #263143',
                borderRadius: 10,
                padding: '14px 16px',
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
              }}
            >
              <Sparkles size={18} color="#818CF8" style={{ marginTop: 2, flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Structured Groq AI Synthesis</div>
                <div style={{ color: '#9CA3AF', fontSize: 13 }}>
                  Batched sentiment, topic extraction, severity scoring, and grounded recommendations.
                </div>
              </div>
            </div>

            <div
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid #263143',
                borderRadius: 10,
                padding: '14px 16px',
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
              }}
            >
              <TrendingUp size={18} color="#16A34A" style={{ marginTop: 2, flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Historical Comparison & Trends</div>
                <div style={{ color: '#9CA3AF', fontSize: 13 }}>
                  Track month-over-month and week-over-week sentiment and recurring issue shifts.
                </div>
              </div>
            </div>

            <div
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid #263143',
                borderRadius: 10,
                padding: '14px 16px',
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
              }}
            >
              <CheckCircle2 size={18} color="#F59E0B" style={{ marginTop: 2, flexShrink: 0 }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Persistent Hindsight Memory</div>
                <div style={{ color: '#9CA3AF', fontSize: 13 }}>
                  Retains past insights, recalls context across uploads, and answers natural-language queries.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 12.5, color: '#9CA3AF' }}>
          Protected with hashed passwords &amp; bearer token sessions.
        </div>
      </aside>
    </div>
  );
}
