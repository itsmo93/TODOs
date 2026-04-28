import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext, type AuthContextType } from '../../../context/AuthContextDef';
import AuthGuard from '../AuthGuard';
import { describe, it, expect, vi } from 'vitest';

function renderWithAuth(authValue: AuthContextType, initialRoute = '/') {
  return render(
    <AuthContext.Provider value={authValue}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route
            path="/"
            element={
              <AuthGuard>
                <div>Protected Content</div>
              </AuthGuard>
            }
          />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('AuthGuard', () => {
  it('renders children when user is authenticated', () => {
    renderWithAuth({
      token: 'valid-token',
      login: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: true,
    });

    expect(screen.getByText('Protected Content')).toBeInTheDocument();
  });

  it('redirects to /login when user is not authenticated', () => {
    renderWithAuth({
      token: null,
      login: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: false,
    });

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });

  it('does not render children when not authenticated', () => {
    renderWithAuth({
      token: null,
      login: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: false,
    });

    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });
});
