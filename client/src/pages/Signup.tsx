import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import './Auth.css';

const Signup: React.FC = () => {
  const navigate = useNavigate();
  const { signup, isLoading, error } = useAuth();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    userType: 'buyer' as 'buyer' | 'seller',
  });
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const validatePasswordStrength = (password: string): boolean => {
    return password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = 'Name is required';
    } else if (formData.name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Please enter a valid email';
    }

    if (!formData.password) {
      errors.password = 'Password is required';
    } else if (!validatePasswordStrength(formData.password)) {
      errors.password = 'Password must be at least 8 characters with uppercase, lowercase, and number';
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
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

  const handleUserTypeChange = (type: 'buyer' | 'seller') => {
    setFormData(prev => ({
      ...prev,
      userType: type,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateForm()) {
      return;
    }

    try {
      await signup(formData.email.trim(), formData.password, formData.name.trim(), formData.userType, formData.phone.trim());
      navigate('/login', {
        state: {
          signupSuccess: 'Account created successfully. Please log in with your new credentials.',
        },
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Signup failed';
      setSubmitError(errorMessage);
    }
  };

    return (
    <div className="auth-container auth-shell signup-shell">
      <div className="auth-bg-decor">
        <div className="blob blob-1"></div>
        <div className="blob blob-2"></div>
        <div className="blob blob-3"></div>
      </div>
      <div className="auth-card">
        <div className="auth-card-grid">
          <div className="auth-side-panel auth-side-signup">
            <div className="side-overlay" />
            <div className="side-content">
              <span className="panel-badge">Get started</span>
              <h2>Create your buyer or seller profile.</h2>
              <p>Join BuyMyPlot (by EliteNest) for smart plot search, verified seller tools, and AI-powered lead matching.</p>
              <div className="side-feature-list">
                <span>• Upload plots with dimensions and maps</span>
                <span>• Save favorite properties</span>
                <span>• Access secure transaction tools</span>
              </div>
              <div className="panel-cta">
                <p>Already have an account?</p>
                <Link to="/login" className="auth-link">Login here</Link>
              </div>
            </div>
          </div>

          <div className="auth-form-wrapper auth-glass-panel">
            <div className="auth-form-top">
              <div className="auth-tabs">
                <button
                  type="button"
                  className={formData.userType === 'buyer' ? 'auth-tab active' : 'auth-tab'}
                  onClick={() => handleUserTypeChange('buyer')}
                >
                  Buyer
                </button>
                <button
                  type="button"
                  className={formData.userType === 'seller' ? 'auth-tab active' : 'auth-tab'}
                  onClick={() => handleUserTypeChange('seller')}
                >
                  Seller
                </button>
              </div>
              <div>
                <h1>Create Account</h1>
                <p className="auth-subtitle">Sign up as a {formData.userType} and start listing or discovering plots.</p>
              </div>
            </div>

            {submitError && <div className="alert alert-error">{submitError}</div>}
            {error && <div className="alert alert-error">{error}</div>}

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="name">Full Name</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    className="form-input"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={isLoading}
                  />
                  {validationErrors.name && <span className="form-error">{validationErrors.name}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    className="form-input"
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
                    className="form-input"
                    placeholder="Enter your phone"
                    value={formData.phone}
                    onChange={handleChange}
                    disabled={isLoading}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="password">Password</label>
                  <div className="password-input-wrap">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="password"
                      name="password"
                      className="form-input"
                      placeholder="Min. 8 chars, uppercase, lowercase, number"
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

                <div className="form-group full-width">
                  <label htmlFor="confirmPassword">Confirm Password</label>
                  <div className="password-input-wrap">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      id="confirmPassword"
                      name="confirmPassword"
                      className="form-input"
                      placeholder="Confirm your password"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      disabled={isLoading}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showConfirmPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {validationErrors.confirmPassword && <span className="form-error">{validationErrors.confirmPassword}</span>}
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-full" disabled={isLoading}>
                {isLoading ? 'Creating account...' : 'Sign Up'}
              </button>
            </form>

            <div className="auth-footer">
              <p>
                Already have an account?{' '}
                <Link to="/login" className="auth-link">
                  Login
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
