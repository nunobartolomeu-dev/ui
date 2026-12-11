/*! Bona Vulpes UI: theme toggle, range fill (--val), toggle groups, dismissible banners/alerts, toasts. Load in <head> to avoid a flash.
   Theme: [data-bv-theme-toggle] cycles system -> light -> dark. [data-bv-theme-switch] = segmented System/Light/Dark
   (bvThemeSwitch(el, { label, labels: {system, light, dark}, iconsOnly }) or data-label / data-label-system|light|dark on an empty element).
   Language picker: bvLangPicker(el, { label, value, options: [{ value, label, flag }] }) (or data-options JSON on [data-bv-lang]);
   fires "bv-lang-change" (detail.value) on the element. Keep this script in <head>, synchronous: it sets data-theme before first paint.
   Footer: [data-bv-year] gets the current year.
   Toggle group: .bv-group[data-bv-toggle] (each button flips aria-pressed) or [data-bv-single] (one pressed at a time).
   Dismiss: a .bv-close inside .bv-banner/.bv-alert/.bv-toast hides it (sets hidden; toasts are removed).
   Banner: bvBanner("Saved", { type, timeout: 0 }) slides a full-width bar down from under the .bv-header (top of the screen if none).
   App shell: [data-bv-nav-toggle] button collapses the desktop sidebar to the icon rail (remembered). [data-bv-more] button opens the phone "More" sheet (see README, Responsive).
   Dialog/sheet: a click on the backdrop of an open .bv-dialog/.bv-sheet closes it (closedby="none" opts out).
   <button commandfor="id" command="show-modal|close"> works in browsers without native invoker commands.
   Menu: <button popovertarget="m" aria-haspopup="menu"> + <div class="bv-menu" id="m" popover role="menu"> (role="menuitem" items):
   placed under its button (flips up when there is no room), arrow keys/Home/End move, picking an item closes it.
   Stepper: .bv-stepper button[data-bv-step="-1|1"] steps its number input (min/max respected, fires input + change).
   Combobox: .bv-combo > input[role=combobox] + ul.bv-combo__list[role=listbox] > li[role=option][data-value]: filters while typing
   (accents/case ignored), arrows + Enter/Esc, click; fires "bv-combo-change" (detail {value, label}) on the .bv-combo.
   Carousel: .bv-carousel[data-bv-carousel] gets dots (aria-current on the visible slide). Chat: .bv-chat__list starts at the newest
   message and stays pinned to the bottom when messages are added while you are there.
   Tabs: [role=tablist] > [role=tab][aria-controls] switches aria-selected + the panels. Events: every component fires bubbling bv:select / bv:change /
   bv:dismiss / bv:open / bv:close CustomEvents (README "Behaviour"). Markup added later is wired by a MutationObserver (wire() = no-op when done).
   Toast: bvToast("Saved", { title, type: "info|success|warning|danger", timeout: 4000 }); timeout 0 = stays until closed. */
import { format } from "./format.js";
export type BvSelectDetail = {
    kind: "tab" | "segment" | "menu" | "theme" | "lang" | "combo" | "rows";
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
export type BvDismissDetail = {
    kind: "toast" | "banner" | "alert" | "dialog" | "sheet";
    reason: "close-button" | "timeout" | "backdrop" | "escape";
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
/** Show a toast; resolves to its element. timeout 0 = stays until closed. */
export declare const bvToast: (/** @type {string} */ message: string, /** @type {{ title?: string, type?: "info" | "success" | "warning" | "danger", timeout?: number }} */ { title, type, timeout }?: {
    title?: string;
    type?: "info" | "success" | "warning" | "danger";
    timeout?: number;
}) => HTMLDivElement;
/** Slide a full-width banner down from under the header. timeout 0 = stays until closed. */
export declare const bvBanner: (/** @type {string} */ message: string, /** @type {{ title?: string, type?: "info" | "success" | "warning" | "danger", timeout?: number }} */ { title, type, timeout }?: {
    title?: string;
    type?: "info" | "success" | "warning" | "danger";
    timeout?: number;
}) => HTMLDivElement;
export declare const bvFormat: typeof format;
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
