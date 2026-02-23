import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/config/api';
import {
  User,
  Mail,
  Building2,
  BarChart3,
  Target,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle,
  Crown,
  Flame,
  Calendar,
} from 'lucide-react';

const TARGET_COMPANIES = [
  'Google',
  'Amazon',
  'Meta',
  'Apple',
  'Microsoft',
  'Netflix',
  'Tesla',
  'Uber',
  'Airbnb',
  'Stripe',
  'Bloomberg',
  'Goldman Sachs',
  'JPMorgan',
  'Salesforce',
  'Adobe',
  'Oracle',
  'IBM',
  'Intel',
  'NVIDIA',
  'Other',
];

const EXPERIENCE_LEVELS = [
  { value: 'beginner', label: 'Beginner (0-1 years)' },
  { value: 'intermediate', label: 'Intermediate (1-3 years)' },
  { value: 'advanced', label: 'Advanced (3-7 years)' },
  { value: 'expert', label: 'Expert (7+ years)' },
];

export default function Profile() {
  const { user: firebaseUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form state
  const [displayName, setDisplayName] = useState('');
  const [targetCompany, setTargetCompany] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [dailyGoal, setDailyGoal] = useState(3);

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setFetchError('');
      const response = await api.get('/auth/me');
      const data = response.data;
      setProfile(data);

      // Populate form fields
      setDisplayName(data.display_name || '');
      setTargetCompany(data.target_company || '');
      setExperienceLevel(data.experience_level || '');
      setDailyGoal(data.daily_goal || 3);
    } catch (err) {
      setFetchError(
        err.response?.data?.detail || 'Failed to load profile. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    setSaveSuccess(false);

    try {
      const payload = {};

      // Only include fields that changed
      if (displayName !== (profile?.display_name || '')) {
        payload.display_name = displayName;
      }
      if (targetCompany !== (profile?.target_company || '')) {
        payload.target_company = targetCompany || null;
      }
      if (experienceLevel !== (profile?.experience_level || '')) {
        payload.experience_level = experienceLevel || null;
      }
      if (dailyGoal !== (profile?.daily_goal || 3)) {
        payload.daily_goal = dailyGoal;
      }

      if (Object.keys(payload).length === 0) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
        setSaving(false);
        return;
      }

      const response = await api.patch('/auth/me', payload);
      setProfile(response.data);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setSaveError(detail.map((d) => d.msg).join(', '));
      } else {
        setSaveError(detail || 'Failed to update profile. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
          <p className="text-sm text-surface-500 dark:text-surface-400">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="card p-8 max-w-md text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-lg font-semibold text-surface-900 dark:text-white mb-2">
            Unable to load profile
          </h2>
          <p className="text-sm text-surface-600 dark:text-surface-400 mb-4">
            {fetchError}
          </p>
          <button onClick={fetchProfile} className="btn-primary px-6 py-2">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
          Profile Settings
        </h1>
        <p className="mt-1 text-sm text-surface-600 dark:text-surface-400">
          Manage your account and interview prep preferences
        </p>
      </div>

      {/* User info card */}
      <div className="card p-6">
        <div className="flex items-center gap-4">
          {/* Avatar */}
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.display_name || 'User avatar'}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              (profile?.display_name || profile?.email || '?').charAt(0).toUpperCase()
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-semibold text-surface-900 dark:text-white truncate">
              {profile?.display_name || 'Unnamed User'}
            </h2>
            <p className="text-sm text-surface-500 dark:text-surface-400 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" />
              {profile?.email || firebaseUser?.email}
            </p>
          </div>

          {/* Plan badge */}
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${
            profile?.plan === 'premium'
              ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
              : profile?.plan === 'pro'
              ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
              : 'bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400'
          }`}>
            <Crown className="w-4 h-4" />
            {profile?.plan === 'premium' ? 'Premium' : profile?.plan === 'pro' ? 'Pro' : 'Free'}
          </div>
        </div>

        {/* Stats row */}
        <div className="mt-6 grid grid-cols-3 gap-4">
          <div className="text-center p-3 bg-surface-50 dark:bg-surface-800/50 rounded-lg">
            <div className="flex items-center justify-center gap-1.5 text-orange-500 mb-1">
              <Flame className="w-4 h-4" />
              <span className="text-lg font-bold">{profile?.streak_count || 0}</span>
            </div>
            <p className="text-xs text-surface-500 dark:text-surface-400">Current Streak</p>
          </div>
          <div className="text-center p-3 bg-surface-50 dark:bg-surface-800/50 rounded-lg">
            <div className="flex items-center justify-center gap-1.5 text-primary-500 mb-1">
              <Target className="w-4 h-4" />
              <span className="text-lg font-bold">{profile?.longest_streak || 0}</span>
            </div>
            <p className="text-xs text-surface-500 dark:text-surface-400">Longest Streak</p>
          </div>
          <div className="text-center p-3 bg-surface-50 dark:bg-surface-800/50 rounded-lg">
            <div className="flex items-center justify-center gap-1.5 text-emerald-500 mb-1">
              <Calendar className="w-4 h-4" />
              <span className="text-lg font-bold">
                {profile?.created_at
                  ? new Date(profile.created_at).toLocaleDateString('en-US', {
                      month: 'short',
                      year: 'numeric',
                    })
                  : '--'}
              </span>
            </div>
            <p className="text-xs text-surface-500 dark:text-surface-400">Member Since</p>
          </div>
        </div>
      </div>

      {/* Edit form */}
      <form onSubmit={handleSave}>
        <div className="card p-6 space-y-5">
          <h3 className="text-lg font-semibold text-surface-900 dark:text-white">
            Edit Profile
          </h3>

          {/* Alerts */}
          {saveError && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-600 dark:text-red-400">{saveError}</p>
            </div>
          )}

          {saveSuccess && (
            <div className="p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
              <p className="text-sm text-green-600 dark:text-green-400">Profile updated successfully.</p>
            </div>
          )}

          {/* Display Name */}
          <div>
            <label htmlFor="displayName" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Display Name
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                maxLength={100}
                className="input-field pl-10"
              />
            </div>
          </div>

          {/* Target Company */}
          <div>
            <label htmlFor="targetCompany" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Target Company
            </label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <select
                id="targetCompany"
                value={targetCompany}
                onChange={(e) => setTargetCompany(e.target.value)}
                className="input-field pl-10 appearance-none"
              >
                <option value="">Select a company</option>
                {TARGET_COMPANIES.map((company) => (
                  <option key={company} value={company}>
                    {company}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Experience Level */}
          <div>
            <label htmlFor="experienceLevel" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Experience Level
            </label>
            <div className="relative">
              <BarChart3 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <select
                id="experienceLevel"
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="input-field pl-10 appearance-none"
              >
                <option value="">Select your level</option>
                {EXPERIENCE_LEVELS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Daily Goal */}
          <div>
            <label htmlFor="dailyGoal" className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1.5">
              Daily Problem Goal
            </label>
            <div className="relative">
              <Target className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
              <input
                id="dailyGoal"
                type="number"
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Math.max(1, Math.min(50, parseInt(e.target.value) || 1)))}
                min={1}
                max={50}
                className="input-field pl-10"
              />
            </div>
            <p className="mt-1 text-xs text-surface-500 dark:text-surface-400">
              How many problems you want to solve each day (1-50)
            </p>
          </div>

          {/* Save button */}
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary px-6 py-2.5 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>

      {/* Account section */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold text-surface-900 dark:text-white mb-4">
          Account
        </h3>

        <div className="space-y-4">
          {/* Plan info */}
          <div className="flex items-center justify-between p-4 bg-surface-50 dark:bg-surface-800/50 rounded-lg">
            <div>
              <p className="text-sm font-medium text-surface-900 dark:text-white">
                Current Plan
              </p>
              <p className="text-sm text-surface-500 dark:text-surface-400 mt-0.5">
                {profile?.plan === 'premium' || profile?.plan === 'pro'
                  ? 'You have full access to all features.'
                  : 'Upgrade to unlock unlimited problems and AI features.'}
              </p>
            </div>
            {profile?.plan !== 'pro' && profile?.plan !== 'premium' && (
              <button className="btn-primary px-4 py-2 text-sm flex items-center gap-1.5 flex-shrink-0">
                <Crown className="w-4 h-4" />
                Upgrade to Pro
              </button>
            )}
            {(profile?.plan === 'pro' || profile?.plan === 'premium') && (
              <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${
                profile?.plan === 'premium'
                  ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400'
                  : 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
              }`}>
                <Crown className="w-4 h-4" />
                Active
              </span>
            )}
          </div>

          {/* Email info (read-only) */}
          <div className="flex items-center justify-between p-4 bg-surface-50 dark:bg-surface-800/50 rounded-lg">
            <div>
              <p className="text-sm font-medium text-surface-900 dark:text-white">
                Email Address
              </p>
              <p className="text-sm text-surface-500 dark:text-surface-400 mt-0.5">
                {profile?.email || firebaseUser?.email}
              </p>
            </div>
            <span className="text-xs text-surface-400 dark:text-surface-500">
              Managed by Firebase
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
