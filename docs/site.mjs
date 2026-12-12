// The site's navigation as data (scripts/gen-site.mjs wraps every generated page in the kit app shell from it).
// `href` is relative to site/. `todo: true` = the real page does not exist yet and the entry points at the closest page.
// `tab: icon` = an entry that is a phone bottom-bar tab (data-bv-tab) and shows its icon; the others have no icon.
import components from "./components.mjs";

export const groups = [
  { name: "Start", items: [
    { name: "Home", href: "index.html", tab: "home" },
    { name: "Install", href: "index.html#install", todo: true },
    { name: "Adopt an app", href: "index.html", todo: true },
  ] },
  { name: "Foundations", items: [
    { name: "Theme builder", href: "theme.html", tab: "brush" },
    { name: "Tokens", href: "theme.html", todo: true },
    { name: "Theming", href: "theme.html", todo: true },
  ] },
  { name: "Components", items: [{ name: "All components", href: "components/index.html", tab: "box" }, ...components.map((c) => ({ name: c.name, href: `components/${c.id}.html` }))] },
  { name: "Patterns", items: [
    { name: "Layouts", href: "layouts.html" },
    { name: "Forms", href: "templates/form.html", todo: true },
    { name: "Data", href: "data.html" },
    { name: "Charts", href: "charts.html" },
    { name: "States", href: "templates/states.html" },
  ] },
  { name: "Templates", items: [
    { name: "Screen templates", href: "templates.html", tab: "doc" },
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
