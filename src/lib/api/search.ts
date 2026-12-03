import { apiGet } from './client';

export interface SearchHit {
  id: string;
  type: string;
  title: string;
  subtitle?: string;
  url: string;
}

export interface SearchGroup {
  type: string;
  label: string;
  hits: SearchHit[];
}

export const searchApi = {
  search: (q: string, limit = 5) => apiGet<SearchGroup[]>('/search', { q, limit }),
};
