import { useContext } from 'react';
import AuthContext from '@/contexts/AuthContext';

/**
 * Convenience hook that consumes the AuthContext.
 *
 * Throws an error when called outside of an <AuthProvider> so that
 * misuse is caught early during development.
 *
 * @returns {object} The full auth context value — user, login, signup,
 *   loginWithGoogle, logout, loading, error, clearError, isAuthenticated.
 */
export default function useAuth() {
  const context = useContext(AuthContext);

  if (context === null || context === undefined) {
    throw new Error(
      'useAuth must be used within an <AuthProvider>. ' +
      'Wrap your component tree with <AuthProvider> in your app root.',
    );
  }

  return context;
}
