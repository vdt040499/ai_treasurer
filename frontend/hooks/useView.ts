import { useEffect, useState } from 'react';

export const VIEWS = ['overview', 'members', 'transactions', 'dishes'] as const;

export type View = (typeof VIEWS)[number];

interface Route {
  view: View;
  /** Year asked for in the URL. Null means the current one. */
  year: number | null;
}

const readRoute = (): Route => {
  const [name, year] = window.location.hash.slice(1).split('/');
  return {
    view: VIEWS.find(view => view === name) ?? 'overview',
    year: /^\d{4}$/.test(year ?? '') ? Number(year) : null,
  };
};

/** The page and year are kept in the URL (#members/2026), so refresh, links and the back button work. */
export const useView = (): Route => {
  const [route, setRoute] = useState(readRoute);

  useEffect(() => {
    let { view } = readRoute();
    const onHashChange = () => {
      const next = readRoute();
      setRoute(next);
      // Another year of the same page stays where it is
      if (next.view !== view) window.scrollTo(0, 0);
      view = next.view;
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return route;
};
