# Demo site behaviour list (before the rebuild)

Crawl: `scripts/site-crawl.mjs` (static HTML scan of every `site/**/*.html` except `site/v1/` and `site/csp/`). Coverage: one-off grep over `tests/behaviour.mjs`, `tests/gate.mjs`, `tests/examples.mjs`, `tests/theme-gate.mjs`, `scripts/states.mjs`, `scripts/hover-gate.mjs`, `scripts/responsive-*.mjs`.

- Pages: 36
- Interactive elements (crawl rows): 1412
- Groups (table rows): 188
- Distinct labels (text): 352
- Not covered: 372 label occurrences (per page); 68 of 188 table rows have no test hit at all. Rows with a partial hit list the missing labels after "NOT COVERED:".
- Coverage = the label or attribute name appears in a test file (grep, not proof the behaviour is asserted).
- Not in the crawl: controls created at runtime by scripts (`site/index.js`, `site/forms.js` create `details`/`summary`).

## Shared on every page (app shell: sidebar, phone bar, theme toggle)

Listed once; present on 10+ pages. Count = pages.

| element | what it does | covered by |
|---|---|---|
| a `href=page`: Bona Vulpes UI (x29 pages) | navigates to another page | NOT COVERED |
| a `href=page`: Components (x35 pages) | navigates to another page | NOT COVERED |
| a `href=page`: Layouts (x37 pages) | navigates to another page | NOT COVERED |
| a `href=page`: Data (x37 pages) | navigates to another page | covered: tests/behaviour.mjs:313 |
| a `href=page`: Charts (x39 pages) | navigates to another page | covered: tests/behaviour.mjs:566 |
| a `href=page`: Templates (x37 pages) | navigates to another page | covered: tests/behaviour.mjs:722 |
| a `href=page`: Page templates (x35 pages) | navigates to another page | NOT COVERED |
| a `href=page`: Theme builder (x37 pages) | navigates to another page | covered: tests/theme-gate.mjs:1 |
| button `data-bv-theme-toggle`: Theme (x36 pages) | toggles light/dark theme | covered: tests/behaviour.mjs:240 |
| a `href=page`: index.html (x13 pages) | navigates to another page | covered: tests/behaviour.mjs:75 |
| a `href=page`: All components (x22 pages) | navigates to another page | NOT COVERED |

## charts.html

| element | what it does | covered by |
|---|---|---|
| a `href=#`: Trends, Compare, Parts, Flow, More, From code | jumps to a section of this page | Parts (tests/behaviour.mjs:315); More (tests/gate.mjs:241); NOT COVERED: Trends, Compare, Flow, From code |
| table cells `data-bv-format=currency` (1) | formats the value as currency | covered: tests/behaviour.mjs:319 |

## components/alert.html

| element | what it does | covered by |
|---|---|---|
| button: Dismiss | demo button; no page-script handler (kit bv.js or none) | NOT COVERED: Dismiss |
| a `href=page`: Badge and tag, Form field | navigates to another page | NOT COVERED: Badge and tag, Form field |

## components/avatar.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: Colour swatch and identity dot | navigates to another page | NOT COVERED: Colour swatch and identity dot |

## components/badge.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: data.html, Card and surface, Alert, banner and toast | navigates to another page | data.html (tests/behaviour.mjs:316); NOT COVERED: Card and surface, Alert, banner and toast |

## components/button.html

| element | what it does | covered by |
|---|---|---|
| button: Save, Cancel, Delete | demo button; no page-script handler (kit bv.js or none) | Save (tests/behaviour.mjs:474); Cancel (tests/behaviour.mjs:79); Delete (scripts/states.mjs:282) |
| button `data-bv-tip=Settings`: Settings | tooltip on an icon-only button | Settings (scripts/states.mjs:89) |
| button `data-bv-copy`: Copy | copies the snippet to the clipboard | Copy (tests/behaviour.mjs:40) |
| a `href=page`: Card and surface | navigates to another page | NOT COVERED: Card and surface |

## components/card.html

| element | what it does | covered by |
|---|---|---|
| a `href=#`: Open | jumps to a section of this page | Open (tests/behaviour.mjs:343) |
| a `href=page`: Button, Badge and tag | navigates to another page | Button (tests/behaviour.mjs:41); NOT COVERED: Badge and tag |

## components/chart.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: charts.html, Four states, Avatar, profile and rank | navigates to another page | charts.html (tests/behaviour.mjs:568); NOT COVERED: Four states, Avatar, profile and rank |

## components/chat.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: templates.html, Colour swatch and identity dot, Settings | navigates to another page | templates.html (tests/behaviour.mjs:42); Settings (scripts/states.mjs:89); NOT COVERED: Colour swatch and identity dot |

## components/combo.html

| element | what it does | covered by |
|---|---|---|
| input `type=input`: Category | text/number/date input (typed value) | NOT COVERED: Category |
| a `href=page`: Form field, Segmented control, group and tabs | navigates to another page | NOT COVERED: Form field, Segmented control, group and tabs |

## components/dialog.html

