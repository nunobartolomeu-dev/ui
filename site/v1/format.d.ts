export type BvFormatKind = "number" | "compact" | "percent" | "currency" | "date" | "datetime" | "time" | "relative" | "late";
export type BvFormatOptions = {
    locale?: string;
    currency?: string;
    decimals?: number;
    notation?: "compact";
    signed?: boolean;
    dateStyle?: "short" | "medium" | "long" | "weekday" | "weekdayLong";
    now?: number | Date;
};
/** The locale to format in: the given one, else the page's lang, else the browser's; "pt"/"es" mean pt-PT/es-ES. @param {string} [locale] */
export declare const bvLocale: (locale?: string) => string;
/**
 * Format `value` as `kind`: "number", "compact" (48.2k), "percent" (0.084 -> 8.4%), "currency" (needs `currency`, e.g. "EUR"), "date", "datetime", "time",
 * "relative" ("3 days ago", "yesterday", measured from `now`), "late" (calendar days: "2 days late", "1 day late", "today", "tomorrow"). Date styles: `dateStyle` short | medium | long, or
 * "weekday" ("Mon 21 Dec" in en-GB) / "weekdayLong" ("Monday 21 December"), the order and punctuation follow the locale. Dates take a Date, a timestamp or an ISO string. Unparseable input comes back as text.
 * @param {BvFormatKind} kind @param {number | string | Date} value @param {BvFormatOptions} [o] @returns {string}
 */
export declare function format(kind: BvFormatKind, value: number | string | Date, o?: BvFormatOptions): string;
