import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider } from '../AuthContext';
import { useAuthContext } from '../useAuthContext';
import { describe, it, expect, beforeEach } from 'vitest';

function TestConsumer() {
  const { token, isAuthenticated, login, logout } = useAuthContext();

  return (
    <div>
      <span data-testid="token">{token ?? 'null'}</span>
      <span data-testid="authenticated">{String(isAuthenticated)}</span>
      <button onClick={() => login('test-token')}>Login</button>
      <button onClick={logout}>Logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('provides null token when no token in localStorage', () => {
    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    expect(screen.getByTestId('token')).toHaveTextContent('null');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
  });

  it('reads initial token from localStorage', () => {
    localStorage.setItem('token', 'stored-token');

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    expect(screen.getByTestId('token')).toHaveTextContent('stored-token');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
  });

  it('sets token and localStorage on login', async () => {
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: /login/i }));

    expect(screen.getByTestId('token')).toHaveTextContent('test-token');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    expect(localStorage.getItem('token')).toBe('test-token');
  });

  it('clears token and localStorage on logout', async () => {
    const user = userEvent.setup();
    localStorage.setItem('token', 'existing-token');

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: /logout/i }));

    expect(screen.getByTestId('token')).toHaveTextContent('null');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('responds to auth:logout window event', () => {
    localStorage.setItem('token', 'existing-token');

    render(
      <AuthProvider>
        <TestConsumer />
      </AuthProvider>,
    );

    expect(screen.getByTestId('token')).toHaveTextContent('existing-token');

    act(() => {
      window.dispatchEvent(new Event('auth:logout'));
    });

    expect(screen.getByTestId('token')).toHaveTextContent('null');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
  });
});