| element | what it does | covered by |
|---|---|---|
| button `commandfor dlg command=show-modal`: Open | dialog/sheet command (commandfor); opens the dialog | Open (tests/behaviour.mjs:343) |
| button `commandfor dlg command=close`: Cancel, Delete | dialog/sheet command (commandfor); closes the dialog | Cancel (tests/behaviour.mjs:79); Delete (scripts/states.mjs:282) |
| button `data-bv-confirm=Delete this recipe? data-bv-confirm-label data-bv-danger`: Delete | asks for confirmation before the action; data-bv hook data-bv-confirm-label; danger-styled action | Delete (scripts/states.mjs:282) |
| a `href=page`: Segmented control, group and tabs, Menu and popup | navigates to another page | NOT COVERED: Segmented control, group and tabs, Menu and popup |

## components/disclosure.html

| element | what it does | covered by |
|---|---|---|
| details: Ingredients Flour, water. | disclosure: show/hide content (text in label) | NOT COVERED: Ingredients Flour, water. |
| summary: Ingredients | disclosure: show/hide content (text in label) | NOT COVERED: Ingredients |
| a `href=page`: Menu and popup, List, table and data table | navigates to another page | NOT COVERED: Menu and popup, List, table and data table |

## components/form.html

| element | what it does | covered by |
|---|---|---|
| input `type=input`: Name | text/number/date input (typed value) | Name (tests/behaviour.mjs:450) |
| input `type=checkbox`: I agree, Notifications | checkbox (toggles) | NOT COVERED: I agree, Notifications |
| a `href=page`: templates.html, Alert, banner and toast, Combobox | navigates to another page | templates.html (tests/behaviour.mjs:42); Combobox (tests/gate.mjs:186); NOT COVERED: Alert, banner and toast |

## components/index.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: Button, Card and surface, Badge and tag, Alert, banner and toast, Form field, Combobox, Segmented control, group and tabs, Dialog and sheet, Menu and popup, Disclosure and carousel, List, table and data table, Stat card, spark and source, Four states, Avatar, profile and rank, Colour swatch and identity dot, Chat, Settings, App shell and page header, Layout helpers, Text helpers and prose, Visibility utilities | navigates to another page | Button (tests/behaviour.mjs:41); Combobox (tests/gate.mjs:186); Settings (scripts/states.mjs:89); NOT COVERED: Card and surface, Badge and tag, Alert, banner and toast, Form field, Segmented control, group and tabs, Dialog and sheet, Menu and popup, Disclosure and carousel, List, table and data table, Stat card, spark and source, Four states, Avatar, profile and rank, Colour swatch and identity dot, Chat, App shell and page header, Layout helpers, Text helpers and prose, Visibility utilities |

## components/layout.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: layouts.html, App shell and page header, Text helpers and prose | navigates to another page | layouts.html (scripts/responsive-check.mjs:60); NOT COVERED: App shell and page header, Text helpers and prose |

## components/list.html

| element | what it does | covered by |
|---|---|---|
| button: More | demo button; no page-script handler (kit bv.js or none) | More (tests/gate.mjs:241) |
| a `href=page`: data.html, Disclosure and carousel, Stat card, spark and source | navigates to another page | data.html (tests/behaviour.mjs:316); NOT COVERED: Disclosure and carousel, Stat card, spark and source |

## components/menu.html

| element | what it does | covered by |
|---|---|---|
| button: Actions, Edit, Delete | demo button; no page-script handler (kit bv.js or none) | Edit (scripts/states.mjs:280); Delete (scripts/states.mjs:282); NOT COVERED: Actions |
| a `href=page`: Dialog and sheet, Disclosure and carousel | navigates to another page | NOT COVERED: Dialog and sheet, Disclosure and carousel |

## components/seg.html

| element | what it does | covered by |
|---|---|---|
| button `role=tab`: Overview, Details | tab: switches the panel | Overview (tests/examples.mjs:24); Details (scripts/states.mjs:88) |
| a `href=page`: Combobox, Dialog and sheet | navigates to another page | Combobox (tests/gate.mjs:186); NOT COVERED: Dialog and sheet |

## components/settings.html

| element | what it does | covered by |
|---|---|---|
| input `type=checkbox`: Email | checkbox (toggles) | NOT COVERED: Email |
| a `href=page`: Chat, App shell and page header | navigates to another page | NOT COVERED: Chat, App shell and page header |

## components/shell.html

| element | what it does | covered by |
|---|---|---|
| span `data-bv-slot`: v1.0.0, (no text) | slot demo (app bar slot) | v1.0.0 (tests/behaviour.mjs:524); (no text) (tests/behaviour.mjs:524) |
| button: New | demo button; no page-script handler (kit bv.js or none) | New (scripts/states.mjs:391) |
| a `href=page`: shell.html, Settings, Layout helpers | navigates to another page | shell.html (tests/behaviour.mjs:523); Settings (scripts/states.mjs:89); NOT COVERED: Layout helpers |

## components/stat.html

