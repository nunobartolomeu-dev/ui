# App survey: hand-built UI the kit could provide (2026-12-02)

Method: grep/skim of each app's components, routes and per-page CSS (excerpts only; counts are files, approximate).
Kit today (src/*.css, site/): actionbar, alert, app shell (`bv-app`), badge, banner(+float/page), btn (+icon/lg/sm/quiet/ghost),
card (+colour), check, close, container, dialog (`<dialog>`: head/body/foot), field(+error), flag, footer, form-row, grid, group(+scroll),
header, hint, input/input-group, label, lang, list, menu, progress, scroll-fade/scroll-x, seg, skeleton, spinner, split(+aside),
stack/cluster/switcher/center, stat, surface, switch, table(+wrap), tabs/tab/tabpanel, tag, toast(s), toolbar, window.
Not in kit: avatar, bottom sheet, popover/overflow menu trigger, combobox, accordion, stepper, slider/range, empty state, chat, carousel, tooltip, page header with back, auth page.

Adoption: cookbook (kit, ~91 `bv-btn`, 36 `bv-card`), Moni (kit + Tailwind/Radix wrappers), tricky-snatchers (kit: card/btn/input/badge/banner),
sumoduel (themed, 196 `bv-` refs but ~60 own classes), FightGrid (NO kit: own Tailwind-style `components/ui/*`, 6 files), engineFPS (NO kit, inline styles + own CSS),
rato (popup on kit), bicharada (Compose twin wired, `Ui.kt` still hand-rolls Btn/Card/TopBar/Segmented; "not restyled yet"), kit-smoke (nothing).

## 1. Pattern table

| Pattern | Hand-built by (example) | In kit? | Reuse |
|---|---|---|---|
| Bottom sheet / modal panel | cookbook `lib/book/Social.svelte` (`.sheet`+`.sheet-bg`, 5 files: ImportDialog, BookSettings, Social, AddRecipe, book page); engineFPS `ui/play/Modals.tsx`; sumoduel overlays (`index.html`) | partial (`bv-dialog` is centred only; Moni re-skins Radix to match, `Modal.tsx`) | 4 apps |
| Avatar (initials/photo, sizes, stack) | cookbook `lib/ui/Avatar.svelte`; Moni `icons/AvatarFallback.tsx`; FightGrid `ui/Avatar.tsx`; tricky `.avatar` | no | 4 |
| Page header with back + title + actions | engineFPS `ui/ScreenHeader.tsx`; bicharada `Ui.kt` TopBar; cookbook per-route `<header>`; Moni `layout/TopBar.tsx`; FightGrid `SectionHeader.tsx` | partial (`bv-header` is site chrome) | 5 |
| Empty state | Moni `ui/EmptyState.tsx`; FightGrid `components/EmptyState.tsx`; cookbook `.empty` (12 files: plan, cooked, shopping) | no | 3 |
| Inline form error / field message | cookbook `.err` redefined in 4 files (login, plan, families, ImportDialog); Moni `ui/FormField.tsx` | partial (`bv-field--error`, but no standalone error line/summary) | 3 |
| Segmented / tabs | Moni `SegmentedControl.tsx`; FightGrid `ProfileTabs.tsx`; sumoduel `.tabs`,`.seg`; bicharada `Segmented`; cookbook `.tabs` (ImportDialog, admin) | yes (`bv-seg`, `bv-tabs`) but 4 apps still rebuild | 5 |
| Overflow / action menu (popover) | cookbook chat message `⋯` menu (`routes/chat/[id]`); Moni `MemberSwitcher.tsx`; FightGrid PostCard | partial (`bv-menu` styles only, no trigger/positioning/keyboard) | 3 |
| Combobox / autocomplete / picker | Moni `CategorySubcategoryPicker.tsx` (409 lines), `IconPicker`, `SearchModal`; cookbook Book search; sumoduel names picker | no | 3 |
| Chat / message list + composer | cookbook `routes/chat/[id]/+page.svelte`; FightGrid `ConversationPage.tsx`; sumoduel `.msg`; tricky `.log` | no | 3 |
| Feed / post card + reactions | cookbook `lib/ui/Feed.svelte`, `Reactions.svelte`; FightGrid `PostCard.tsx`, `StoriesBar` | no (`bv-card` only) | 2 |
| Carousel / snap scroller | FightGrid `PhotoCarousel.tsx`, `StoriesBar`; cookbook `Seasonal`, `bv-scroll-x` use | partial (`bv-scroll-x`, no snap/dots) | 2 |
| Stat / KPI card, progress ring | Moni `StatCard`, `CircularProgress`; FightGrid `TrainingSummary`; sumoduel `.stat`,`.meter` | yes (`bv-stat`, `bv-progress`; no ring) | 3 |
| Currency/number input, stepper | Moni `CurrencyInput.tsx`; cookbook servings in recipe page; sumoduel `.pad` | no | 3 |
| Slider / range | cookbook `routes/me` (`type="range"`); bicharada `BvSlider` (twin only); sumoduel settings | partial (Compose only) | 3 |
| Radio cards / choice list | Moni `RadioCardGroup.tsx`; FightGrid `RulePicker`; sumoduel `.opt`; cookbook `.opt` | no | 4 |
| Toast / snackbar trigger | cookbook `msg` strings in Book, plan; Moni `BudgetFormPage` | yes (CSS) but no JS API (`BV.toast()`) | 2 |
| Accordion / disclosure | cookbook `routes/ai` (`<details>`), FightGrid ProfileViewPage | no | 2 |
| Image upload / photo picker | Moni `ImageUpload.tsx`; FightGrid `PhotoPicker.tsx`; cookbook AddRecipe | no | 3 |
| QR display | cookbook `QrDialog`, `InviteQR`; tricky `.qr` | no (cookbook wraps `bv-dialog`) | 2 |
| Bottom nav / tab bar (mobile) | Moni `BottomNav.tsx`; tricky `.tabbar`; FightGrid layout; cookbook layout | partial (`bv-app__nav` shell) | 4 |
| Leaderboard / ranking list, podium | sumoduel `.rk-*`; tricky `.podium`; FightGrid `LeaderboardPage`; bicharada `Leaderboard` | no | 4 |
| Charts + tooltip | Moni `NetWorthChart`, `MoneyFlowChart` (recharts) | no (out of scope? keep to tokens) | 1 |
| Tooltip | cookbook uses native `title=` (9 files); Moni charts | no | 2 |

## 2. Page templates in 2+ apps

| Template | Examples |
|---|---|
| Login / register / forgot / reset | cookbook `routes/login`; Moni `pages/auth/{Login,Register}Page.tsx` (+`AuthIllustration`); FightGrid `LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `ResetPasswordPage`; sumoduel `accounts.js` + index.html account screens; bicharada `Welcome`/`GoogleButton` |
| Settings (toggles, sliders, language, theme, notifications) | cookbook `routes/me`, `NotifSettings.svelte`; FightGrid `SettingsPage`, `NotificationPreferencesPage`; Moni `ProfilePage`; sumoduel settings; bicharada `SettingsScreen`; engineFPS `settings/SettingsView.tsx` |
| Chat / conversation + inbox | cookbook `routes/chat`; FightGrid `MessagesPage` + `ConversationPage` |
| List + detail (master/detail, `bv-split`) | cookbook `book/[id]`, `r/[id]`; Moni transactions list/detail; FightGrid events/gyms |
| Empty / error / 404 / loading | Moni `EmptyState`, `ErrorBoundary`; FightGrid `EmptyState`, `ErrorBoundary`, `Skeleton`; cookbook ad hoc |
| Profile (avatar, stats, tabs, follow) | cookbook `routes/u/[id]`; FightGrid `ProfileViewPage`/`FighterProfilePage`; sumoduel `.career`, `.rankcard` |
| Notifications list | cookbook `routes/notifications`; FightGrid `NotificationsPage`; Moni `pages/notifications` |
| Legal / privacy / terms | cookbook `routes/{privacy,terms}`; FightGrid `LegalPages.tsx` |
| Onboarding / splash / welcome | FightGrid `SplashPage`, `OnboardingPage`; bicharada `Welcome`; cookbook landing `+page.svelte`; engineFPS `title/` |
| Leaderboard | sumoduel, tricky podium, FightGrid `LeaderboardPage`, bicharada |
| Lobby / room (game join code, QR, seats) | sumoduel `.room`, tricky `host.html`/`phone.html` (`.lobby-grid`, `.seats`, `.code`) |

## 3. Ranked recommendations (reuse x how often apps got it wrong)

| # | Addition | Compose twin? |
|---|---|---|
| 1 | `bv-sheet`: bottom sheet (and side panel on wide) on `<dialog>`, safe-area, drag-free, same head/body/foot as `bv-dialog` (cookbook re-implements it 5x with z-index/animation bugs; Moni re-skins Radix to fake the dialog) | yes (ModalBottomSheet) |
| 2 | `bv-avatar` (+ `--sm/--lg`, initials fallback, image, `bv-avatar-stack`) | yes |
| 3 | `bv-page-head`: back button + title + subtitle + actions (5 apps, each different) | yes (TopBar, bicharada hand-rolls) |
| 4 | `bv-empty` empty state (icon, title, hint, action) + `bv-error-text` standalone field error line | yes (Empty) |
| 5 | Auth page template: `bv-auth` card layout with provider button, divider "or", field errors, link row | yes (bicharada Welcome/GoogleButton) |
| 6 | Settings template: `bv-setting` row (label + hint + control: switch/seg/slider/select) | yes (SettingsScreen) |
| 7 | Chat: `bv-chat` list, bubble (mine/theirs), day divider, composer bar, overflow menu | no |
| 8 | Popover / overflow menu with trigger JS (`bv.js`: position, Esc, outside click, arrow keys, `aria-haspopup`) | no (DropdownMenu) |
| 9 | `bv-choice`: radio-card group / option tiles (4 apps) | yes |
| 10 | Combobox / autocomplete (`bv-combo`) with keyboard + filter; picker sheet variant | no |
| 11 | Bottom tab bar (`bv-app__tabbar`) with badge counts, safe-area | yes (NavigationBar) |
| 12 | `BV.toast(msg, kind)` JS helper for existing `bv-toast` (apps write ad hoc `msg` state) | yes (Snackbar) |
| 13 | Snap carousel (`bv-carousel`: snap, dots, optional arrows) | no |
| 14 | Leaderboard row / podium (`bv-rank`) | yes (bicharada, sumoduel) |
| 15 | Number stepper + currency input, `bv-range` slider styling, `bv-disclosure` (`<details>`), tooltip (`[data-tip]`) | slider/stepper yes |

Also worth it for native: adopt existing twin parts in bicharada `Ui.kt` (Btn, Card, Segmented, TopBar duplicate BvButton/BvCard/Seg) before adding new ones.

## 4. Kit parts apps work around or override

- `bv-card` padding overridden in cookbook login (`.bv-card { padding: 24px }`) and Moni `index.css` (`padding: 1rem`): add `bv-card--pad-lg`/density token or fix default.
- `bv-btn`/`bv-input`/`bv-list__item` forced to `min-height: 44px` in Moni, `bv-stat` padding and value size too: touch-size should be the default (or a token), not an app override.
- `bv-btn` font/size overridden (cookbook `.add .bv-btn { font-size: 22px }`, `.cta .bv-btn--lg` font-family): no button size beyond sm/lg; font-family not tokenised per context.
- `bv-footer` re-gridded in cookbook `Footer.svelte` (3-col with mobile collapse): footer variants (brand left / links centre / lang right) belong in the kit.
- `bv-check` forced to row layout in cookbook `routes/me` (`label.bv-check { flex-direction: row }`): default stacking is wrong inside forms.
- Print: cookbook print route hides `bv-app__nav/top/footer` with `!important`: kit needs a `@media print` reset.
- Moni Modal: Radix `<div>` fakes `bv-dialog[open]` plus hand-copied scrim (`color-mix(... --bv-shadow-color 70%)`): kit should expose the scrim as a class/token (`bv-scrim`) so non-`<dialog>` frameworks reuse it.
- `bv-dialog` (cookbook `QrDialog`) needs hand-written click-outside close (`e.target === dlg`) in each app: put in `bv.js`.
- `.err` redefined in 4 cookbook files: no kit class for an error line.
- FightGrid and engineFPS ignore the kit entirely (own Button/Card/TextField/Avatar/Skeleton, inline styles); `bv-skeleton` exists but FightGrid still ships its own `Skeleton.tsx`: a sign of a gap in discoverability or look (both are dark, game-like themes).
- bicharada: Compose twin exists (BvButton, BvCard, BvSwitch, BvSlider, BvBadge) yet `Ui.kt` uses private Btn/Card/Segmented; twin lacks Seg, TopBar, Dialog/Sheet, Avatar, Empty.
