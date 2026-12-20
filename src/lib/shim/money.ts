/**
 * Shopify money formatting. Liquid prices are integer cents; the shop's money_format
 * (for example "${{amount}}") picks the placeholder that sets separators and decimals.
 */

function groupDigits(integer: string, separator: string): string {
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
}

function formatAmount(cents: number, decimals: number, thousands: string, decimal: string): string {
  const fixed = (Math.round(cents) / 100).toFixed(decimals);
  const [integer, fraction] = fixed.split('.');
  const sign = integer.startsWith('-') ? '-' : '';
  const grouped = groupDigits(integer.replace('-', ''), thousands);
  return `${sign}${grouped}${fraction ? `${decimal}${fraction}` : ''}`;
}

const PLACEHOLDERS: Record<string, (cents: number) => string> = {
  amount: (cents) => formatAmount(cents, 2, ',', '.'),
  amount_no_decimals: (cents) => formatAmount(cents, 0, ',', '.'),
  amount_with_comma_separator: (cents) => formatAmount(cents, 2, '.', ','),
  amount_no_decimals_with_comma_separator: (cents) => formatAmount(cents, 0, '.', ','),
  amount_with_apostrophe_separator: (cents) => formatAmount(cents, 2, "'", '.'),
  amount_no_decimals_with_space_separator: (cents) => formatAmount(cents, 0, ' ', '.'),
  amount_with_space_separator: (cents) => formatAmount(cents, 2, ' ', ','),
  amount_with_period_and_space_separator: (cents) => formatAmount(cents, 2, ' ', '.'),
};

export function toCentsValue(input: unknown): number {
  if (typeof input === 'number') return input;
  const parsed = Number.parseFloat(String(input ?? ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatMoney(input: unknown, format = '${{amount}}'): string {
  const cents = toCentsValue(input);
  return format.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, placeholder: string) => {
    const formatter = PLACEHOLDERS[placeholder];
    return formatter ? formatter(cents) : match;
  });
}

export function stripTrailingZeros(formatted: string): string {
  return formatted.replace(/([.,])00(?!\d)/, '');
}
