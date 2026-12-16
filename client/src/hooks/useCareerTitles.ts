import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

interface CareersResponse {
  careers: { title: string }[];
}

/**
 * Catalog career titles used by role pickers.
 * Shared query key so onboarding, profile and any future picker reuse one request.
 */
export function useCareerTitles(): string[] {
  const { data } = useQuery({
    queryKey: ['career-titles'],
    queryFn: async () => (await api.get('/careers?limit=50')).data as CareersResponse,
    staleTime: 10 * 60 * 1000,
  });

  return (data?.careers || []).map((career) => career.title);
}
