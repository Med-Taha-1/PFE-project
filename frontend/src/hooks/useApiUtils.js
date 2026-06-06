import { useEffect, useRef } from 'react';

/**
 * Custom hook for managing request cancellation
 * Automatically cancels all pending requests when component unmounts
 * 
 * Usage:
 * const abortController = useRequestCancellation();
 * api.get('/data', { signal: abortController.signal });
 */
export const useRequestCancellation = () => {
  const abortControllerRef = useRef(new AbortController());

  useEffect(() => {
    const controller = abortControllerRef.current;

    return () => {
      // Cancel all pending requests when component unmounts
      controller.abort();
    };
  }, []);

  return abortControllerRef.current;
};

/**
 * Custom hook for debounced API calls
 * Useful for search, auto-save, etc.
 */
export const useDebounceSearch = (callback, delay = 500) => {
  const timeoutRef = useRef(null);

  const debouncedSearch = (value) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      callback(value);
    }, delay);
  };

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return debouncedSearch;
};

/**
 * Custom hook for retry logic
 * Retries failed API calls with exponential backoff
 */
export const useRetry = (maxRetries = 3) => {
  const retryCount = useRef(0);

  const retry = async (fn, currentRetry = 0) => {
    try {
      retryCount.current = currentRetry;
      return await fn();
    } catch (error) {
      if (currentRetry < maxRetries) {
        // Exponential backoff: 1s, 2s, 4s...
        const delay = Math.pow(2, currentRetry) * 1000;
        await new Promise(resolve => setTimeout(resolve, delay));
        return retry(fn, currentRetry + 1);
      }
      throw error;
    }
  };

  return { retry, retryCount };
};

export default {
  useRequestCancellation,
  useDebounceSearch,
  useRetry,
};
