export function formatPaise(paise) {
  const amount = Number(paise) || 0;
  return `₹${(amount / 100).toFixed(2)}`;
}
