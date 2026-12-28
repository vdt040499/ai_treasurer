// Creating a formatter is slow, so all rows share one
const formatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });

export const formatCurrency = (value: number) => formatter.format(value);
