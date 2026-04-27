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
    <form onSubmit={handleSubmit} style={{ maxWidth: 400, margin: '0 auto', textAlign: 'left' }}>
      <h2 style={{ textAlign: 'center', marginBottom: 24 }}>Create Account</h2>

      {apiMessage && !apiFieldErrors && (
        <div role="alert" style={{ color: '#dc2626', background: '#fef2f2', padding: '8px 12px', borderRadius: 6, marginBottom: 16 }}>
          {apiMessage}
        </div>
      )}

      <div style={{ marginBottom: 16 }}>
        <label htmlFor="email" style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}>Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          aria-invalid={!!emailError}
          aria-describedby={emailError ? 'email-error' : undefined}
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: 6,
            border: `1px solid ${emailError ? '#dc2626' : 'var(--border)'}`,
            boxSizing: 'border-box',
          }}
        />
        {emailError && <p id="email-error" style={{ color: '#dc2626', fontSize: 14, margin: '4px 0 0' }}>{emailError}</p>}
      </div>

      <div style={{ marginBottom: 24 }}>
        <label htmlFor="password" style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}>Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          aria-invalid={!!passwordError}
          aria-describedby={passwordError ? 'password-error' : undefined}
          style={{
            width: '100%',
            padding: '8px 12px',
            borderRadius: 6,
            border: `1px solid ${passwordError ? '#dc2626' : 'var(--border)'}`,
            boxSizing: 'border-box',
          }}
        />
        {passwordError && <p id="password-error" style={{ color: '#dc2626', fontSize: 14, margin: '4px 0 0' }}>{passwordError}</p>}
      </div>

      <button
        type="submit"
        disabled={registerMutation.isPending}
        style={{
          width: '100%',
          padding: '10px 0',
          borderRadius: 6,
          border: 'none',
          background: 'var(--accent)',
          color: '#fff',
          fontWeight: 600,
          cursor: registerMutation.isPending ? 'not-allowed' : 'pointer',
          opacity: registerMutation.isPending ? 0.7 : 1,
        }}
      >
        {registerMutation.isPending ? 'Creating account…' : 'Register'}
      </button>

      <p style={{ textAlign: 'center', marginTop: 16 }}>
        Already have an account? <Link to="/login">Log In</Link>
      </p>
    </form>
  );
}
