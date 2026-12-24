// The small app of the home page: a shopping list that grows one part per step. `<div data-home-app="N" data-new="part">` in
// docs/pages/index.html becomes the list with its first N parts (button, field, card, list, message); the rest are empty places of the same size.
const ITEMS = [["Bread", true], ["Milk", false], ["Apples", false]];
const icon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const slot = (cls, label) => `<div class="home-slot ${cls}" aria-hidden="true">${label}</div>`;

const app = (stage, fresh, n) => {
  const id = `home-need-${n}`;
  const cls = (part, own) => `${own}${fresh === part ? " home-new" : ""}`;
  const row = ([name, done]) => `<li><label class="bv-list__item"><input type="checkbox"${done ? " checked" : ""}><span class="bv-list__main">${name}</span></label></li>`;
  const parts = [
    stage >= 3 ? `<p class="bv-card__title ${cls("card", "home-app__title")}">Shopping list</p>` : slot("home-app__title", "title"),
    stage >= 2 ? `<div class="bv-field ${cls("field", "home-app__field")}"><label for="${id}">What do you need?</label><input class="bv-input" id="${id}" value="Eggs" autocomplete="off" maxlength="24"></div>` : slot("home-app__field", "field"),
    `<button type="button" class="bv-btn bv-btn--primary ${cls("button", "home-app__add")}" data-home-add>${icon("plus")} Add</button>`,
    stage >= 4 ? `<ul class="bv-list ${cls("list", "home-app__items")}" aria-label="Shopping list" data-home-list>${ITEMS.map(row).join("")}</ul>` : slot("home-app__items", "list"),
    stage >= 5 ? `<div class="bv-alert bv-alert--success ${cls("message", "home-app__msg")}">${icon("check")}<div class="bv-alert__body" data-home-msg>2 things left to buy.</div></div>` : slot("home-app__msg", "message"),
  ];
  const note = stage >= 4 ? "" : `<p class="home-note bv-muted" data-home-note></p>`;
  return `<div class="${cls("card", `home-app ${stage >= 3 ? "bv-card" : "home-app--loose"}`)}" data-stage="${stage}"><div class="home-app__in">\n      ${parts.join("\n      ")}\n    </div></div>${note}`;
};

export const homeApps = (html) => {
  let n = 0;
  return html.replace(/<div data-home-app="(\d)"(?: data-new="(\w+)")?><\/div>/g, (_, stage, fresh) => app(+stage, fresh, ++n));
};
