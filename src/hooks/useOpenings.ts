import { useState, useEffect } from 'react';
import type { Opening } from '../types';

interface UseOpeningsResult {
  openings: Opening[];
  loading: boolean;
  error: string | null;
  getOpeningsByEco: (eco: string) => Opening[];
  searchOpenings: (query: string) => Opening[];
}

export function useOpenings(): UseOpeningsResult {
  const [openings, setOpenings] = useState<Opening[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadOpenings() {
      try {
        const response = await fetch('/data/openings.json');
        if (!response.ok) {
          throw new Error('Failed to load openings data');
        }
        const data = await response.json();
        setOpenings(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    }

    loadOpenings();
  }, []);

  const getOpeningsByEco = (eco: string): Opening[] => {
    return openings.filter(o => o.eco.startsWith(eco));
  };

  const searchOpenings = (query: string): Opening[] => {
    const lowerQuery = query.toLowerCase();
    return openings.filter(o => 
      o.name.toLowerCase().includes(lowerQuery) ||
      o.eco.toLowerCase().includes(lowerQuery)
    );
  };

  return {
    openings,
    loading,
    error,
    getOpeningsByEco,
    searchOpenings
  };
}

