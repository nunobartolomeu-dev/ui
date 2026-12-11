/*! Bona Vulpes UI data module: formatting (data-bv-format, bvFormat), four states (data-bv-state), stat verdict + spark, data tables, charts.
   Load AFTER bv.js, only on pages that use these parts (README "Data module"). Everything is wired like the core: now and for markup added later. */
import { format } from "./format.js";
export type BvSelectDetail = import("./bv.js").BvSelectDetail;
export declare const bvFormat: typeof format;
/** Draw a chart from data: `el` becomes a .bv-chart whose table is built from `labels` + `series` ([{ name, values, color?, targets? }]); call again to update it.
 * Options as the data-* attributes above, camelCase: { type, caption, labels, series, totals: [indexes], stacked, percent, select, highlight, refs: [{ label, value }], format, currency, ... }. */
export declare const bvChart: (/** @type {HTMLElement} */ el: HTMLElement, /** @type {{ type?: string, caption?: string, labels: string[], series: { name: string, values: (number | null)[], color?: string, targets?: (number | null)[] }[], totals?: number[], refs?: { label: string, value: number }[], [option: string]: any }} */ spec: {
    type?: string;
    caption?: string;
    labels: string[];
    series: {
        name: string;
        values: (number | null)[];
        color?: string;
        targets?: (number | null)[];
    }[];
    totals?: number[];
    refs?: {
        label: string;
        value: number;
    }[];
    [option: string]: any;
}) => HTMLElement;
