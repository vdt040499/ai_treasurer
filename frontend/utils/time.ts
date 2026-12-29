export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const getShortMonth = (index: number) => MONTH_NAMES[index].slice(0, 3);

export const getCurrentYear = () => new Date().getFullYear();

export const getCurrentMonth = () => new Date().getMonth() + 1;

const monthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`;

/** Current month as YYYY-MM. */
export const getCurrentMonthKey = () => monthKey(getCurrentYear(), getCurrentMonth());

/** The twelve months of a year as YYYY-MM. */
export const getMonths = (year = getCurrentYear()) =>
  Array.from({ length: 12 }, (_, index) => monthKey(year, index + 1));

/** Position (0-11) of the last month of `year` that has started. */
export const getLastMonthIndex = (year: number) =>
  year < getCurrentYear() ? 11 : getCurrentMonth() - 1;

/** Position (0-11) of the month in a YYYY-MM or YYYY-MM-DD... string. */
export const getMonthIndex = (date: string) => Number(date.slice(5, 7)) - 1;

/** "2026-12-08T00:00:00" -> "8 Dec". Reads the text, so the time zone cannot shift the day. */
export const formatDay = (date: string) =>
  `${Number(date.slice(8, 10))} ${getShortMonth(getMonthIndex(date))}`;

/** "8 Dec", or "8 Dec 2026" once that year is over. */
export const formatDate = (date: string) => {
  const year = date.slice(0, 4);
  return year === String(getCurrentYear()) ? formatDay(date) : `${formatDay(date)} ${year}`;
};

/** "2026-12" -> "December", or "December 2026" once that year is over. */
export const describeMonth = (month: string) => {
  const year = month.slice(0, 4);
  const name = MONTH_NAMES[getMonthIndex(month)];
  return year === String(getCurrentYear()) ? name : `${name} ${year}`;
};
