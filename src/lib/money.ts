export function formatMoney(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

/** "$34" for whole dollars, "$34.50" otherwise. */
export function shortMoney(cents: number) {
  return cents % 100 === 0 ? `$${(cents / 100).toLocaleString("en-US")}` : formatMoney(cents);
}
