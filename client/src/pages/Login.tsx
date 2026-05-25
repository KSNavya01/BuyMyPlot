import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import brandWordmark from '../assets/buymyplot-logo-extracted.png';
import './Auth.css';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isLoading, error, user, isAuthenticated, forgotPassword } = useAuth();
  const [activeTab, setActiveTab] = useState<'buyer' | 'seller'>('buyer');
  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    password: '',
  });
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStatus, setForgotStatus] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [socialMessage, setSocialMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const signupSuccess = (location.state as { signupSuccess?: string } | null)?.signupSuccess;
  const authError = submitError || error;

  useEffect(() => {
    if (isAuthenticated && user) {
      // Send each account type to its own dashboard after sign-in.
      navigate(user.userType === 'seller' ? '/seller-dashboard' : '/buyer-dashboard', {
        replace: true,
      });
    }
  }, [isAuthenticated, user, navigate]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.email.trim() && !formData.phone.trim()) {
      errors.email = 'Email or phone is required';
    } else if (formData.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Please enter a valid email';
    }

    if (!formData.password) {
      errors.password = 'Password is required';
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleForgotEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForgotEmail(e.target.value);
    setForgotError(null);
    setForgotStatus(null);
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotStatus(null);

    if (!forgotEmail.trim()) {
      setForgotError('Email is required to send a reset link.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(forgotEmail)) {
      setForgotError('Please enter a valid email address.');
      return;
    }

    try {
      const resetLink = await forgotPassword(forgotEmail.trim());
      setForgotStatus(`A password reset link has been created and sent. Use the link to reset your password: ${resetLink}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to send password reset link.';
      setForgotError(message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSocialMessage(null);

    if (!validateForm()) {
      return;
    }

    try {
      const identifier = formData.email.trim() || formData.phone.trim();
      await login(identifier, formData.password, activeTab);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Login failed';
      setSubmitError(errorMessage);
    }
  };

  const handleGoogleSignIn = (): void => {
    setSubmitError(null);
    setSocialMessage('Google sign-in is not available in this demo yet. Please use your email and password to log in, or sign up with a local account.');
  };

  const fillDemoCredentials = (type: 'buyer' | 'seller') => {
    setActiveTab(type);
    setFormData((prev) => ({
      ...prev,
      email: type === 'buyer' ? 'buyer@buymyplot.com' : 'seller@buymyplot.com',
      phone: '',
      password: type === 'buyer' ? 'Buyer@123' : 'Seller@123',
    }));
    setValidationErrors({});
    setSubmitError(null);
  };

  return (
    <div className="auth-container auth-shell login-shell">
      <div className="auth-card login-v2-card">
        <div className="login-v2-header">
          <div className="login-v2-tabs">
            <button
              type="button"
              className={activeTab === 'buyer' ? 'login-tab active' : 'login-tab'}
              onClick={() => setActiveTab('buyer')}
            >
              Buyer Login
            </button>
            <button
              type="button"
              className={activeTab === 'seller' ? 'login-tab active' : 'login-tab'}
              onClick={() => setActiveTab('seller')}
            >
              Seller Login
            </button>
          </div>

          <div className="login-v2-brand">
            <img src={brandWordmark} alt="BuyMyPlot" className="login-brand-wordmark" />
          </div>

          <div className="login-v2-welcome-copy">
            <h2>Welcome Back</h2>
            <p className="auth-subtitle">Sign in to your {activeTab} BuyMyPlot account and continue your premium property journey with luxury plots, curated dashboards, and fast access.</p>
          </div>
        </div>

        <div className="auth-form-container">
          {signupSuccess && <div className="auth-success">{signupSuccess}</div>}
          {authError && <div className="auth-error">{authError}</div>}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  className="auth-form-input"
                  placeholder="hello@buymyplot.com"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={isLoading}
                />
                {validationErrors.email && <span className="form-error">{validationErrors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="phone">Phone</label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  className="auth-form-input"
                  placeholder="Optional"
                  value={formData.phone}
                  onChange={handleChange}
                  disabled={isLoading}
                />
              </div>

              <div className="form-group full-width">
                <label htmlFor="password">Password</label>
                <div className="password-input-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    className="auth-form-input"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={isLoading}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {validationErrors.password && <span className="form-error">{validationErrors.password}</span>}
              </div>
            </div>

            <button type="submit" className="auth-submit-btn btn-full" disabled={isLoading}>
              {isLoading ? 'Signing in...' : 'Login'}
            </button>

            <button type="button" className="btn btn-secondary btn-full" disabled={isLoading} onClick={handleGoogleSignIn}>
              Continue with Google
            </button>

            <div className="demo-login-panel">
              <span>Demo access:</span>
              <div className="demo-login-actions">
                <button type="button" className="auth-link-small" onClick={() => fillDemoCredentials('buyer')} disabled={isLoading}>
                  Use Buyer Demo
                </button>
                <button type="button" className="auth-link-small" onClick={() => fillDemoCredentials('seller')} disabled={isLoading}>
                  Use Seller Demo
                </button>
              </div>
            </div>
          </form>

          {socialMessage && <div className="auth-info-message">{socialMessage}</div>}

          <div className="auth-footer-row">
            <button
              type="button"
              className="auth-link-small forgot-toggle"
              onClick={() => {
                setIsForgotOpen((prev) => !prev);
                setForgotError(null);
                setForgotStatus(null);
              }}
            >
              Forgot password?
            </button>
          </div>

          {isForgotOpen && (
            <div className="forgot-panel">
              {forgotError && <div className="alert alert-error">{forgotError}</div>}
              {forgotStatus && <div className="alert alert-success">{forgotStatus}</div>}
              <form onSubmit={handleForgotSubmit} className="auth-form">
                <div className="form-group">
                  <label htmlFor="forgotEmail">Enter your account email</label>
                  <input
                    type="email"
                    id="forgotEmail"
                    name="forgotEmail"
                    className="form-input"
                    placeholder="your-email@example.com"
                    value={forgotEmail}
                    onChange={handleForgotEmailChange}
                    disabled={isLoading}
                  />
                </div>
                <button type="submit" className="btn btn-secondary btn-full" disabled={isLoading}>
                  Send reset link
                </button>
              </form>
            </div>
          )}

          <div className="auth-footer">
            <p>
              Don't have an account yet? <Link to="/signup" className="auth-link">Create one</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
