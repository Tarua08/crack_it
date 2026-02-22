/**
 * Tests for the useAuth hook.
 *
 * Tests:
 * - useAuth returns the auth context when inside AuthProvider
 * - useAuth throws when used outside AuthProvider
 * - Auth context value shape (user, login, logout, etc.)
 */

import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// ── Mock Firebase modules ────────────────────────────────────────────
// We must mock these before importing AuthContext since it imports from
// firebase/auth at module load time.

const mockOnAuthStateChanged = vi.fn((auth, callback) => {
  // Simulate no user initially
  callback(null);
  return vi.fn(); // unsubscribe
});

vi.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  onAuthStateChanged: (...args) => mockOnAuthStateChanged(...args),
  GoogleAuthProvider: vi.fn().mockImplementation(() => ({
    addScope: vi.fn(),
  })),
  signInWithPopup: vi.fn(),
  updateProfile: vi.fn(),
  getAuth: vi.fn(() => ({
    currentUser: null,
  })),
}));

vi.mock('@/config/firebase', () => ({
  auth: {
    currentUser: null,
  },
  default: {},
}));

// ── Import after mocks ──────────────────────────────────────────────
import { AuthProvider } from '@/contexts/AuthContext';
import useAuth from '@/hooks/useAuth';
import AuthContext from '@/contexts/AuthContext';

// ── Tests ────────────────────────────────────────────────────────────

describe('useAuth hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('throws when used outside of AuthProvider', () => {
    // renderHook without a wrapper means no AuthProvider
    // We need to suppress the console.error from React
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      renderHook(() => useAuth());
    }).toThrow(/useAuth must be used within an <AuthProvider>/);

    consoleError.mockRestore();
  });

  it('returns auth context value when inside AuthProvider', () => {
    const wrapper = ({ children }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current).toBeDefined();
    expect(result.current).toHaveProperty('user');
    expect(result.current).toHaveProperty('loading');
    expect(result.current).toHaveProperty('error');
    expect(result.current).toHaveProperty('login');
    expect(result.current).toHaveProperty('signup');
    expect(result.current).toHaveProperty('logout');
    expect(result.current).toHaveProperty('loginWithGoogle');
    expect(result.current).toHaveProperty('clearError');
    expect(result.current).toHaveProperty('isAuthenticated');
  });

  it('returns login as a function', () => {
    const wrapper = ({ children }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(typeof result.current.login).toBe('function');
  });

  it('returns logout as a function', () => {
    const wrapper = ({ children }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(typeof result.current.logout).toBe('function');
  });

  it('returns signup as a function', () => {
    const wrapper = ({ children }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(typeof result.current.signup).toBe('function');
  });

  it('starts with user as null when no Firebase user', () => {
    const wrapper = ({ children }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    // Since we mocked onAuthStateChanged to call callback(null),
    // user should be null.
    expect(result.current.user).toBeNull();
  });

  it('sets isAuthenticated to false when no user', () => {
    const wrapper = ({ children }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isAuthenticated).toBe(false);
  });

  it('provides clearError function that resets error state', async () => {
    const wrapper = ({ children }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    // clearError should be callable without error
    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeNull();
  });

  it('sets user when Firebase reports authenticated user', async () => {
    const mockUser = {
      uid: 'test-uid-123',
      email: 'test@example.com',
      displayName: 'Test User',
      photoURL: null,
      emailVerified: true,
      getIdToken: vi.fn().mockResolvedValue('mock-token-abc'),
    };

    // Override onAuthStateChanged to simulate a logged-in user
    mockOnAuthStateChanged.mockImplementationOnce((auth, callback) => {
      callback(mockUser);
      return vi.fn();
    });

    const wrapper = ({ children }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    const { result } = renderHook(() => useAuth(), { wrapper });

    // Wait for the async state update
    await vi.waitFor(() => {
      expect(result.current.user).not.toBeNull();
    });

    expect(result.current.user.uid).toBe('test-uid-123');
    expect(result.current.user.email).toBe('test@example.com');
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('stores token in localStorage when user is authenticated', async () => {
    const mockUser = {
      uid: 'test-uid-123',
      email: 'test@example.com',
      displayName: 'Test User',
      photoURL: null,
      emailVerified: true,
      getIdToken: vi.fn().mockResolvedValue('mock-token-stored'),
    };

    mockOnAuthStateChanged.mockImplementationOnce((auth, callback) => {
      callback(mockUser);
      return vi.fn();
    });

    const wrapper = ({ children }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    renderHook(() => useAuth(), { wrapper });

    await vi.waitFor(() => {
      expect(localStorage.getItem('authToken')).toBe('mock-token-stored');
    });
  });

  it('clears localStorage token when user logs out (no user)', async () => {
    // First set a token
    localStorage.setItem('authToken', 'some-old-token');

    // Simulate no user (logged out)
    mockOnAuthStateChanged.mockImplementationOnce((auth, callback) => {
      callback(null);
      return vi.fn();
    });

    const wrapper = ({ children }) => (
      <AuthProvider>{children}</AuthProvider>
    );

    renderHook(() => useAuth(), { wrapper });

    await vi.waitFor(() => {
      expect(localStorage.getItem('authToken')).toBeNull();
    });
  });
});
