// Unit tests for src/format.js (bv.format) per locale, in node (no browser): node --test tests/format.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { format, bvLocale } from "../src/format.js";

const NOW = new Date("2026-12-11T12:00:00Z");
const flat = (s) => s.replace(/[\u00a0\u202f]/g, " "); // ICU uses (narrow) no-break spaces as separators
// Expected strings are what CLDR gives for each locale (node 22 full ICU): grouping, decimal comma, currency position, plural forms.
const CASES = {
  "pt-PT": { number: "1 234 567,89", compact: "48,2 mil", percent: "8,4%", currency: "1234,50 €", currencyCompact: "48,2 mil €", date: "11/12/2026", yesterday: "ontem", ago: "há 3 dias", signed: "+3,2" },
  en: { number: "1,234,567.89", compact: "48.2K", percent: "8.4%", currency: "€1,234.50", currencyCompact: "€48.2K", date: "Dec 11, 2026", yesterday: "yesterday", ago: "3 days ago", signed: "+3.2" },
  "es-ES": { number: "1.234.567,89", compact: "48,2 mil", percent: "8,4 %", currency: "1234,50 €", currencyCompact: "48,2 mil €", date: "11 dic 2026", yesterday: "ayer", ago: "hace 3 días", signed: "+3,2" },
  ru: { number: "1 234 567,89", compact: "48,2 тыс.", percent: "8,4 %", currency: "1 234,50 €", currencyCompact: "48,2 тыс. €", date: "11 дек. 2026 г.", yesterday: "вчера", ago: "3 дня назад", signed: "+3,2" },
};

for (const [locale, want] of Object.entries(CASES)) {
  test(`format in ${locale}`, () => {
    const f = (kind, v, o) => flat(format(kind, v, { locale, now: NOW, ...o }));
    assert.equal(f("number", 1234567.891, { decimals: 2 }), want.number);
    assert.equal(f("compact", 48200), want.compact);
    assert.equal(f("percent", 0.084), want.percent);
    assert.equal(f("currency", 1234.5, { currency: "EUR" }), want.currency);
    assert.equal(f("currency", 48200, { currency: "EUR", notation: "compact" }), want.currencyCompact);
    assert.equal(f("date", "2026-12-11T12:00:00Z"), want.date);
    assert.equal(f("relative", "2026-12-10T12:00:00Z"), want.yesterday);
    assert.equal(f("relative", "2026-12-08T12:00:00Z"), want.ago);
    assert.equal(f("number", 3.2, { signed: true, decimals: 1 }), want.signed);
  });
}

test("relative picks the unit", () => {
  const r = (iso) => format("relative", iso, { locale: "en", now: NOW });
  assert.equal(r("2026-12-11T12:00:30Z"), "in 30 seconds");
  assert.equal(r("2026-12-11T09:00:00Z"), "3 hours ago");
  assert.equal(r("2026-12-18T12:00:00Z"), "next week");
  assert.equal(r("2025-12-11T12:00:00Z"), "last year");
});

test("bare pt and es mean the European variants", () => {
  assert.equal(bvLocale("pt"), "pt-PT");
  assert.equal(bvLocale("es"), "es-ES");
  assert.equal(bvLocale("ru"), "ru");
  assert.equal(flat(format("currency", 1234.5, { locale: "pt", currency: "EUR" })), CASES["pt-PT"].currency);
});

test("bad input comes back as text, timestamps and Dates work", () => {
  assert.equal(format("number", "abc", { locale: "en" }), "abc");
  assert.equal(format("date", "nope", { locale: "en" }), "nope");
  assert.equal(format("date", NOW, { locale: "en" }), "Dec 11, 2026");
  assert.equal(format("date", String(NOW.getTime()), { locale: "en" }), "Dec 11, 2026");
  assert.equal(format("number", "1234.5", { locale: "en" }), "1,234.5");
});

test("weekday date styles follow the locale", () => {
  const d = new Date(2026, 11, 21); // Monday, local time
  assert.equal(flat(format("date", d, { locale: "en-GB", dateStyle: "weekday" })), "Mon 21 Dec");
  assert.equal(flat(format("date", d, { locale: "en-GB", dateStyle: "weekdayLong" })), "Monday 21 December");
  assert.equal(flat(format("date", "2026-12-21", { locale: "en-GB", dateStyle: "weekday" })), "Mon 21 Dec"); // a date-only string is a calendar day in any time zone
  assert.match(flat(format("date", d, { locale: "pt-PT", dateStyle: "weekdayLong" })), /segunda-feira.*21.*dezembro/);
  assert.match(flat(format("datetime", d, { locale: "en-GB", dateStyle: "weekday" })), /^Mon 21 Dec/);
});

test("late counts calendar days", () => {
  const now = new Date(2026, 11, 21, 23, 30);
  const late = (v, locale = "en") => format("late", v, { locale, now });
  assert.equal(late("2026-12-19"), "2 days late");
  assert.equal(late("2026-12-20"), "1 day late");
  assert.equal(late(new Date(2026, 11, 20, 0, 5)), "1 day late"); // calendar days, not 24-hour spans
  assert.equal(late("2026-12-21"), "today");
  assert.equal(late("2026-12-22"), "tomorrow");
  assert.equal(late("2026-12-01"), "20 days late");
  assert.equal(late("2026-12-19", "pt"), "2 dias de atraso");
  assert.equal(late("2026-12-19", "es"), "2 días de retraso");
  assert.match(late("2026-12-19", "ru"), /2 дня/);
  assert.equal(late("nope"), "nope");
});
