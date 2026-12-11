export type BvFormatKind = "number" | "compact" | "percent" | "currency" | "date" | "datetime" | "time" | "relative";
export type BvFormatOptions = {
    locale?: string;
    currency?: string;
    decimals?: number;
    notation?: "compact";
    signed?: boolean;
    dateStyle?: "short" | "medium" | "long";
    now?: number | Date;
};
/** The locale to format in: the given one, else the page's lang, else the browser's; "pt"/"es" mean pt-PT/es-ES. @param {string} [locale] */
export declare const bvLocale: (locale?: string) => string;
/**
 * Format `value` as `kind`: "number", "compact" (48.2k), "percent" (0.084 -> 8.4%), "currency" (needs `currency`, e.g. "EUR"), "date", "datetime", "time",
 * "relative" ("3 days ago", "yesterday", measured from `now`). Dates take a Date, a timestamp or an ISO string. Unparseable input comes back as text.
 * @param {BvFormatKind} kind @param {number | string | Date} value @param {BvFormatOptions} [o] @returns {string}
 */
export declare function format(kind: BvFormatKind, value: number | string | Date, o?: BvFormatOptions): string;
