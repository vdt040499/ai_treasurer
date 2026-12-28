import { useEffect, useState } from 'react';

const LEAVE_MS = 1_600;

/** Keeps removed items in the list for a moment, marked as leaving, so they can animate out. */
export const useLeavingItems = <T extends { id: string }>(items: T[]) => {
  const [shown, setShown] = useState(items);

  useEffect(() => {
    setShown(prev => {
      const isRemoved = (item: T) => !items.some(({ id }) => id === item.id);
      if (!prev.some(isRemoved)) return items;
      // Removed items stay where they were
      const merged = [...items];
      prev.forEach((item, index) => { if (isRemoved(item)) merged.splice(index, 0, item); });
      return merged;
    });
    const timer = setTimeout(() => setShown(items), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [items]);

  return shown.map(item => {
    const current = items.find(({ id }) => id === item.id);
    return { item: current ?? item, isLeaving: !current };
  });
};
