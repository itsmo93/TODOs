import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useLogin } from '../../hooks/useAuth';
import type { ErrorResponse } from '../../types';

export default function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState('');
  const loginMutation = useLogin();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setValidationError('');

    if (!email.includes('@')) {
      setValidationError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setValidationError('Password is required.');
      return;
    }

    loginMutation.mutate({ email, password });
  };

  const apiError = loginMutation.error
    ? axios.isAxiosError(loginMutation.error)
      ? (loginMutation.error.response?.data as ErrorResponse)?.message
      : 'An unexpected error occurred'
    : null;

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 400, margin: '0 auto', textAlign: 'left' }}>
      <h2 style={{ textAlign: 'center', marginBottom: 24 }}>Log In</h2>

      {apiError && (
        <div role="alert" style={{ color: '#dc2626', background: '#fef2f2', padding: '8px 12px', borderRadius: 6, marginBottom: 16 }}>
          {apiError}
        </div>
      )}

      {validationError && (
        <div role="alert" style={{ color: '#dc2626', background: '#fef2f2', padding: '8px 12px', borderRadius: 6, marginBottom: 16 }}>
          {validationError}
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
          style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }}
        />
      </div>

      <div style={{ marginBottom: 24 }}>
        <label htmlFor="password" style={{ display: 'block', marginBottom: 4, fontWeight: 500 }}>Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={{ width: '100%', padding: '8px 12px', borderRadius: 6, border: '1px solid var(--border)', boxSizing: 'border-box' }}
        />
      </div>

      <button
        type="submit"
        disabled={loginMutation.isPending}
        style={{
          width: '100%',
          padding: '10px 0',
          borderRadius: 6,
          border: 'none',
          background: 'var(--accent)',
          color: '#fff',
          fontWeight: 600,
          cursor: loginMutation.isPending ? 'not-allowed' : 'pointer',
          opacity: loginMutation.isPending ? 0.7 : 1,
        }}
      >
        {loginMutation.isPending ? 'Logging in…' : 'Log In'}
      </button>

      <p style={{ textAlign: 'center', marginTop: 16 }}>
        Don't have an account? <Link to="/register">Register</Link>
      </p>
    </form>
  );
}
