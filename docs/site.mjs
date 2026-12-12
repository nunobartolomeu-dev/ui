// The site's navigation as data (scripts/gen-site.mjs wraps every generated page in the kit app shell from it).
// `href` is relative to site/. `todo: true` = the real page does not exist yet and the entry points at the closest page.
// `tab` = an entry that is also a phone bottom-bar tab (the shell shows tabs outside the More sheet; they are not repeated in the groups).
import components from "./components.mjs";

export const tabs = [
  { name: "Home", href: "index.html", icon: "home" },
  { name: "Components", href: "components/index.html", icon: "box" },
  { name: "Templates", href: "templates.html", icon: "doc" },
  { name: "Theme", href: "theme.html", icon: "brush" },
];

export const groups = [
  { name: "Start", items: [
    { name: "Install", href: "index.html#install", todo: true },
    { name: "Adopt an app", href: "index.html", todo: true },
  ] },
  { name: "Foundations", items: [
    { name: "Tokens", href: "theme.html", todo: true },
    { name: "Theming", href: "theme.html", todo: true },
  ] },
  { name: "Components", items: components.map((c) => ({ name: c.name, href: `components/${c.id}.html` })) },
  { name: "Patterns", items: [
    { name: "Layouts", href: "layouts.html" },
    { name: "Forms", href: "templates/form.html", todo: true },
    { name: "Data", href: "data.html" },
    { name: "Charts", href: "charts.html" },
    { name: "States", href: "templates/states.html" },
  ] },
  { name: "Templates", items: [
    { name: "Screen templates", href: "templates.html" },
    { name: "Dashboard page", href: "templates/dashboard.html" },
    { name: "Table page", href: "templates/table.html" },
    { name: "Board page", href: "templates/board.html" },
    { name: "Form page", href: "templates/form.html" },
    { name: "Detail page", href: "templates/detail.html" },
  ] },
  { name: "Guides", items: [
    { name: "Versioning", href: "index.html", todo: true },
    { name: "Requests", href: "index.html", todo: true },
    { name: "Upgrade", href: "index.html", todo: true },
  ] },
];
