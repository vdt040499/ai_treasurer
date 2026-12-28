export const getCurrentYear = () => new Date().getFullYear();

export const getCurrentMonth = () => new Date().getMonth() + 1;

const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`;

/** Current month as YYYY-MM. */
export const getCurrentMonthKey = () => monthKey(getCurrentYear(), getCurrentMonth());

/** The twelve months of the current year as YYYY-MM. */
export const getMonths = () =>
  Array.from({ length: 12 }, (_, index) => monthKey(getCurrentYear(), index + 1));
