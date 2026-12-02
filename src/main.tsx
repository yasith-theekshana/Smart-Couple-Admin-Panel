import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App } from './app';
import { LocaleProvider } from './locales';
import './styles.css';

const cache = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 15_000 } } });
createRoot(document.getElementById('root')!).render(
  <LocaleProvider>
    <QueryClientProvider client={cache}>
      <App />
    </QueryClientProvider>
  </LocaleProvider>,
);
