// bv.format: numbers, money, dates and relative times on the browser's Intl (no data tables shipped). Pure functions, no DOM: unit-tested in node
// (tests/format.test.mjs). Locales we ship for: pt-PT, en, es-ES, ru; a bare "pt" or "es" is read as the European variants.
/** @typedef {"number" | "compact" | "percent" | "currency" | "date" | "datetime" | "time" | "relative"} BvFormatKind */
/** @typedef {{ locale?: string, currency?: string, decimals?: number, notation?: "compact", signed?: boolean, dateStyle?: "short" | "medium" | "long", now?: number | Date }} BvFormatOptions */
/** @type {Record<string, string>} */
const FIX = { pt: "pt-PT", es: "es-ES" };
/** The locale to format in: the given one, else the page's lang, else the browser's; "pt"/"es" mean pt-PT/es-ES. @param {string} [locale] */
export const bvLocale = (locale) => {
  const l = locale || (typeof document === "undefined" ? "" : document.documentElement.lang) || (typeof navigator === "undefined" ? "" : navigator.language) || "en";
  return FIX[l.toLowerCase()] || l;
};
/** @type {[Intl.RelativeTimeFormatUnit, number][]} */
const UNITS = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]];
/**
 * Format `value` as `kind`: "number", "compact" (48.2k), "percent" (0.084 -> 8.4%), "currency" (needs `currency`, e.g. "EUR"), "date", "datetime", "time",
 * "relative" ("3 days ago", "yesterday", measured from `now`). Dates take a Date, a timestamp or an ISO string. Unparseable input comes back as text.
 * @param {BvFormatKind} kind @param {number | string | Date} value @param {BvFormatOptions} [o] @returns {string}
 */
export function format(kind, value, o = {}) {
  const loc = bvLocale(o.locale);
  const sign = o.signed ? { signDisplay: /** @type {const} */ ("exceptZero") } : {};
  const dec = o.decimals === undefined ? {} : { minimumFractionDigits: o.decimals, maximumFractionDigits: o.decimals };
  const compact = o.notation === "compact" || kind === "compact" ? { notation: /** @type {const} */ ("compact"), minimumFractionDigits: 0, maximumFractionDigits: 1 } : {}; // 48.2k, not 48k
  if (kind === "date" || kind === "datetime" || kind === "time" || kind === "relative") {
    const d = value instanceof Date ? value : new Date(typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value);
    if (Number.isNaN(d.getTime())) return String(value);
    if (kind === "relative") {
      const s = (d.getTime() - new Date(o.now ?? Date.now()).getTime()) / 1000;
      const [unit, size] = UNITS.find(([, n]) => Math.abs(s) >= n) || UNITS[UNITS.length - 1];
      return new Intl.RelativeTimeFormat(loc, { numeric: "auto" }).format(Math.round(s / size), unit);
    }
    const dateStyle = o.dateStyle || "medium";
    return new Intl.DateTimeFormat(loc, kind === "time" ? { timeStyle: "short" } : kind === "date" ? { dateStyle } : { dateStyle, timeStyle: "short" }).format(d);
  }
  const n = typeof value === "number" ? value : Number.parseFloat(String(value));
  if (!Number.isFinite(n)) return String(value);
  if (kind === "percent") return new Intl.NumberFormat(loc, { style: "percent", maximumFractionDigits: 1, ...dec, ...sign }).format(n);
  if (kind === "currency") return new Intl.NumberFormat(loc, { style: "currency", currency: o.currency || "EUR", ...compact, ...dec, ...sign }).format(n);
  return new Intl.NumberFormat(loc, { ...compact, ...dec, ...sign }).format(n);
}
