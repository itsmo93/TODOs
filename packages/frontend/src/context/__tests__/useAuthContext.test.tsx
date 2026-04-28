import { renderHook } from '@testing-library/react';
import { useAuthContext } from '../useAuthContext';
import { AuthContext, type AuthContextType } from '../AuthContextDef';
import { describe, it, expect, vi } from 'vitest';
import type { ReactNode } from 'react';

describe('useAuthContext', () => {
  it('returns the auth context when used within a provider', () => {
    const mockAuth: AuthContextType = {
      token: 'test-token',
      login: vi.fn(),
      logout: vi.fn(),
      isAuthenticated: true,
    };

    const wrapper = ({ children }: { children: ReactNode }) => (
      <AuthContext.Provider value={mockAuth}>{children}</AuthContext.Provider>
    );

    const { result } = renderHook(() => useAuthContext(), { wrapper });

    expect(result.current.token).toBe('test-token');
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.login).toBe(mockAuth.login);
    expect(result.current.logout).toBe(mockAuth.logout);
  });

  it('throws an error when used outside of AuthProvider', () => {
    expect(() => {
      renderHook(() => useAuthContext());
    }).toThrow('useAuthContext must be used within an AuthProvider');
  });
});