| element | what it does | covered by |
|---|---|---|
| table cells `data-bv-format=number` (1) | formats the value as number | covered: tests/behaviour.mjs:319 |
| a `href=page`: data.html, List, table and data table, Four states | navigates to another page | data.html (tests/behaviour.mjs:316); NOT COVERED: List, table and data table, Four states |

## components/state.html

| element | what it does | covered by |
|---|---|---|
| div `data-bv-state=empty`: Family recipes Content shown when the s… | shows a state demo ({}) | Family recipes Content shown when the s… (tests/behaviour.mjs:362) |
| a `href=page`: data.html, Stat card, spark and source | navigates to another page | data.html (tests/behaviour.mjs:316); NOT COVERED: Stat card, spark and source |

## components/swatch.html

| element | what it does | covered by |
|---|---|---|
| div `data-bv-single`: Colour | single-item variant of a control (behaviour in bv.js) | Colour (tests/gate.mjs:136) |
| button: Red, Teal, Grey (taken) | demo button; no page-script handler (kit bv.js or none) | NOT COVERED: Red, Teal, Grey (taken) |
| a `href=page`: Avatar, profile and rank, Chat | navigates to another page | NOT COVERED: Avatar, profile and rank, Chat |

## components/text.html

| element | what it does | covered by |
|---|---|---|
| a `href=#`: link | jumps to a section of this page | link (tests/gate.mjs:266) |
| a `href=page`: Layout helpers, Visibility utilities | navigates to another page | NOT COVERED: Layout helpers, Visibility utilities |

## components/utilities.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: Text helpers and prose | navigates to another page | NOT COVERED: Text helpers and prose |

## data.html

| element | what it does | covered by |
|---|---|---|
| a `href=#`: Format, Stats, Cues, States, Tables | jumps to a section of this page | States (tests/behaviour.mjs:650); NOT COVERED: Format, Stats, Cues, Tables |
| table cells `data-bv-format=number` (5) | formats the value as number | covered: tests/behaviour.mjs:319 |
| table cells `data-bv-format=compact` (4) | formats the value as compact | covered: tests/behaviour.mjs:319 |
| table cells `data-bv-format=percent` (5) | formats the value as percent | covered: tests/behaviour.mjs:319 |
| table cells `data-bv-format=currency` (209) | formats the value as currency | covered: tests/behaviour.mjs:319 |
| table cells `data-bv-format=date` (204) | formats the value as date | covered: tests/behaviour.mjs:319 |
| table cells `data-bv-format=relative` (16) | formats the value as relative | covered: tests/behaviour.mjs:319 |
| div `data-bv-single`: State of the demo card | single-item variant of a control (behaviour in bv.js) | State of the demo card (tests/gate.mjs:136) |
| button: Content, Loading, Empty, Error, No access, Read-only, Download, Export, Delete | demo button; page script data.js handles it | Content (tests/behaviour.mjs:49); Loading (tests/behaviour.mjs:354); Error (tests/behaviour.mjs:45); Delete (scripts/states.mjs:282); NOT COVERED: Empty, No access, Read-only, Download, Export |
| div `data-bv-state=loading`: Family recipes Granny's soup, the Sunda…, Weekly report Visitors, secrets found a… | shows a state demo ({}) | Family recipes Granny's soup, the Sunda… (tests/behaviour.mjs:362); Weekly report Visitors, secrets found a… (tests/behaviour.mjs:362) |
| button `data-bv-edit`: Add recipe | inline edit field | Add recipe (tests/behaviour.mjs:358) |
| div `data-bv-state=empty`: hidden content | shows a state demo ({}) | hidden content (tests/behaviour.mjs:362) |
| div `data-bv-state=error`: hidden content | shows a state demo ({}) | hidden content (tests/behaviour.mjs:362) |
| div `data-bv-state=noaccess`: hidden content | shows a state demo ({}) | hidden content (tests/behaviour.mjs:362) |
| div `data-bv-state=readonly`: Name | shows a state demo ({}) | Name (tests/behaviour.mjs:450) |
| input `data-bv-edit type=input`: Name | inline edit field; text/number/date input (typed value) | Name (tests/behaviour.mjs:450) |

## index.html

