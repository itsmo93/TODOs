import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useRegister } from '../../hooks/useAuth';
import type { ErrorResponse } from '../../types';

export default function RegisterForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const registerMutation = useRegister();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!email.includes('@')) {
      errors.email = 'Please enter a valid email address.';
    }
    if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setValidationErrors({});
    registerMutation.mutate({ email, password });
  };

  const apiErrorResponse = registerMutation.error
    ? axios.isAxiosError(registerMutation.error)
      ? (registerMutation.error.response?.data as ErrorResponse)
      : null
    : null;

  const apiMessage = apiErrorResponse?.message ?? (registerMutation.error ? 'An unexpected error occurred' : null);
  const apiFieldErrors = apiErrorResponse?.errors;

  const emailError = validationErrors.email ?? apiFieldErrors?.email?.[0];
  const passwordError = validationErrors.password ?? apiFieldErrors?.password?.[0];

  return (
    <div className="card shadow-sm" style={{ maxWidth: 420, width: '100%' }}>
      <div className="card-body p-4">
        <h2 className="card-title text-center mb-4">Create Account</h2>

        {apiMessage && !apiFieldErrors && (
          <div className="alert alert-danger" role="alert">
            {apiMessage}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="email" className="form-label">Email</label>
            <input
              id="email"
              type="email"
              className={`form-control ${emailError ? 'is-invalid' : ''}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              aria-invalid={!!emailError}
              aria-describedby={emailError ? 'email-error' : undefined}
            />
            {emailError && <div id="email-error" className="invalid-feedback">{emailError}</div>}
          </div>

          <div className="mb-4">
            <label htmlFor="password" className="form-label">Password</label>
            <input
              id="password"
              type="password"
              className={`form-control ${passwordError ? 'is-invalid' : ''}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              aria-invalid={!!passwordError}
              aria-describedby={passwordError ? 'password-error' : undefined}
            />
            {passwordError && <div id="password-error" className="invalid-feedback">{passwordError}</div>}
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100"
            disabled={registerMutation.isPending}
          >
            {registerMutation.isPending ? 'Creating account…' : 'Register'}
          </button>
        </form>

        <p className="text-center mt-3 mb-0">
          Already have an account? <Link to="/login">Log In</Link>
        </p>
      </div>
    </div>
  );
}
