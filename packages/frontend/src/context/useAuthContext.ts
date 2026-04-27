import { useContext } from 'react';
import { AuthContext, type AuthContextType } from './AuthContextDef';

export function useAuthContext(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