| element | what it does | covered by |
|---|---|---|
| a `href=#`: Theming, Buttons, Forms, Surfaces, Feedback, App parts, Layout, Extras, Browse components, Live An interactive card It is a link, …, link tag, Back, Sumo Duel Reaction game Live, Tricky Snatchers Party game, Receitas Oliveira Family cookbook, Buy flour A row with a checkbox: the ti…, links, Privacy, Terms, Contact | jumps to a section of this page | Theming (scripts/states.mjs:140); Forms (tests/behaviour.mjs:737); Extras (tests/behaviour.mjs:116); Contact (tests/behaviour.mjs:479); NOT COVERED: Buttons, Surfaces, Feedback, App parts, Layout, Browse components, Live An interactive card It is a link, …, link tag, Back, Sumo Duel Reaction game Live, Tricky Snatchers Party game, Receitas Oliveira Family cookbook, Buy flour A row with a checkbox: the ti…, links, Privacy, Terms |
| span `data-bv-slot`: (no text) x2 | slot demo (app bar slot) | (no text) (tests/behaviour.mjs:524) |
| a `href=page`: Download bv.css, Component reference, Dashboard, Table, Board, Form, Detail, States, theme builder, bv.css | navigates to another page | Form (tests/behaviour.mjs:737); Detail (scripts/states.mjs:88); States (tests/behaviour.mjs:650); bv.css (tests/gate.mjs:427); NOT COVERED: Download bv.css, Component reference, Dashboard, Table, Board, theme builder |
| button: Minimise x2, Maximise x2, Close x2, Open images, Swap, Zoom to fit, Side by side, Slider, Difference, Export report, Keep compressed, Bona Vulpes, Olive, Mono, Primary, Default, Secondary, Success, Danger, Ghost, Small, Medium, Large, With icon, Disabled, Loading, Day, Week, Month, Bold x2, Italic x2, Go, Open Sumo Duel, Undo, Redo, Save, Info toast, Success toast, Warning toast, Danger toast, Toast with Undo, Toast by key (counts up), Dismiss x4, Show banner, Success banner, Warning banner, Danger banner, Bring back inline banners, Cancel, Delete x3, Delete (JS), Delete with reason, Delete (slow, fails once), Reset x2, Show 24 recipes, Add recipe x2, More actions, Edit x2, Share x2, Rename, Duplicate, More x2, Red, Teal, Navy, Sand, Purple, square, Grey, locked, Block button, 100% x2, 200% x2, 500%, Make admin x2, Remove x2, Invite, Copy link | demo button; page script index.js handles it | Olive (tests/behaviour.mjs:529); Disabled (tests/behaviour.mjs:87); Loading (tests/behaviour.mjs:354); Day (scripts/states.mjs:44); Week (scripts/states.mjs:43); Bold (scripts/states.mjs:45); Italic (scripts/states.mjs:46); Undo (tests/behaviour.mjs:123); Save (tests/behaviour.mjs:474); Cancel (tests/behaviour.mjs:79); Delete (scripts/states.mjs:282); Reset (tests/behaviour.mjs:102); Add recipe (tests/behaviour.mjs:358); Edit (scripts/states.mjs:280); Share (scripts/states.mjs:287); More (tests/gate.mjs:241); NOT COVERED: Minimise, Maximise, Close, Open images, Swap, Zoom to fit, Side by side, Slider, Difference, Export report, Keep compressed, Bona Vulpes, Mono, Primary, Default, Secondary, Success, Danger, Ghost, Small, Medium, Large, With icon, Month, Go, Open Sumo Duel, Redo, Info toast, Success toast, Warning toast, Danger toast, Toast with Undo, Toast by key (counts up), Dismiss, Show banner, Success banner, Warning banner, Danger banner, Bring back inline banners, Delete (JS), Delete with reason, Delete (slow, fails once), Show 24 recipes, More actions, Rename, Duplicate, Red, Teal, Navy, Sand, Purple, square, Grey, locked, Block button, 100%, 200%, 500%, Make admin, Remove, Invite, Copy link |
| div `data-bv-single`: View x2, Theme preset, Pick a colour, Fill | single-item variant of a control (behaviour in bv.js) | View (tests/behaviour.mjs:131); Theme preset (tests/gate.mjs:136); Pick a colour (tests/gate.mjs:136); Fill (tests/behaviour.mjs:683) |
| input `type=checkbox`: Highlight differences, Subscribe, Remember me, Disabled, Notifications, Sound, Only with photos, Vegetarian, Done: Buy flour | checkbox (toggles) | Remember me (scripts/states.mjs:79); Disabled (tests/behaviour.mjs:87); Sound (scripts/states.mjs:80); NOT COVERED: Highlight differences, Subscribe, Notifications, Only with photos, Vegetarian, Done: Buy flour |
| details: Install link rel="stylesheet" href="htt…, What does the AI import read? A photo o…, Who can see my recipes? Only the people…, Can I print a recipe? Yes: the kit hide… | disclosure: show/hide content (text in label) | NOT COVERED: Install link rel="stylesheet" href="htt…, What does the AI import read? A photo o…, Who can see my recipes? Only the people…, Can I print a recipe? Yes: the kit hide… |
| summary: Install, What does the AI import read?, Who can see my recipes?, Can I print a recipe? | disclosure: show/hide content (text in label) | NOT COVERED: Install, What does the AI import read?, Who can see my recipes?, Can I print a recipe? |
| button `data-bv-tip=Delete`: Delete | tooltip on an icon-only button | Delete (scripts/states.mjs:282) |
| div `data-bv-toggle`: Format | toggles a state | NOT COVERED: Format |
| input `type=input`: Name, Search, Email x2, Servings, Category | text/number/date input (typed value) | Name (tests/behaviour.mjs:450); NOT COVERED: Search, Email, Servings, Category |
| input `type=email`: Email | text/number/date input (typed value) | NOT COVERED: Email |
| select `type=select`: Habitat, Chapter All Soups Desserts | select (choose option) | NOT COVERED: Habitat, Chapter All Soups Desserts |
| input `type=search`: Search | text/number/date input (typed value) | NOT COVERED: Search |
| textarea `type=textarea`: Message | text/number/date input (typed value) | NOT COVERED: Message |
| input `type=radio`: Small, Large, Monthly Resets on the 1st, Weekly Resets on Monday, Once Never resets | radio (selects) | NOT COVERED: Small, Large, Monthly Resets on the 1st, Weekly Resets on Monday, Once Never resets |
| input `type=range`: Volume x2, Speed | range slider (value shown) | NOT COVERED: Volume, Speed |
| button `role=tab`: Overview, Details, Settings, Today, Week | tab: switches the panel | Overview (tests/examples.mjs:24); Details (scripts/states.mjs:88); Settings (scripts/states.mjs:89); Week (scripts/states.mjs:43); NOT COVERED: Today |
| button `commandfor dlg command=show-modal`: Open dialog | dialog/sheet command (commandfor); opens the dialog | Open dialog (tests/gate.mjs:165) |
| button `data-bv-tip=CSS-only, no JS`: Hover me | tooltip on an icon-only button | Hover me (tests/gate.mjs:522) |
| button `data-bv-tip=Shown below data-bv-tip-pos`: Tooltip below | tooltip on an icon-only button; data-bv hook data-bv-tip-pos | Tooltip below (tests/gate.mjs:522) |
| button `commandfor dlg command=close`: Close | dialog/sheet command (commandfor); closes the dialog | Close (tests/gate.mjs:165) |
| button `data-bv-confirm=Reset all settings? data-bv-confirm-label`: Reset (attribute) | asks for confirmation before the action; data-bv hook data-bv-confirm-label | Reset (attribute) (tests/behaviour.mjs:73) |
| button `commandfor sheet command=show-modal`: Filters | dialog/sheet command (commandfor); opens the dialog | Filters (tests/gate.mjs:165) |
| button `commandfor sheet command=close`: Close | dialog/sheet command (commandfor); closes the dialog | Close (tests/gate.mjs:165) |
| button `data-bv-tip=Share`: Share | tooltip on an icon-only button | Share (scripts/states.mjs:287) |
| button `data-bv-step=-1`: Fewer | steps a number up/down | Fewer (tests/behaviour.mjs:279) |
| input `type=number`: Servings | text/number/date input (typed value) | NOT COVERED: Servings |
| button `data-bv-step=1`: More | steps a number up/down | More (tests/gate.mjs:241) |
| div `data-bv-carousel`: Spring Peas, broad beans, lamb. Summer … | carousel next/prev | Spring Peas, broad beans, lamb. Summer … (tests/behaviour.mjs:203) |
| form `data-bv-validate data-bv-continue`: Invite Copy link | validates the form; continues to the next step | Invite Copy link (tests/behaviour.mjs:475) |
| div `data-bv-theme-switch`: (no text) | switches theme preset | (no text) (tests/behaviour.mjs:200) |
| span `data-bv-year`: (no text) | fills in the current year (static text) | (no text) (tests/gate.mjs:39) |

