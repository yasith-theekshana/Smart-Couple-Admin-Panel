import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/session';
import { getArticle, getArticles } from './api';

export function useArticles() {
  const { client, session } = useAuth();
  return useQuery({
    queryKey: ['articles', session?.user.id],
    queryFn: ({ signal }) => getArticles(client, signal),
  });
}
export function useArticle(id: string) {
  const { client, session } = useAuth();
  return useQuery({
    queryKey: ['article', session?.user.id, id],
    queryFn: ({ signal }) => getArticle(client, id, signal),
    enabled: !!id,
  });
}
