const gbpFormatter = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const gbpWholeFormatter = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Convert integer pence to exact GBP decimal string for inputs (e.g. 125050 -> "1250.50").
 * Avoids floating-point artifacts by slicing integer strings directly.
 */
export function penceToInputString(pence: number): string {
  const safe = Math.round(pence);
  const sign = safe < 0 ? "-" : "";
  const abs = Math.abs(safe);
  const pounds = Math.floor(abs / 100);
  const remainder = abs % 100;
  if (remainder === 0) {
    return `${sign}${pounds}`;
  }
  return `${sign}${pounds}.${String(remainder).padStart(2, "0")}`;
}

/**
 * Parse a user-entered GBP string (handles £, commas, spaces, parentheses for negatives,
 * and optional 'k'/'m' shorthand like "12.5k") into exact integer pence.
 * Returns null if invalid.
 */
export function parsePoundsToPence(raw: string): number | null {
  let s = raw.trim();
  if (!s) return 0;

  let negative = false;
  if (s.startsWith("(") && s.endsWith(")")) {
    negative = true;
    s = s.slice(1, -1).trim();
  }

  s = s.replace(/[£$,\s_]/g, "");
  if (!s) return 0;

  if (s.startsWith("-")) {
    negative = !negative;
    s = s.slice(1);
  } else if (s.startsWith("+")) {
    s = s.slice(1);
  }

  const shorthandMatch = /^(\d+(?:\.\d+)?)\s*([kKmM])$/.exec(s);
  if (shorthandMatch) {
    const [, numPart, suffix] = shorthandMatch;
    const multiplier = suffix.toLowerCase() === "m" ? 100_000_000 : 100_000;
    const value = Number(numPart);
    if (!Number.isFinite(value)) return null;
    const pence = Math.round(value * multiplier);
    return negative ? -pence : pence;
  }

  // Exact string-based decimal parsing up to 2 decimal places (rounded on 3rd+).
  const match = /^(\d+)(?:\.(\d+))?$/.exec(s);
  if (!match) return null;

  const poundsStr = match[1];
  const fracStr = match[2] ?? "";
  const pounds = Number(poundsStr);
  if (!Number.isSafeInteger(pounds)) return null;

  let penceFrac = 0;
  if (fracStr.length === 0) {
    penceFrac = 0;
  } else if (fracStr.length === 1) {
    penceFrac = Number(fracStr) * 10;
  } else if (fracStr.length === 2) {
    penceFrac = Number(fracStr);
  } else {
    const firstTwo = Number(fracStr.slice(0, 2));
    const third = Number(fracStr[2]);
    penceFrac = third >= 5 ? firstTwo + 1 : firstTwo;
  }

  const total = pounds * 100 + penceFrac;
  if (!Number.isSafeInteger(total)) return null;
  return negative ? -total : total;
}

/** Format integer pence as GBP (£1,234.56). */
export function formatGBP(pence: number, options?: { showSign?: boolean; whole?: boolean }): string {
  const safe = Math.round(pence);
  const abs = Math.abs(safe);
  const formatted = options?.whole
    ? gbpWholeFormatter.format(abs / 100)
    : gbpFormatter.format(abs / 100);

  if (safe < 0) return `-${formatted}`;
  if (safe > 0 && options?.showSign) return `+${formatted}`;
  return formatted;
}

/** Compact GBP for chart axes & tight badges (e.g. £1.45m, £320k). */
export function formatGBPCompact(pence: number): string {
  const safe = Math.round(pence);
  const sign = safe < 0 ? "-" : "";
  const pounds = Math.abs(safe) / 100;
  if (pounds >= 1_000_000) {
    const m = Math.round((pounds / 1_000_000) * 100) / 100;
    return `${sign}£${m % 1 === 0 ? m.toFixed(0) : m.toFixed(2).replace(/0$/, "")}m`;
  }
  if (pounds >= 1_000) {
    const k = Math.round((pounds / 1_000) * 10) / 10;
    return `${sign}£${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  return `${sign}£${Math.round(pounds)}`;
}

/** Convert basis points (e.g. 525) to clean percentage string ("5.25%" or "5.0%"). */
export function formatPercent(bps: number, decimals = 1, options?: { showSign?: boolean }): string {
  const safe = Math.round(bps);
  const sign = safe < 0 ? "-" : safe > 0 && options?.showSign ? "+" : "";
  const abs = Math.abs(safe);
  const value = (abs / 100).toFixed(decimals);
  return `${sign}${value}%`;
}

/** Convert basis points to editable decimal string (e.g. 6550 -> "65.5"). */
export function bpsToInputString(bps: number): string {
  const safe = Math.round(bps);
  const whole = Math.floor(Math.abs(safe) / 100);
  const frac = Math.abs(safe) % 100;
  const sign = safe < 0 ? "-" : "";
  if (frac === 0) return `${sign}${whole}`;
  return `${sign}${whole}.${String(frac).padStart(2, "0").replace(/0$/, "")}`;
}

/** Parse a percentage string (e.g. "62.5" or "62.5%") into clamped integer basis points. */
export function parsePercentToBps(raw: string, minBps = 0, maxBps = 10000): number | null {
  const cleaned = raw.trim().replace(/[%\s]/g, "");
  if (!cleaned) return 0;
  const match = /^(-?\d+)(?:\.(\d+))?$/.exec(cleaned);
  if (!match) return null;

  const isNeg = match[1].startsWith("-");
  const whole = Math.abs(Number(match[1]));
  const fracStr = match[2] ?? "";
  let frac = 0;
  if (fracStr.length === 1) frac = Number(fracStr) * 10;
  else if (fracStr.length === 2) frac = Number(fracStr);
  else if (fracStr.length > 2) {
    const firstTwo = Number(fracStr.slice(0, 2));
    frac = Number(fracStr[2]) >= 5 ? firstTwo + 1 : firstTwo;
  }

  let bps = whole * 100 + frac;
  if (isNeg) bps = -bps;
  return Math.max(minBps, Math.min(maxBps, bps));
}

/** Exact integer percentage multiplication: round(amountPence * bps / 10000). */
export function applyBps(amountPence: number, bps: number): number {
  return Math.round((amountPence * bps) / 10000);
}

/** Exact integer ratio as basis points: round(numerator / denominator * 10000). */
export function ratioToBps(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return Math.round((numerator * 10000) / denominator);
}