## layouts.html

| element | what it does | covered by |
|---|---|---|
| a `href=#`: Preview, Primitives, Reflow, For free | jumps to a section of this page | NOT COVERED: Preview, Primitives, Reflow, For free |
| a `href=page`: shell.html, Open full page | navigates to another page | shell.html (tests/behaviour.mjs:523); NOT COVERED: Open full page |
| div `data-bv-single`: Preview | single-item variant of a control (behaviour in bv.js) | Preview (tests/gate.mjs:136) |
| button: Both, Phone, Desktop, Export, Print, Share, Archive, Merge | demo button; no page-script handler (kit bv.js or none) | Share (scripts/states.mjs:287); NOT COVERED: Both, Phone, Desktop, Export, Print, Archive, Merge |
| button `role=tab`: Overview, Activity, Members, Billing, Settings | tab: switches the panel | Overview (tests/examples.mjs:24); Settings (scripts/states.mjs:89); NOT COVERED: Activity, Members, Billing |
| button `commandfor dlg command=show-modal`: Open dialog | dialog/sheet command (commandfor); opens the dialog | Open dialog (tests/gate.mjs:165) |
| button `commandfor dlg command=close`: Close x2 | dialog/sheet command (commandfor); closes the dialog | Close (tests/gate.mjs:165) |

## shell.html

