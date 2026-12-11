export type BvChartSeries = {
    name: string;
    c?: string;
    values: (number | null)[];
    targets: (number | null)[];
};
export type BvChartData = {
    type: string;
    labels: string[];
    series: BvChartSeries[];
    rowC: (string | undefined)[];
    total: boolean[];
    o: Record<string, any>;
    sel: Set<string>;
    caption: string;
};
/** Parts of a whole that exceed the limit are folded into "Other" (donut, unsigned ranked bar); anything else only warns. */
export declare function limit(/** @type {BvChartData} */ D: BvChartData): void;
/** Draw `D` into `fig`'s .bv-chart__plot; returns the legend entries [{ name, c, value? }] for the HTML legend. */
export declare function draw(/** @type {HTMLElement} */ fig: HTMLElement, /** @type {BvChartData} */ D: BvChartData): {
    name: string;
    c: string;
    value?: string;
}[];
