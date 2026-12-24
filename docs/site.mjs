// The site's navigation and pages as data. scripts/gen-site.mjs wraps every page in the kit app shell from it.
// Item: name (nav label; also the page title unless `title` is set: phone tab-bar labels must stay short), href (relative to site/), page (fragment docs/pages/<page>.html) or md (a docs/*.md file turned into the body at build time, scripts/md.mjs; `also` = a second one below it), sub (the one-line page-head sub),
// story: true = the light top bar and no page head (the home page), scripts (page JS files in site/, loaded at the end of the body), short (the label on the phone tab bar, when the name is too long), tab: icon (a phone bottom-bar tab, data-bv-tab, shows its icon).
// Fragments hold the body markup only (kit parts). `<div data-demo>` = a live example: the generator turns it into a bv-card plus
// its code (taken from the markup itself, so the snippet cannot drift) in a bv-disclosure with a copy button; `data-demo="bleed"` = the card without padding (a template shown as a screen).
import components from "./components.mjs";

export const groups = [
  { name: "Start", items: [
    { name: "Home", href: "index.html", tab: "home", page: "index", title: "Bona Vulpes UI Kit", story: true },
    { name: "Install", href: "install.html", page: "install", sub: "Link the stylesheet, or vendor a copy for extensions and offline apps." },
    { name: "Adopt an app", href: "adopt.html", page: "adopt", sub: "Move an app onto the kit by burning each screen and rebuilding it from a template." },
  ] },
  { name: "Foundations", items: [
    { name: "Tokens", href: "tokens.html", page: "tokens", sub: "Every colour, size and style is a --bv-* custom property.", scripts: ["tokens.js"] },
    { name: "Theming", href: "theming.html", page: "theming", sub: "An app changes tokens on :root and nothing else.", scripts: ["theming.js"] },
    { name: "Theme builder", short: "Theme", href: "theme.html", tab: "brush", page: "theme", sub: "Pick colours, fonts and radius; copy the :root block into your app.", scripts: ["theme.js"] },
  ] },
  { name: "Components", items: [{ name: "All components", short: "Parts", title: "Components", href: "components/index.html", tab: "cube" }, ...components.map((c) => ({ name: c.name, href: `components/${c.id}.html` }))] },
  { name: "Patterns", items: [
    { name: "Layouts", href: "layouts.html", page: "layouts", sub: "One markup, two screens: phone and desktop from the same page.", scripts: ["layouts.js"] },
    { name: "Forms", href: "forms.html", page: "forms", sub: "Fields, validation and the choices that go with them." },
    { name: "Data", href: "data.html", page: "data", sub: "Formatting, stat cards, tables and the cues that keep numbers honest.", scripts: ["data.js"] },
    { name: "Charts", href: "charts.html", page: "charts", sub: "Every chart is a plain table in a figure.", scripts: ["charts.js"] },
    { name: "States", href: "states.html", page: "states", sub: "Loading, empty, error, no access and read-only on any container.", scripts: ["states.js"] },
  ] },
  { name: "Templates", items: [
    { name: "Templates", title: "Screen templates", href: "templates.html", tab: "doc", page: "templates", sub: "Sign in, settings, chat, onboarding and more, ready to adapt.", scripts: ["forms.js"] },
    { name: "Page templates", href: "page-templates.html", page: "page-templates", sub: "Full app pages to copy: dashboard, table, board, form, detail, states, shell." },
  ] },
  { name: "Guides", items: [
    { name: "Versioning", href: "versioning.html", md: "VERSIONING.md", sub: "What a version number promises, and how deprecations work." },
    { name: "Requests", href: "requests.html", md: "KIT-REQUESTS.md", sub: "How an app asks the kit for something it does not have." },
    { name: "Upgrade", href: "upgrade.html", md: "MIGRATION.md", also: "API-CHANGES.md", sub: "Moving an app from 0.x to 1.0, and what each release changed in the API." },
  ] },
];

// Page JS a component page loads (its live examples need it).
export const componentScripts = { alert: ["alert.js"], dialog: ["dialog.js"], settings: ["settings.js"] };
