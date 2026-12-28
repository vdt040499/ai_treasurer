import { useEffect, useState } from 'react';

export const VIEWS = ['overview', 'members', 'transactions', 'dishes'] as const;

export type View = (typeof VIEWS)[number];

const readView = (): View => VIEWS.find(view => view === window.location.hash.slice(1)) ?? 'overview';

/** The current page is kept in the URL (#members), so refresh, links and the back button work. */
export const useView = (): View => {
  const [view, setView] = useState(readView);

  useEffect(() => {
    const onHashChange = () => {
      setView(readView());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return view;
};