| element | what it does | covered by |
|---|---|---|
| a `href=#`: Foxbook, Home, Orders 3, Customers, Reports, Settings, Help | jumps to a section of this page | Foxbook (tests/behaviour.mjs:531); Home (tests/gate.mjs:130); Settings (scripts/states.mjs:89); NOT COVERED: Orders 3, Customers, Reports, Help |
| span `data-bv-slot`: Foxbook, NB, Nuno, Environment | slot demo (app bar slot) | Foxbook (tests/behaviour.mjs:531); NB (tests/behaviour.mjs:524); Nuno (tests/behaviour.mjs:535); Environment (tests/behaviour.mjs:524) |
| button `data-bv-more`: More | opens the phone 'More' sheet | More (tests/gate.mjs:241) |
| button `data-bv-nav-toggle`: Collapse menu | opens/closes the side navigation | NOT COVERED: Collapse menu |
| small `data-bv-slot`: Owner | slot demo (app bar slot) | Owner (tests/behaviour.mjs:524) |
| button: Back, /api/me, Supabase, Cloudflare Access, Signed out, No access, Export, Print, Share, Archive, Duplicate, Merge, Delete, Cancel, Save | demo button; page script shell.js handles it | /api/me (tests/behaviour.mjs:529); Supabase (tests/behaviour.mjs:531); Cloudflare Access (tests/behaviour.mjs:533); Share (scripts/states.mjs:287); Delete (scripts/states.mjs:282); Cancel (tests/behaviour.mjs:79); Save (tests/behaviour.mjs:474); NOT COVERED: Back, Signed out, No access, Export, Print, Archive, Duplicate, Merge |
| button `commandfor dlg command=show-modal`: New order | dialog/sheet command (commandfor); opens the dialog | New order (tests/gate.mjs:165) |
| div `data-bv-single`: /api/me Supabase Cloudflare Access Sign… | single-item variant of a control (behaviour in bv.js) | /api/me Supabase Cloudflare Access Sign… (tests/gate.mjs:136) |
| div `data-bv-identity-gate`: Revenue 4 280 +12% Orders 128 -3% Custo… | identity gate demo | NOT COVERED: Revenue 4 280 +12% Orders 128 -3% Custo… |
| form `data-bv-validate data-bv-continue`: Customer Email Delivery Size Small Medi… | validates the form; continues to the next step | Customer Email Delivery Size Small Medi… (tests/behaviour.mjs:475) |
| input `type=text`: Customer x2 | text/number/date input (typed value) | NOT COVERED: Customer |
| input `type=email`: Email | text/number/date input (typed value) | NOT COVERED: Email |
| input `type=date`: Delivery | text/number/date input (typed value) | NOT COVERED: Delivery |
| select `type=select`: Size Small Medium Large | select (choose option) | NOT COVERED: Size Small Medium Large |
| button `role=tab`: Today, Yesterday, This week, Last week, This month, Last month, This year | tab: switches the panel | NOT COVERED: Today, Yesterday, This week, Last week, This month, Last month, This year |
| button `commandfor dlg command=close`: Close, Cancel, Create | dialog/sheet command (commandfor); closes the dialog | Close (tests/gate.mjs:165); Cancel (tests/behaviour.mjs:79); Create (tests/gate.mjs:165) |

## templates.html

| element | what it does | covered by |
|---|---|---|
| a `href=#`: Sign in x2, Form, Chat, Settings, Status, Profile, Notifications, List+detail, Onboarding, Popup, Lobby, Legal, Forgot password?, Create an account, terms, Back to sign in, Back x4, RO Rita Oliveira rita@example.com, Go home, Caldo verde Soups · 40 min, Arroz doce Sweets · 1 h, Bacalhau à Brás Mains · 50 min, RO Rita added Caldo verde to Soups. 2 m…, JM João commented on your Arroz doce. 1…, AS Ana started following you. Yesterday, MC Marta liked Bacalhau à Brás. Monday, Arroz doce Sweets x2, Caldo verde Soups x2, Bacalhau à Brás Mains x2, What we keep, How we use it, Your choices | jumps to a section of this page | Sign in (tests/behaviour.mjs:536); Form (tests/behaviour.mjs:737); Settings (scripts/states.mjs:89); terms (tests/behaviour.mjs:489); NOT COVERED: Chat, Status, Profile, Notifications, List+detail, Onboarding, Popup, Lobby, Legal, Forgot password?, Create an account, Back to sign in, Back, RO Rita Oliveira rita@example.com, Go home, Caldo verde Soups · 40 min, Arroz doce Sweets · 1 h, Bacalhau à Brás Mains · 50 min, RO Rita added Caldo verde to Soups. 2 m…, JM João commented on your Arroz doce. 1…, AS Ana started following you. Yesterday, MC Marta liked Bacalhau à Brás. Monday, Arroz doce Sweets, Caldo verde Soups, Bacalhau à Brás Mains, What we keep, How we use it, Your choices |
| button `data-bv-provider`: (no text) x2 | provider sign-in demo | (no text) (tests/behaviour.mjs:494) |
| input `type=email`: Email x3, Contact email | text/number/date input (typed value) | Contact email (tests/behaviour.mjs:479); NOT COVERED: Email |
| input `type=password`: Password x2 | text/number/date input (typed value) | NOT COVERED: Password |
| button: Sign in, Create account, Send link, Save recipe, Message actions, Reply, Copy text, Delete, Send, Sign out, Try again, Follow, Mark all read, Cook x2, Share x2, Next, Skip, Dismiss x2, Start game | demo button; no page-script handler (kit bv.js or none) | Sign in (tests/behaviour.mjs:536); Delete (scripts/states.mjs:282); Send (tests/behaviour.mjs:104); Cook (tests/behaviour.mjs:365); Share (scripts/states.mjs:287); Next (tests/behaviour.mjs:433); NOT COVERED: Create account, Send link, Save recipe, Message actions, Reply, Copy text, Sign out, Try again, Follow, Mark all read, Skip, Dismiss, Start game |
| input `type=input`: Name, Title | text/number/date input (typed value) | Name (tests/behaviour.mjs:450); NOT COVERED: Title |
| input `type=checkbox`: I agree to the terms x2, New recipes When someone adds to a book…, Messages, Enabled On every site. x2, Sound x2 | checkbox (toggles) | Sound (scripts/states.mjs:80); NOT COVERED: I agree to the terms, New recipes When someone adds to a book…, Messages, Enabled On every site. |
| form `data-bv-validate data-bv-continue`: Title Contact email Servings I agree to…, (no text) | validates the form; continues to the next step | Title Contact email Servings I agree to… (tests/behaviour.mjs:475); (no text) (tests/behaviour.mjs:475) |
| input `type=number`: Servings | text/number/date input (typed value) | NOT COVERED: Servings |
| textarea `type=textarea`: Message | text/number/date input (typed value) | NOT COVERED: Message |
| div `data-bv-theme-switch`: (no text) | switches theme preset | (no text) (tests/behaviour.mjs:200) |
| input `type=range`: Text size | range slider (value shown) | NOT COVERED: Text size |
| select `type=select`: Weekly digest | select (choose option) | NOT COVERED: Weekly digest |
| button `role=tab`: Recipes, Books, Likes, Today x2, Settings x2 | tab: switches the panel | Settings (scripts/states.mjs:89); NOT COVERED: Recipes, Books, Likes, Today |
| details: Sizes Pick the width from the content: … | disclosure: show/hide content (text in label) | NOT COVERED: Sizes Pick the width from the content: … |
| summary: Sizes | disclosure: show/hide content (text in label) | NOT COVERED: Sizes |
| button `data-bv-copy`: Copy code | copies the snippet to the clipboard | Copy code (tests/behaviour.mjs:40) |

