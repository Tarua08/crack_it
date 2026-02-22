import { useState, useCallback } from 'react';
import api from '@/config/api';

/**
 * Hook for managing study plans: generating, listing, loading details,
 * and updating progress. All API calls go through the shared axios
 * instance which handles auth tokens automatically.
 */
export default function useStudyPlan() {
  // ---------- state ----------
  const [plans, setPlans] = useState([]);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  // ---------- generate ----------

  /**
   * Generate a new study plan.
   *
   * @param {{ target_company: string, days_available: number, experience_level: string }} config
   * @returns {Promise<object|null>} The created plan or null on error.
   */
  const generatePlan = useCallback(async (config) => {
    setGenerating(true);
    setError(null);

    try {
      const response = await api.post('/study-plans/generate', config);
      const plan = response.data?.data;

      if (plan) {
        setCurrentPlan(plan);
        // Prepend to plans list (without full plan_data for list view)
        setPlans((prev) => [
          {
            id: plan.id,
            title: plan.title,
            target_company_id: plan.target_company_id,
            target_company_name: plan.target_company_name,
            total_days: plan.total_days,
            experience_level: plan.experience_level,
            status: plan.status,
            current_day: plan.current_day,
            created_at: plan.created_at,
          },
          ...prev,
        ]);
      }

      return plan;
    } catch (err) {
      console.error('Failed to generate study plan:', err);
      const message =
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Failed to generate study plan. Please try again.';
      setError(message);
      return null;
    } finally {
      setGenerating(false);
    }
  }, []);

  // ---------- load list ----------

  /**
   * Load all study plans for the authenticated user.
   */
  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get('/study-plans');
      const data = response.data?.data;

      if (data && data.plans) {
        setPlans(data.plans);
      } else {
        setPlans([]);
      }
    } catch (err) {
      console.error('Failed to load study plans:', err);
      setError(
        err.response?.data?.detail ||
        'Failed to load study plans. Please try again.'
      );
      setPlans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // ---------- load single ----------

  /**
   * Load full details of a single study plan (including plan_data).
   *
   * @param {string} id - The plan UUID.
   * @returns {Promise<object|null>}
   */
  const loadPlan = useCallback(async (id) => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get(`/study-plans/${id}`);
      const plan = response.data?.data;

      if (plan) {
        setCurrentPlan(plan);
      }

      return plan;
    } catch (err) {
      console.error('Failed to load study plan:', err);
      setError(
        err.response?.data?.detail ||
        'Failed to load study plan. Please try again.'
      );
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  // ---------- update progress ----------

  /**
   * Update progress (current_day and/or status) of a study plan.
   *
   * @param {string} planId - The plan UUID.
   * @param {{ current_day?: number, status?: string }} data
   * @returns {Promise<object|null>}
   */
  const updateProgress = useCallback(async (planId, data) => {
    setError(null);

    try {
      const response = await api.patch(`/study-plans/${planId}/progress`, data);
      const updated = response.data?.data;

      if (updated) {
        setCurrentPlan(updated);
        // Update in plans list too
        setPlans((prev) =>
          prev.map((p) =>
            p.id === planId
              ? {
                  ...p,
                  current_day: updated.current_day,
                  status: updated.status,
                }
              : p
          )
        );
      }

      return updated;
    } catch (err) {
      console.error('Failed to update progress:', err);
      setError(
        err.response?.data?.detail ||
        'Failed to update progress. Please try again.'
      );
      return null;
    }
  }, []);

  // ---------- clear ----------

  const clearError = useCallback(() => setError(null), []);
  const clearCurrentPlan = useCallback(() => setCurrentPlan(null), []);

  return {
    plans,
    currentPlan,
    loading,
    generating,
    error,
    generatePlan,
    loadPlans,
    loadPlan,
    updateProgress,
    clearError,
    clearCurrentPlan,
  };
}
