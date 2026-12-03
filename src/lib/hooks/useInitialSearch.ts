import { useSearchParams } from 'react-router-dom';

/** Reads a `?q=` deep-link search term supplied by the command palette. */
export function useInitialSearch(): string {
  const [params] = useSearchParams();
  return params.get('q') ?? '';
}
