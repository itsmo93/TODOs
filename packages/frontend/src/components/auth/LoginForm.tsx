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
    <div className="card shadow-sm" style={{ maxWidth: 420, width: '100%' }}>
      <div className="card-body p-4">
        <h2 className="card-title text-center mb-4">Log In</h2>

        {apiError && (
          <div className="alert alert-danger" role="alert">
            {apiError}
          </div>
        )}

        {validationError && (
          <div className="alert alert-danger" role="alert">
            {validationError}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="email" className="form-label">Email</label>
            <input
              id="email"
              type="email"
              className="form-control"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="mb-4">
            <label htmlFor="password" className="form-label">Password</label>
            <input
              id="password"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary w-100"
            disabled={loginMutation.isPending}
          >
            {loginMutation.isPending ? 'Logging in…' : 'Log In'}
          </button>
        </form>

        <p className="text-center mt-3 mb-0">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  );
}
