import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  updateProfile,
} from 'firebase/auth';
import { auth } from '@/config/firebase';

const AuthContext = createContext(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Listen for auth state changes
  useEffect(() => {
    // If Firebase auth is not configured, skip and mark as not loading
    if (!auth) {
      setLoading(false);
      return;
    }

    // Handle redirect result (from signInWithRedirect)
    getRedirectResult(auth).catch((err) => {
      if (err.code && err.code !== 'auth/redirect-cancelled-by-user') {
        console.warn('Redirect sign-in error:', err.code);
      }
    });

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Store the token for API requests
        const token = await firebaseUser.getIdToken();
        localStorage.setItem('authToken', token);

        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: firebaseUser.displayName,
          photoURL: firebaseUser.photoURL,
          emailVerified: firebaseUser.emailVerified,
        });
      } else {
        localStorage.removeItem('authToken');
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Refresh token periodically (every 50 minutes, tokens expire at 60)
  useEffect(() => {
    if (!user || !auth) return;

    const interval = setInterval(async () => {
      try {
        const currentUser = auth.currentUser;
        if (currentUser) {
          const token = await currentUser.getIdToken(true);
          localStorage.setItem('authToken', token);
        }
      } catch (err) {
        console.error('Token refresh failed:', err);
      }
    }, 50 * 60 * 1000);

    return () => clearInterval(interval);
  }, [user]);

  const clearError = useCallback(() => setError(null), []);

  const login = useCallback(async (email, password) => {
    if (!auth) {
      setError('Authentication is not configured.');
      throw new Error('Authentication is not configured.');
    }
    try {
      setError(null);
      setLoading(true);
      const result = await signInWithEmailAndPassword(auth, email, password);
      const token = await result.user.getIdToken();
      localStorage.setItem('authToken', token);
      // Set user immediately so navigation works without waiting for onAuthStateChanged
      setUser({
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName,
        photoURL: result.user.photoURL,
        emailVerified: result.user.emailVerified,
      });
      return result.user;
    } catch (err) {
      const message = getAuthErrorMessage(err.code);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const signup = useCallback(async (email, password, displayName) => {
    if (!auth) {
      setError('Authentication is not configured.');
      throw new Error('Authentication is not configured.');
    }
    try {
      setError(null);
      setLoading(true);
      const result = await createUserWithEmailAndPassword(auth, email, password);

      if (displayName) {
        await updateProfile(result.user, { displayName });
      }

      const token = await result.user.getIdToken();
      localStorage.setItem('authToken', token);
      // Set user immediately so navigation works without waiting for onAuthStateChanged
      setUser({
        uid: result.user.uid,
        email: result.user.email,
        displayName: result.user.displayName || displayName,
        photoURL: result.user.photoURL,
        emailVerified: result.user.emailVerified,
      });
      return result.user;
    } catch (err) {
      const message = getAuthErrorMessage(err.code);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    if (!auth) {
      setError('Authentication is not configured.');
      throw new Error('Authentication is not configured.');
    }
    try {
      setError(null);
      setLoading(true);
      const provider = new GoogleAuthProvider();
      provider.addScope('email');
      provider.addScope('profile');
      // Try popup first, fall back to redirect if popup is blocked
      try {
        const result = await signInWithPopup(auth, provider);
        const token = await result.user.getIdToken();
        localStorage.setItem('authToken', token);
        // Set user immediately so navigation works without waiting for onAuthStateChanged
        setUser({
          uid: result.user.uid,
          email: result.user.email,
          displayName: result.user.displayName,
          photoURL: result.user.photoURL,
          emailVerified: result.user.emailVerified,
        });
        return result.user;
      } catch (popupErr) {
        if (popupErr.code === 'auth/popup-blocked' ||
            popupErr.code === 'auth/popup-closed-by-user' ||
            popupErr.code === 'auth/cancelled-popup-request') {
          // Popup failed — use redirect flow instead
          await signInWithRedirect(auth, provider);
          return null; // Page will redirect, result handled by onAuthStateChanged
        }
        throw popupErr;
      }
    } catch (err) {
      const message = getAuthErrorMessage(err.code);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      if (auth) {
        await signOut(auth);
      }
      localStorage.removeItem('authToken');
      setUser(null);
    } catch (err) {
      console.error('Logout error:', err);
      // Force clear even if signOut fails
      localStorage.removeItem('authToken');
      setUser(null);
    }
  }, []);

  const value = {
    user,
    loading,
    error,
    login,
    signup,
    loginWithGoogle,
    logout,
    clearError,
    isAuthenticated: !!user,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Map Firebase error codes to user-friendly messages
function getAuthErrorMessage(errorCode) {
  const errorMessages = {
    'auth/user-not-found': 'No account found with this email address.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password': 'Password should be at least 6 characters.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/too-many-requests': 'Too many attempts. Please try again later.',
    'auth/popup-closed-by-user': 'Sign-in popup was closed before completing.',
    'auth/cancelled-popup-request': 'Sign-in was cancelled.',
    'auth/network-request-failed': 'Network error. Please check your connection.',
    'auth/invalid-credential': 'Invalid credentials. Please try again.',
  };

  return errorMessages[errorCode] || 'An unexpected error occurred. Please try again.';
}

export default AuthContext;
