// bv.format: numbers, money, dates and relative times on the browser's Intl (no data tables shipped). Pure functions, no DOM: unit-tested in node
// (tests/format.test.mjs). Locales we ship for: pt-PT, en, es-ES, ru; a bare "pt" or "es" is read as the European variants.
/** @typedef {"number" | "compact" | "percent" | "currency" | "date" | "datetime" | "time" | "relative" | "late"} BvFormatKind */
/** @typedef {{ locale?: string, currency?: string, decimals?: number, notation?: "compact", signed?: boolean, dateStyle?: "short" | "medium" | "long" | "weekday" | "weekdayLong", now?: number | Date }} BvFormatOptions */
/** @type {Record<string, string>} */
const FIX = { pt: "pt-PT", es: "es-ES" };
/** The locale to format in: the given one, else the page's lang, else the browser's; "pt"/"es" mean pt-PT/es-ES. @param {string} [locale] */
export const bvLocale = (locale) => {
  const l = locale || (typeof document === "undefined" ? "" : document.documentElement.lang) || (typeof navigator === "undefined" ? "" : navigator.language) || "en";
  return FIX[l.toLowerCase()] || l;
};
/** @type {[Intl.RelativeTimeFormatUnit, number][]} */
const UNITS = [["year", 31536000], ["month", 2592000], ["week", 604800], ["day", 86400], ["hour", 3600], ["minute", 60], ["second", 1]];
// "late": the number of days past the date, as the locale's day unit plus a word ("2 days late"). Intl has no such phrase, so the word is a small table; other locales fall back to English.
/** @type {Record<string, string>} */
const LATE = { en: "{n} late", pt: "{n} de atraso", es: "{n} de retraso", ru: "просрочено: {n}" };
/** Date-only strings ("2026-12-21") are calendar days, not UTC instants: read them as local so the weekday and "days late" don't shift in a negative time zone. @param {unknown} v @returns {Date} */
const toDate = (v) => {
  if (v instanceof Date) return v;
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(Number(v.slice(0, 4)), Number(v.slice(5, 7)) - 1, Number(v.slice(8)));
  return new Date(typeof v === "string" && /^\d+$/.test(v) ? Number(v) : /** @type {any} */ (v));
};
/** Whole calendar days from `now` to `d` (negative = in the past), in the local time zone. @param {Date} d @param {Date} now */
const dayDiff = (d, now) => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
/**
 * Format `value` as `kind`: "number", "compact" (48.2k), "percent" (0.084 -> 8.4%), "currency" (needs `currency`, e.g. "EUR"), "date", "datetime", "time",
 * "relative" ("3 days ago", "yesterday", measured from `now`), "late" (calendar days: "2 days late", "1 day late", "today", "tomorrow"). Date styles: `dateStyle` short | medium | long, or
 * "weekday" ("Mon 21 Dec" in en-GB) / "weekdayLong" ("Monday 21 December"), the order and punctuation follow the locale. Dates take a Date, a timestamp or an ISO string. Unparseable input comes back as text.
 * @param {BvFormatKind} kind @param {number | string | Date} value @param {BvFormatOptions} [o] @returns {string}
 */
export function format(kind, value, o = {}) {
  const loc = bvLocale(o.locale);
  const sign = o.signed ? { signDisplay: /** @type {const} */ ("exceptZero") } : {};
  const dec = o.decimals === undefined ? {} : { minimumFractionDigits: o.decimals, maximumFractionDigits: o.decimals };
  const compact = o.notation === "compact" || kind === "compact" ? { notation: /** @type {const} */ ("compact"), minimumFractionDigits: 0, maximumFractionDigits: 1 } : {}; // 48.2k, not 48k
  if (kind === "date" || kind === "datetime" || kind === "time" || kind === "relative" || kind === "late") {
    const d = toDate(value);
    if (Number.isNaN(d.getTime())) return String(value);
    if (kind === "late") {
      const n = dayDiff(d, new Date(o.now ?? Date.now()));
      if (n >= 0) return new Intl.RelativeTimeFormat(loc, { numeric: "auto" }).format(n, "day");
      const days = new Intl.NumberFormat(loc, { style: "unit", unit: "day", unitDisplay: "long" }).format(-n);
      return (LATE[loc.toLowerCase().split("-")[0]] || LATE.en).replace("{n}", days);
    }
    if (kind === "relative") {
      const s = (d.getTime() - new Date(o.now ?? Date.now()).getTime()) / 1000;
      const [unit, size] = UNITS.find(([, n]) => Math.abs(s) >= n) || UNITS[UNITS.length - 1];
      return new Intl.RelativeTimeFormat(loc, { numeric: "auto" }).format(Math.round(s / size), unit);
    }
    const ds = o.dateStyle || "medium";
    const part = ds === "weekday" ? { weekday: /** @type {const} */ ("short"), day: /** @type {const} */ ("numeric"), month: /** @type {const} */ ("short") } : ds === "weekdayLong" ? { weekday: /** @type {const} */ ("long"), day: /** @type {const} */ ("numeric"), month: /** @type {const} */ ("long") } : { dateStyle: ds };
    return new Intl.DateTimeFormat(loc, kind === "time" ? { timeStyle: "short" } : kind === "date" ? part : "dateStyle" in part ? { ...part, timeStyle: "short" } : { ...part, hour: "numeric", minute: "2-digit" }).format(d);
  }
  const n = typeof value === "number" ? value : Number.parseFloat(String(value));
  if (!Number.isFinite(n)) return String(value);
  if (kind === "percent") return new Intl.NumberFormat(loc, { style: "percent", maximumFractionDigits: 1, ...dec, ...sign }).format(n);
  if (kind === "currency") return new Intl.NumberFormat(loc, { style: "currency", currency: o.currency || "EUR", ...compact, ...dec, ...sign }).format(n);
  return new Intl.NumberFormat(loc, { ...compact, ...dec, ...sign }).format(n);
}
