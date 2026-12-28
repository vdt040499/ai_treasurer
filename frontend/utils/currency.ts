// Creating a formatter is slow, so all rows share one
const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** 4900000 -> "4,900,000đ" */
export const formatCurrency = (value: number) =>
  `${value < 0 ? '−' : ''}${formatter.format(Math.abs(value))}đ`;

/** Same, with a plus sign for money coming in. */
export const formatSignedCurrency = (value: number) =>
  `${value > 0 ? '+' : ''}${formatCurrency(value)}`;