## templates/board.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: Foxbook, Dashboard, People, Board, New recipe, Recipe, States | navigates to another page | Foxbook (tests/behaviour.mjs:531); New recipe (scripts/states.mjs:391); States (tests/behaviour.mjs:650); NOT COVERED: Dashboard, People, Board, Recipe |
| button `data-bv-more`: More | opens the phone 'More' sheet | More (tests/gate.mjs:241) |
| button `data-bv-nav-toggle`: Collapse menu | opens/closes the side navigation | NOT COVERED: Collapse menu |
| button: Add task | demo button; no page-script handler (kit bv.js or none) | NOT COVERED: Add task |
| div `data-bv-state=loading`: (no text) | shows a state demo ({}) | (no text) (tests/behaviour.mjs:362) |

## templates/dashboard.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: Foxbook, Dashboard, People, Board, New recipe, Recipe, States | navigates to another page | Foxbook (tests/behaviour.mjs:531); New recipe (scripts/states.mjs:391); States (tests/behaviour.mjs:650); NOT COVERED: Dashboard, People, Board, Recipe |
| button `data-bv-more`: More | opens the phone 'More' sheet | More (tests/gate.mjs:241) |
| button `data-bv-nav-toggle`: Collapse menu | opens/closes the side navigation | NOT COVERED: Collapse menu |
| button: New payment | demo button; no page-script handler (kit bv.js or none) | NOT COVERED: New payment |
| div `data-bv-state=loading`: (no text) | shows a state demo ({}) | (no text) (tests/behaviour.mjs:362) |

## templates/detail.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: Foxbook, Dashboard, People, Board, New recipe, Recipe, States | navigates to another page | Foxbook (tests/behaviour.mjs:531); New recipe (scripts/states.mjs:391); States (tests/behaviour.mjs:650); NOT COVERED: Dashboard, People, Board, Recipe |
| button `data-bv-more`: More | opens the phone 'More' sheet | More (tests/gate.mjs:241) |
| button `data-bv-nav-toggle`: Collapse menu | opens/closes the side navigation | NOT COVERED: Collapse menu |
| button: Edit recipe | demo button; no page-script handler (kit bv.js or none) | NOT COVERED: Edit recipe |
| article `data-bv-state=loading`: Caldo verde Published Demo Overview His… | shows a state demo ({}) | Caldo verde Published Demo Overview His… (tests/behaviour.mjs:362) |
| button `role=tab`: Overview, History, Notes | tab: switches the panel | Overview (tests/examples.mjs:24); NOT COVERED: History, Notes |

## templates/form.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: Foxbook, Dashboard, People, Board, New recipe, Recipe, States | navigates to another page | Foxbook (tests/behaviour.mjs:531); New recipe (scripts/states.mjs:391); States (tests/behaviour.mjs:650); NOT COVERED: Dashboard, People, Board, Recipe |
| button `data-bv-more`: More | opens the phone 'More' sheet | More (tests/gate.mjs:241) |
| button `data-bv-nav-toggle`: Collapse menu | opens/closes the side navigation | NOT COVERED: Collapse menu |
| form `data-bv-validate data-bv-continue`: Title Contact email Servings I agree to… | validates the form; continues to the next step | Title Contact email Servings I agree to… (tests/behaviour.mjs:475) |
| input `type=input`: Title | text/number/date input (typed value) | NOT COVERED: Title |
| input `type=email`: Contact email | text/number/date input (typed value) | Contact email (tests/behaviour.mjs:479) |
| input `type=number`: Servings | text/number/date input (typed value) | NOT COVERED: Servings |
| input `type=checkbox`: I agree to the terms | checkbox (toggles) | NOT COVERED: I agree to the terms |
| button: Save recipe | demo button; no page-script handler (kit bv.js or none) | NOT COVERED: Save recipe |

