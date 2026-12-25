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

export type ParsePoundsResult =
  | { ok: true; pence: number }
  | { ok: false; code: "empty" | "double_negative" | "currency_symbol" | "overflow" | "invalid"; message: string };

export type ParsePercentResult =
  | { ok: true; bps: number; clamped: boolean; rawBps: number }
  | { ok: false; code: "empty" | "invalid"; message: string };

/**
 * Convert integer pence to exact GBP decimal string for inputs (e.g. 125050 -> "1250.50").
 * Avoids floating-point artifacts by slicing integer strings directly.
 */
export function penceToInputString(pence: number): string {
  const safe = Number.isFinite(pence) ? Math.round(pence) : 0;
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
 * Strict GBP parser returning a typed result with an actionable error message.
 * - Rejects empty input (prevents accidental wipes to £0.00).
 * - Rejects double negatives like `(-4.5k)`.
 * - Rejects non-GBP currency symbols (`$`, `€`, `¥`, etc.).
 * - Rejects values overflowing `Number.MAX_SAFE_INTEGER` in integer pence.
 */
export function parsePoundsToPenceDetailed(raw: string): ParsePoundsResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      code: "empty",
      message: "Empty value ignored — enter 0 explicitly to set £0.00",
    };
  }

  // Reject non-GBP currency symbols explicitly.
  if (/[$€¥₹¢₽₩]/.test(trimmed)) {
    return {
      ok: false,
      code: "currency_symbol",
      message: "Only GBP (£) amounts are supported",
    };
  }

  let s = trimmed;
  let negative = false;
  let hadParens = false;

  if (s.startsWith("(") && s.endsWith(")")) {
    negative = true;
    hadParens = true;
    s = s.slice(1, -1).trim();
    if (!s) {
      return {
        ok: false,
        code: "invalid",
        message: "Invalid GBP amount — reverted to previous value",
      };
    }
  } else if (s.includes("(") || s.includes(")")) {
    return {
      ok: false,
      code: "invalid",
      message: "Invalid GBP amount — reverted to previous value",
    };
  }

  // Strip GBP symbol, commas, spaces, and underscores (only after checking non-GBP symbols).
  s = s.replace(/[£,\s_]/g, "");
  if (!s) {
    return {
      ok: false,
      code: "empty",
      message: "Empty value ignored — enter 0 explicitly to set £0.00",
    };
  }

  // Reject double negative (e.g. "(-4.5k)" or "--4.5k" or "+-500").
  if (s.startsWith("-")) {
    if (hadParens) {
      return {
        ok: false,
        code: "double_negative",
        message: "Double negative rejected — use -4.5k or (4.5k)",
      };
    }
    negative = true;
    s = s.slice(1);
    if (s.startsWith("-") || s.startsWith("+")) {
      return {
        ok: false,
        code: "double_negative",
        message: "Double sign rejected — use a single - or accounting parentheses",
      };
    }
  } else if (s.startsWith("+")) {
    if (hadParens) {
      return {
        ok: false,
        code: "double_negative",
        message: "Ambiguous sign inside parentheses — use (4.5k) or +4.5k",
      };
    }
    s = s.slice(1);
    if (s.startsWith("-") || s.startsWith("+")) {
      return {
        ok: false,
        code: "double_negative",
        message: "Double sign rejected — use a single + or - sign",
      };
    }
  }

  if (!s) {
    return {
      ok: false,
      code: "invalid",
      message: "Invalid GBP amount — reverted to previous value",
    };
  }

  const shorthandMatch = /^(\d+(?:\.\d+)?)([kKmM])$/.exec(s);
  if (shorthandMatch) {
    const [, numPart, suffix] = shorthandMatch;
    const multiplier = suffix.toLowerCase() === "m" ? 100_000_000 : 100_000;
    const value = Number(numPart);
    if (!Number.isFinite(value)) {
      return {
        ok: false,
        code: "overflow",
        message: "Amount exceeds safe numeric limit",
      };
    }
    // Check pre-multiplication bound to prevent silent float precision loss.
    if (value > Number.MAX_SAFE_INTEGER / multiplier) {
      return {
        ok: false,
        code: "overflow",
        message: "Amount exceeds safe integer limit — rejected",
      };
    }
    const pence = Math.round(value * multiplier);
    if (!Number.isSafeInteger(pence)) {
      return {
        ok: false,
        code: "overflow",
        message: "Amount exceeds safe integer limit — rejected",
      };
    }
    const signed = negative && pence !== 0 ? -pence : pence;
    return { ok: true, pence: signed };
  }

  // Exact string-based decimal parsing up to 2 decimal places (rounded on 3rd+).
  const match = /^(\d+)(?:\.(\d+))?$/.exec(s);
  if (!match) {
    return {
      ok: false,
      code: "invalid",
      message: "Invalid GBP amount — reverted to previous value",
    };
  }

  const poundsStr = match[1];
  const fracStr = match[2] ?? "";
  const pounds = Number(poundsStr);
  if (!Number.isSafeInteger(pounds) || pounds > Math.floor(Number.MAX_SAFE_INTEGER / 100)) {
    return {
      ok: false,
      code: "overflow",
      message: "Amount exceeds safe integer limit — rejected",
    };
  }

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
  if (!Number.isSafeInteger(total)) {
    return {
      ok: false,
      code: "overflow",
      message: "Amount exceeds safe integer limit — rejected",
    };
  }
  const signed = negative && total !== 0 ? -total : total;
  return { ok: true, pence: signed };
}

