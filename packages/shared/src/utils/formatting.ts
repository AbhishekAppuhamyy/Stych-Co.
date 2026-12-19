/**
 * Formats an integer minor-unit amount (e.g., LKR cents: 125000 -> "LKR 1,250.00").
 * Monetary calculations must always be performed in integer minor units or exact decimals
 * on the backend; this helper is strictly for display formatting.
 */
export function formatMinorUnits(
  amountInMinorUnits: number,
  currency: string = "LKR",
  locale: string = "en-LK",
): string {
  if (!Number.isSafeInteger(amountInMinorUnits)) {
    throw new RangeError("Monetary amount must be a safe integer in minor units.");
  }

  const majorAmount = amountInMinorUnits / 100;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(majorAmount);
}

export function formatIsoDateUtc(isoString: string, locale: string = "en-GB"): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  }).format(date);
}
