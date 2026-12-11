/*! Bona Vulpes UI data module: formatting (data-bv-format, bvFormat), four states (data-bv-state), stat verdict + spark, data tables, charts.
   Load AFTER bv.js, only on pages that use these parts (README "Data module"). Everything is wired like the core: now and for markup added later. */
import { format } from "./format.js";
export type BvSelectDetail = import("./bv.js").BvSelectDetail;
export declare const bvFormat: typeof format;
