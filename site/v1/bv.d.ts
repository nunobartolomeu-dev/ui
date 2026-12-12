export type BvSelectDetail = {
    kind: "tab" | "segment" | "menu" | "theme" | "lang" | "combo" | "rows" | "chart";
    value: string;
    label: string;
    rows?: string[];
};
export type BvChangeDetail = {
    kind: "switch" | "slider" | "stepper" | "toggle" | "page";
    value: boolean | number;
    name: string;
};
export type BvSortDetail = {
    column: string;
    index: number;
    direction: "ascending" | "descending" | "none";
};
export type BvFilterDetail = {
    value: string;
    count: number;
};
export type BvRetryDetail = {
    state: "error";
    reference: string;
};
export type BvActionDetail = {
    state: "empty" | "signedout";
    label: string;
};
export type BvInvalidDetail = {
    count: number;
    fields: string[];
};
export type BvContinueDetail = {
    problems: number;
};
export type BvCopyDetail = {
    value: string;
};
export type BvDismissDetail = {
    kind: "toast" | "banner" | "alert" | "dialog" | "sheet";
    reason: "close-button" | "timeout" | "backdrop" | "escape" | "action";
};
export type BvOpenDetail = {
    kind: "dialog" | "sheet" | "menu";
};
export type BvCloseDetail = {
    kind: "dialog" | "sheet" | "menu";
    returnValue?: string;
};
export type BvEventMap = {
    "bv:select": CustomEvent<BvSelectDetail>;
    "bv:change": CustomEvent<BvChangeDetail>;
    "bv:dismiss": CustomEvent<BvDismissDetail>;
    "bv:open": CustomEvent<BvOpenDetail>;
    "bv:close": CustomEvent<BvCloseDetail>;
    "bv:sort": CustomEvent<BvSortDetail>;
    "bv:filter": CustomEvent<BvFilterDetail>;
    "bv:retry": CustomEvent<BvRetryDetail>;
    "bv:action": CustomEvent<BvActionDetail>;
    "bv:invalid": CustomEvent<BvInvalidDetail>;
    "bv:continue": CustomEvent<BvContinueDetail>;
    "bv:copy": CustomEvent<BvCopyDetail>;
};
export type BvTheme = "system" | "light" | "dark";
export type BvLangOption = {
    value: string;
    label: string;
    flag?: string;
};
/** @returns {string} */
declare const get: () => string;
declare const set: (/** @type {string} */ t: string) => void;
export declare const bvTheme: {
    get: typeof get;
    set: typeof set;
};
/** Build the segmented System/Light/Dark control inside `el`. */
export declare const bvThemeSwitch: (/** @type {HTMLElement} */ el: HTMLElement, /** @type {{ label?: string, labels?: { system?: string, light?: string, dark?: string }, iconsOnly?: boolean }} */ { label, labels, iconsOnly }?: {
    label?: string;
    labels?: {
        system?: string;
        light?: string;
        dark?: string;
    };
    iconsOnly?: boolean;
}) => void;
/** Build the flag + name language dropdown inside `el`; fires bv-lang-change / bv:select on pick. */
export declare const bvLangPicker: (/** @type {HTMLElement} */ el: HTMLElement, /** @type {{ label?: string, value?: string, options?: BvLangOption[] }} */ { label, value, options }?: {
    label?: string;
    value?: string;
    options?: BvLangOption[];
}) => void;
export declare const bvToast: (/** @type {string} */ message: string, /** @type {{ title?: string, type?: "info" | "success" | "warning" | "danger", timeout?: number, action?: { label: string, onClick: (e: MouseEvent) => void }, key?: string }} */ { title, type, action, key, timeout }?: {
    title?: string;
    type?: "info" | "success" | "warning" | "danger";
    timeout?: number;
    action?: {
        label: string;
        onClick: (e: MouseEvent) => void;
    };
    key?: string;
}) => HTMLDivElement;
/** Slide a full-width banner down from under the header. timeout 0 = stays until closed. */
export declare const bvBanner: (/** @type {string} */ message: string, /** @type {{ title?: string, type?: "info" | "success" | "warning" | "danger", timeout?: number }} */ { title, type, timeout }?: {
    title?: string;
    type?: "info" | "success" | "warning" | "danger";
    timeout?: number;
}) => HTMLDivElement;
/**
 * Ask before a risky action. Resolves false on cancel/Esc/backdrop, true on confirm, or the typed text when `reason` is set (confirm stays disabled until there is some).
 * `run` (async) keeps the dialog open with the confirm button busy while it works; if it throws the message shows inline and the dialog stays. Focus returns to the element that was focused.
 */
export declare const bvConfirm: (/** @type {string} */ message: string, /** @type {{ title?: string, confirm?: string, cancel?: string, danger?: boolean, reason?: boolean | string, run?: (reason: string) => unknown }} */ { title, confirm, cancel, danger, reason, run }?: {
    title?: string;
    confirm?: string;
    cancel?: string;
    danger?: boolean;
    reason?: boolean | string;
    run?: (reason: string) => unknown;
}) => Promise<any>;
export type BvWho = {
    name?: string;
    email?: string;
    avatar?: string;
    app?: string;
    env?: string;
    state?: string;
};
/** The environment a host name suggests: "dev" for localhost, "staging"/"dev"/"test"/"preview" as a name part (dev.x.com, x-staging.y.com), else "prod". */
export declare const bvHostEnv: (/** @type {string} */ h?: string) => string;
/** @param {any} data @param {{ adapter?: string }} [o] */
export declare const bvIdentity: (data: any, { adapter }?: {
    adapter?: string;
}) => {
    name?: string;
    email?: string;
    avatar?: string;
    app?: string;
    env?: string;
    state: any;
};
/**
 * Wire every not-yet-wired bv element inside `scope` (default: the whole document) and return how many were new.
 * Runs on load and, through a MutationObserver, for markup added later (SPAs, SvelteKit, React); calling it again is a no-op.
 */
export declare function wire(/** @type {ParentNode} */ scope?: ParentNode): number;
export {};

/** Typed bv:* events: addEventListener("bv:select", (e) => e.detail.value). */
declare global { interface GlobalEventHandlersEventMap extends BvEventMap {} }
