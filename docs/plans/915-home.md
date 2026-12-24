# Home page as a story (#915): the plan and the words

Built as drawn (branch `home-real`). The words are in `docs/pages/index.html`, the small app in `docs/home-app.mjs`, the behaviour in
`site/home.js`, the layout in `site/doc.css` (`.home-*`), pictures and fonts in `site/home/`. Checks: `scripts/gate-browser.sh home`.

## UNDECIDED: licence
The page says "Paste these at the top of your web page" but nowhere under which licence other people may use the kit. Owner decides; until then
the page says nothing about it. (The licence of the two borrowed fonts is settled: `site/home/OFL.txt`.)

## Decided while building
- **The rule in the dark:** the sentence speaks of a dark outline, which hardly shows on the dark page. Its example (flat box and "Press me")
  always stands on a patch in the light look. In light the patch has the page's own colour, so it can't be seen. Without JavaScript the patch
  follows the page.
- **Theme button:** on a device set to light, the first press goes straight to dark, because "light" would look the same. On this page that
  leaves out fixing the light look on a light device; every other page still has it.
- **Weight:** 88 KB at first (compressed), 72 KB of pictures when scrolling to the real apps, 22 KB (Sumo Duel) and 38 KB (Receitas) of letters
  only when that look is pressed. Zen Maru Gothic was cut down to the Latin letters (255 to 22 KB).

## The small app: a shopping list
- Everyone has written one, so nobody has to learn the example first.
- It needs exactly the five parts, and each one is missed until it arrives: a button with nothing to add, a field with nowhere to put the
  word, a card with nothing in it, a list, then a message that says it worked.
- What the visitor types stays: the same items come back in every later step, so by the end it is their list.
- A plant-watering list was the other choice. It needs dates before it makes sense, and it has no reason for a text field.

## The words
Kit parts are named in brackets. "Press" is what the visitor can do in that step.

| # | Heading | The one sentence | Sees | Press |
|---|---|---|---|---|
| 1 | Ready-made parts for small apps. | The Bona Vulpes UI Kit gives you buttons, fields, cards and lists that already match, so you can put together an app like this one. | The finished list, working | Add, tick, the main button "Show me how" |
| 2 | Why it exists | One person makes all the Bona Vulpes apps, and each new one used to start from nothing; now they all start from the same parts. | Four app names, one set of parts | Nothing |
| 3 | One rule to remember | If it has a dark outline and a hard shadow, you can press it. | A flat box beside a button | The button; the flat box does nothing |
| 4 | Now build the list | Five parts, one at a time. | Heading only | Nothing |
| 4a | First, a button | It goes down when you press it, so you know it worked. | The button; four empty places | Add |
| 4b | A field to type in | Now you can say what to add. | Field joins | Type, Add |
| 4c | A card to hold it together | A card keeps things that belong together in one place. | Card and title join | Type, Add |
| 4d | A list that remembers | Everything you add gets its own line, and you tick it when it is in the basket. | List joins | Add, tick |
| 4e | A message that answers | The app tells you what just happened, in plain words. | Message joins; finished | Add, tick |
| 5 | Make it yours | Change one colour and every part follows. | The list and what changed in the code | Three apps' looks, then any colour |
| 6 | Any screen, day or night | The same list fits a phone and a computer, in light and in dark. | Both, side by side | Swap day and night |
| 7 | Made for everyone | It works without a mouse, with bigger text, and it keeps still if your device asks for less movement. | The list and the keys to use | Tab and Space, "Bigger text" |
| 8 | Real apps use it | These are three you can open now. | Three real pictures | Each opens the app |
| 9 | Start with two lines | Paste these at the top of your web page, and every part is ready to use. | The two lines | Copy; doors to Components, Templates, Guides |

Top bar: name, Components, Templates, Guides, light/dark button. No side menu.

## Where each fact comes from
- One maker, each app from nothing: the owner's words in the two-weeks plan, 1.4. Confirm "one person" is fine in public.
- The rule: `src/surfaces.css`. A plain `.bv-card` has a soft line and no shadow; `a.bv-card` and `.bv-card--interactive` get outline and shadow.
  Exceptions to settle before the page says it: `.bv-window` has a hard shadow and cannot be pressed (not used here).
- One colour, every part follows: `--bv-accent` in `src/tokens.css`; hover, pressed and soft colours are worked out from it.
- Less movement: `prefers-reduced-motion` in `src/tokens.css`. Bigger text: `--bv-scale`, same file.
- The two lines: `README.md`, "Use".
- Real apps: a copy of `bv.css` is in the repositories of Sumo Duel, Receitas, Tricky Snatchers and TODO. Pictures and addresses:
  `bonavulpes-site/app/content/apps/*.json`. TODO is private, so it is named but has no picture.

## The looks of the three apps, as they are in their code
- **TODO** sets no colours of its own: it is the kit's own look. Pressing TODO brings the page back to orange.
- **Receitas**: olive (gold at night), white cards, Playfair Display headings (`cookbook/src/app.css`).
- **Sumo Duel** uses the kit's orange for its buttons; only its letters differ. The page uses the red of the game's signal
  (`--red`, `sumoduel/public/theme.css`), because otherwise pressing it changes almost nothing. **Owner decides.**

## Kit parts used
Header, button, field, card, list, alert, badge, toggle group, colour swatches, code with copy button, light/dark button, grid, stack, cluster.

## Parts that deserve a kit part (the page has its own layout-only styles for these)
1. Story step: words on one side, the example on the other; stacked on a phone (`.home-step`).
2. Page opening with a large title (`.home-hero`, `.home-title`); the kit's section title is a small label.
3. Empty place: a dashed box where a part will go (`.home-slot`).
4. Device frame: phone and computer (`.home-phone`, `.home-computer`).
5. Picture card: a pressable card with a picture on top (`.home-shot`), and door cards in a row (`.home-door`).
6. Day or night on one part of a page (`.home-day`, `.home-night`): the built `bv.css` fixes light or dark on the page root, so `home.js` repeats the tokens.
7. Colour field for "Any colour" (`.home-any`): the browser's own one is used; the house rule says nothing may look native.

## How it behaves
- Plain page: every step is written in the HTML with its own copy of the list at that stage. No JavaScript = the steps, stacked, in order.
- With JavaScript the copies share one list. Empty places keep their size, so nothing below moves.
- Jumping to the middle works: each step shows the whole app so far.

## Kit-use count of this page (lead, 2026-12-24)
The adoption gate counts three things here that an app must not have: 3 fonts of its own, 7 theme settings, 1 look at the device's light or dark. They are
the subject of the page (the visitor dresses the list like Sumo Duel or Receitas, picks a colour, enlarges the text) and the first press of the theme button.
The baseline of the docs site was raised for exactly these (4: 3, 5: 7, 7: 1). Anything above them still fails; the apps' own limit stays 0.