## templates/states.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: Foxbook, Dashboard, People, Board, New recipe, Recipe, States | navigates to another page | Foxbook (tests/behaviour.mjs:531); New recipe (scripts/states.mjs:391); States (tests/behaviour.mjs:650); NOT COVERED: Dashboard, People, Board, Recipe |
| button `data-bv-more`: More | opens the phone 'More' sheet | More (tests/gate.mjs:241) |
| button `data-bv-nav-toggle`: Collapse menu | opens/closes the side navigation | NOT COVERED: Collapse menu |
| button: Primary, Default, Ghost, Danger, Small, Disabled, Download | demo button; no page-script handler (kit bv.js or none) | Disabled (tests/behaviour.mjs:87); NOT COVERED: Primary, Default, Ghost, Danger, Small, Download |
| input `type=input`: Default, Invalid, Disabled, Read-only | text/number/date input (typed value) | Disabled (tests/behaviour.mjs:87); NOT COVERED: Default, Invalid, Read-only |
| div `data-bv-state=loading`: Weekly report Visitors, secrets found a… | shows a state demo ({}) | Weekly report Visitors, secrets found a… (tests/behaviour.mjs:362) |
| div `data-bv-state=empty`: hidden content | shows a state demo ({}) | hidden content (tests/behaviour.mjs:362) |
| div `data-bv-state=error`: hidden content | shows a state demo ({}) | hidden content (tests/behaviour.mjs:362) |
| div `data-bv-state=noaccess`: hidden content | shows a state demo ({}) | hidden content (tests/behaviour.mjs:362) |
| div `data-bv-state=readonly`: Title | shows a state demo ({}) | Title (tests/behaviour.mjs:362) |
| input `data-bv-edit type=input`: Title | inline edit field; text/number/date input (typed value) | Title (tests/behaviour.mjs:367) |

## templates/table.html

| element | what it does | covered by |
|---|---|---|
| a `href=page`: Foxbook, Dashboard, People, Board, New recipe, Recipe, States | navigates to another page | Foxbook (tests/behaviour.mjs:531); New recipe (scripts/states.mjs:391); States (tests/behaviour.mjs:650); NOT COVERED: Dashboard, People, Board, Recipe |
| button `data-bv-more`: More | opens the phone 'More' sheet | More (tests/gate.mjs:241) |
| button `data-bv-nav-toggle`: Collapse menu | opens/closes the side navigation | NOT COVERED: Collapse menu |
| button: Add person | demo button; no page-script handler (kit bv.js or none) | NOT COVERED: Add person |
| div `data-bv-state=loading`: (no text) | shows a state demo ({}) | (no text) (tests/behaviour.mjs:362) |

## theme.html

| element | what it does | covered by |
|---|---|---|
| input `type=color`: Brand colour, Page background, light, Page background, dark, Panel, light, Panel, dark, Text, light, Text, dark, Secondary text, light, Secondary text, dark, Outline and shadow, light, Outline and shadow, dark | colour picker (sets theme colour) | NOT COVERED: Brand colour, Page background, light, Page background, dark, Panel, light, Panel, dark, Text, light, Text, dark, Secondary text, light, Secondary text, dark, Outline and shadow, light, Outline and shadow, dark |
| select `type=select`: Display font (headings, big numbers), Body font, Habitat | select (choose option) | NOT COVERED: Display font (headings, big numbers), Body font, Habitat |
| input `type=range`: Corner radius, Border width, Shadow offset, Overall size, Volume | range slider (value shown) | NOT COVERED: Corner radius, Border width, Shadow offset, Overall size, Volume |
| button: Reset to the kit, Copy the :root block, Primary, Default, Ghost, Delete, Disabled | demo button; page script theme.js handles it | Delete (scripts/states.mjs:282); Disabled (tests/behaviour.mjs:87); NOT COVERED: Reset to the kit, Copy the :root block, Primary, Default, Ghost |
| input `type=input`: Name | text/number/date input (typed value) | Name (tests/behaviour.mjs:450) |
| input `type=checkbox`: Subscribe, Notifications | checkbox (toggles) | NOT COVERED: Subscribe, Notifications |
| input `type=radio`: Small | radio (selects) | NOT COVERED: Small |
| button `role=tab`: Overview, Details | tab: switches the panel | Overview (tests/examples.mjs:24); Details (scripts/states.mjs:88) |
| a `href=#`: An interactive card A link, so it gets … | jumps to a section of this page | NOT COVERED: An interactive card A link, so it gets … |
