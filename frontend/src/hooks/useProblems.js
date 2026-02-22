import { useState, useEffect, useCallback, useRef } from 'react';
import api from '@/config/api';

/**
 * Hook for fetching and managing the problems list with pagination,
 * filtering, and search. Auto-fetches on mount and whenever the
 * active filters or page change.
 */
export default function useProblems() {
  // ---------- state ----------
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // filters
  const [filters, setFilters] = useState({
    difficulty: 'all',
    topic: 'all',
    status: 'all',
    search: '',
  });

  // Debounce timer ref for search
  const debounceRef = useRef(null);

  // ---------- fetch ----------
  const fetchProblems = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);

    try {
      const query = {};

      // pagination
      query.page = params.page || page;
      query.page_size = 20;

      // filters — only attach non-"all" values
      const activeFilters = params.filters || filters;

      if (activeFilters.difficulty && activeFilters.difficulty !== 'all') {
        query.difficulty = activeFilters.difficulty;
      }
      if (activeFilters.topic && activeFilters.topic !== 'all') {
        query.topic = activeFilters.topic;
      }
      if (activeFilters.status && activeFilters.status !== 'all') {
        query.status = activeFilters.status;
      }
      if (activeFilters.search && activeFilters.search.trim() !== '') {
        query.search = activeFilters.search.trim();
      }

      const response = await api.get('/problems', { params: query });
      const data = response.data;

      // Handle both wrapped { status, data: {...} } and flat { problems, total, ... } formats
      const payload = data.data || data;
      setProblems(payload.problems || []);
      setTotalPages(payload.total_pages || 1);
      setTotal(payload.total || 0);
    } catch (err) {
      console.error('Failed to fetch problems:', err);
      setError(err.response?.data?.message || 'Failed to load problems. Please try again.');
      setProblems([]);
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  // ---------- helpers ----------

  /** Update a single filter key and reset to page 1. */
  const setFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  /** Set search with debounce (350ms). */
  const setSearch = useCallback((value) => {
    // Update the displayed value immediately
    setFilters((prev) => ({ ...prev, search: value }));

    // Debounce the actual fetch
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      setPage(1);
    }, 350);
  }, []);

  /** Reset all filters and go back to page 1. */
  const resetFilters = useCallback(() => {
    setFilters({ difficulty: 'all', topic: 'all', status: 'all', search: '' });
    setPage(1);
  }, []);

  // ---------- effects ----------

  // Fetch whenever page or filters change
  useEffect(() => {
    fetchProblems();
  }, [fetchProblems]);

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, []);

  return {
    problems,
    loading,
    error,
    page,
    totalPages,
    total,
    filters,
    setPage,
    setFilter,
    setSearch,
    resetFilters,
    refetch: fetchProblems,
  };
}