/**
 * Parse a user-entered GBP string (handles £, commas, spaces, parentheses for negatives,
 * and optional 'k'/'m' shorthand like "12.5k") into exact integer pence.
 * Returns null if invalid.
 */
export function parsePoundsToPence(raw: string): number | null {
  const result = parsePoundsToPenceDetailed(raw);
  return result.ok ? result.pence : null;
}

/** Format integer pence as GBP (£1,234.56). */
export function formatGBP(pence: number, options?: { showSign?: boolean; whole?: boolean }): string {
  const safe = Number.isFinite(pence) ? Math.round(pence) : 0;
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
  const safe = Number.isFinite(pence) ? Math.round(pence) : 0;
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
  const safe = Number.isFinite(bps) ? Math.round(bps) : 0;
  const sign = safe < 0 ? "-" : safe > 0 && options?.showSign ? "+" : "";
  const abs = Math.abs(safe);
  const value = (abs / 100).toFixed(decimals);
  return `${sign}${value}%`;
}

/** Convert basis points to editable decimal string (e.g. 6550 -> "65.5"). */
export function bpsToInputString(bps: number): string {
  const safe = Number.isFinite(bps) ? Math.round(bps) : 0;
  const whole = Math.floor(Math.abs(safe) / 100);
  const frac = Math.abs(safe) % 100;
  const sign = safe < 0 ? "-" : "";
  if (frac === 0) return `${sign}${whole}`;
  return `${sign}${whole}.${String(frac).padStart(2, "0").replace(/0$/, "")}`;
}

/** Strict percentage parser returning whether the value was clamped to [minBps, maxBps]. */
export function parsePercentToBpsDetailed(
  raw: string,
  minBps = 0,
  maxBps = 10000
): ParsePercentResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      ok: false,
      code: "empty",
      message: "Empty percentage ignored — enter 0 explicitly to set 0%",
    };
  }

  const cleaned = trimmed.replace(/[%\s]/g, "");
  if (!cleaned) {
    return {
      ok: false,
      code: "empty",
      message: "Empty percentage ignored — enter 0 explicitly to set 0%",
    };
  }

  const match = /^(-?\d+)(?:\.(\d+))?$/.exec(cleaned);
  if (!match) {
    return {
      ok: false,
      code: "invalid",
      message: "Invalid percentage — reverted to previous value",
    };
  }

  const isNeg = match[1].startsWith("-");
  const whole = Math.abs(Number(match[1]));
  if (!Number.isSafeInteger(whole)) {
    return {
      ok: false,
      code: "invalid",
      message: "Percentage out of range — reverted to previous value",
    };
  }

  const fracStr = match[2] ?? "";
  let frac = 0;
  if (fracStr.length === 1) frac = Number(fracStr) * 10;
  else if (fracStr.length === 2) frac = Number(fracStr);
  else if (fracStr.length > 2) {
    const firstTwo = Number(fracStr.slice(0, 2));
    frac = Number(fracStr[2]) >= 5 ? firstTwo + 1 : firstTwo;
  }

  let rawBps = whole * 100 + frac;
  if (!Number.isSafeInteger(rawBps)) {
    return {
      ok: false,
      code: "invalid",
      message: "Percentage out of range — reverted to previous value",
    };
  }
  if (isNeg) rawBps = -rawBps;

  const bps = Math.max(minBps, Math.min(maxBps, rawBps));
  return { ok: true, bps, clamped: bps !== rawBps, rawBps };
}

/** Parse a percentage string (e.g. "62.5" or "62.5%") into clamped integer basis points. */
export function parsePercentToBps(raw: string, minBps = 0, maxBps = 10000): number | null {
  const result = parsePercentToBpsDetailed(raw, minBps, maxBps);
  return result.ok ? result.bps : null;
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
