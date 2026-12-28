// Stylelint for src/*.css: the standard config, plus "no literal colours or px sizes outside src/tokens.css" (the theme contract).
// Rules switched off below fight the kit's deliberate compact style; we don't rewrite components for them.
const colourProps = [
  "/color$/", "fill", "stroke", // whole-value colour properties; shorthands (border, box-shadow...) are covered by the literal-colour rule below
];

// a gradient or stripe that holds both the accent and the warning yellow, in either order
const ACCENT_WITH_YELLOW = "/gradient\\((?=[^]*--bv-accent\\b)(?=[^]*--bv-warning\\b)/";

export default {
  extends: ["stylelint-config-standard"],
  plugins: ["stylelint-declaration-strict-value"],
  rules: {
    "scale-unlimited/declaration-strict-value": [colourProps, {
      ignoreValues: ["/^(Canvas|CanvasText|ButtonFace|ButtonText|ButtonBorder|Field|FieldText|Highlight|HighlightText|GrayText|LinkText|Mark|MarkText)$/", "transparent", "currentColor", "inherit", "initial", "unset", "none", "auto", "0", "revert", "revert-layer"],
      ignoreFunctions: true, // var(), color-mix(), light-dark() are fine; literals inside them are caught by the colour-literal rule below
      disableFix: true,
      message: "Colours are tokens: use var(--bv-*) (literals live in src/tokens.css only)",
    }],
    // literal colours anywhere in a value (also inside color-mix() etc.): the old grep, now a rule; relative colours from a token, oklch(from var(...)), are not literals
    "declaration-property-value-disallowed-list": [{ "/.*/": ["/#[0-9a-fA-F]{3,8}\\b/", "/\\b(rgb|rgba|hsl|hsla|oklch|oklab|lab|lch|hwb)\\((?!from var\\()/", "/(^|[^\\w.-])-?(\\d*\\.)?\\d*[1-9]\\d*px\\b/", "/var\\(--bv-(orange|yellow|green|red|blue)\\b/", ACCENT_WITH_YELLOW], "/^(text-align|float|clear)$/": ["/^(left|right)$/"] }, { message: "Literal colour or px size (use a token; px = calc(N * var(--bv-u)); literals live in src/tokens.css only), raw palette token (tier 1: use the semantic token, e.g. --bv-accent / --bv-success), the accent beside yellow in one gradient (owner, 2026-11-24: pair it with --bv-cream), or text-align/float/clear left|right (use start|end)" }],
    // fonts and pictures are self-hosted: an app or extension copies the kit and must not depend on another server
    "function-url-scheme-disallowed-list": [["/^https?$/"], { message: "Self-host the file (site/v1/), the kit loads nothing from another server" }],
    // RTL: logical properties only (inset-inline-*, margin-inline-*, border-start-start-radius...), no physical left/right
    "property-disallowed-list": [["/^(margin|padding|scroll-margin|scroll-padding)-(left|right)$/", "/^border-(left|right)(-|$)/", "/^border-(top|bottom)-(left|right)-radius$/", "left", "right"], { message: "Physical left/right property: use the logical one (margin-inline-start, inset-inline-end, border-start-start-radius...) so RTL mirrors" }],
    // compact one-line rules and flat blocks are the kit style
    "declaration-block-single-line-max-declarations": null,
    "declaration-empty-line-before": null,
    "rule-empty-line-before": null,
    "comment-empty-line-before": null,
    "at-rule-empty-line-before": null,
    "custom-property-empty-line-before": null,
    // short hex, legacy rgb()/alpha notation, keyword case: tokens are written for brevity
    "color-function-notation": null,
    "alpha-value-notation": null,
    "color-hex-length": null,
    "value-keyword-case": null,
    "shorthand-property-no-redundant-values": null,
    "declaration-block-no-redundant-longhand-properties": null,
    // BEM-ish names (bv-card__title--x) and --bv-* tokens are the public naming
    "selector-class-pattern": null,
    "custom-property-pattern": null,
    "keyframes-name-pattern": null,
    // @import "x.css" string form is what lightningcss bundling uses
    "import-notation": null,
    "media-feature-range-notation": null,
    "selector-not-notation": null,
    "no-descending-specificity": null,
    // vendor prefixes are kept on purpose for older engines; some selectors are split on purpose to keep cascade order
    "property-no-vendor-prefix": null,
    "value-no-vendor-prefix": null,
    "no-duplicate-selectors": null,
    // @property initial-value: 0px keeps the <length> syntax explicit
    "length-zero-no-unit": null,
  },
  overrides: [
    { files: ["src/tokens.css"], rules: { "scale-unlimited/declaration-strict-value": null, "declaration-property-value-disallowed-list": null } },
  ],
};
