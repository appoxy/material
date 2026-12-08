/**
 * Material Design 3 Typography System Tokens.
 * These map CSS custom properties to their M3 baseline defaults.
 */
export declare const typescaleTokens: {
    '--md-ref-typeface-brand': string;
    '--md-ref-typeface-plain': string;
    '--md-ref-typeface-weight-regular': string;
    '--md-ref-typeface-weight-medium': string;
    '--md-ref-typeface-weight-bold': string;
    '--md-sys-typescale-display-large-font': string;
    '--md-sys-typescale-display-large-weight': string;
    '--md-sys-typescale-display-large-weight-prominent': string;
    '--md-sys-typescale-display-large-size': string;
    '--md-sys-typescale-display-large-line-height': string;
    '--md-sys-typescale-display-large-tracking': string;
    '--md-sys-typescale-display-medium-font': string;
    '--md-sys-typescale-display-medium-weight': string;
    '--md-sys-typescale-display-medium-weight-prominent': string;
    '--md-sys-typescale-display-medium-size': string;
    '--md-sys-typescale-display-medium-line-height': string;
    '--md-sys-typescale-display-medium-tracking': string;
    '--md-sys-typescale-display-small-font': string;
    '--md-sys-typescale-display-small-weight': string;
    '--md-sys-typescale-display-small-weight-prominent': string;
    '--md-sys-typescale-display-small-size': string;
    '--md-sys-typescale-display-small-line-height': string;
    '--md-sys-typescale-display-small-tracking': string;
    '--md-sys-typescale-headline-large-font': string;
    '--md-sys-typescale-headline-large-weight': string;
    '--md-sys-typescale-headline-large-weight-prominent': string;
    '--md-sys-typescale-headline-large-size': string;
    '--md-sys-typescale-headline-large-line-height': string;
    '--md-sys-typescale-headline-large-tracking': string;
    '--md-sys-typescale-headline-medium-font': string;
    '--md-sys-typescale-headline-medium-weight': string;
    '--md-sys-typescale-headline-medium-weight-prominent': string;
    '--md-sys-typescale-headline-medium-size': string;
    '--md-sys-typescale-headline-medium-line-height': string;
    '--md-sys-typescale-headline-medium-tracking': string;
    '--md-sys-typescale-headline-small-font': string;
    '--md-sys-typescale-headline-small-weight': string;
    '--md-sys-typescale-headline-small-weight-prominent': string;
    '--md-sys-typescale-headline-small-size': string;
    '--md-sys-typescale-headline-small-line-height': string;
    '--md-sys-typescale-headline-small-tracking': string;
    '--md-sys-typescale-title-large-font': string;
    '--md-sys-typescale-title-large-weight': string;
    '--md-sys-typescale-title-large-weight-prominent': string;
    '--md-sys-typescale-title-large-size': string;
    '--md-sys-typescale-title-large-line-height': string;
    '--md-sys-typescale-title-large-tracking': string;
    '--md-sys-typescale-title-medium-font': string;
    '--md-sys-typescale-title-medium-weight': string;
    '--md-sys-typescale-title-medium-weight-prominent': string;
    '--md-sys-typescale-title-medium-size': string;
    '--md-sys-typescale-title-medium-line-height': string;
    '--md-sys-typescale-title-medium-tracking': string;
    '--md-sys-typescale-title-small-font': string;
    '--md-sys-typescale-title-small-weight': string;
    '--md-sys-typescale-title-small-weight-prominent': string;
    '--md-sys-typescale-title-small-size': string;
    '--md-sys-typescale-title-small-line-height': string;
    '--md-sys-typescale-title-small-tracking': string;
    '--md-sys-typescale-body-large-font': string;
    '--md-sys-typescale-body-large-weight': string;
    '--md-sys-typescale-body-large-weight-prominent': string;
    '--md-sys-typescale-body-large-size': string;
    '--md-sys-typescale-body-large-line-height': string;
    '--md-sys-typescale-body-large-tracking': string;
    '--md-sys-typescale-body-medium-font': string;
    '--md-sys-typescale-body-medium-weight': string;
    '--md-sys-typescale-body-medium-weight-prominent': string;
    '--md-sys-typescale-body-medium-size': string;
    '--md-sys-typescale-body-medium-line-height': string;
    '--md-sys-typescale-body-medium-tracking': string;
    '--md-sys-typescale-body-small-font': string;
    '--md-sys-typescale-body-small-weight': string;
    '--md-sys-typescale-body-small-weight-prominent': string;
    '--md-sys-typescale-body-small-size': string;
    '--md-sys-typescale-body-small-line-height': string;
    '--md-sys-typescale-body-small-tracking': string;
    '--md-sys-typescale-label-large-font': string;
    '--md-sys-typescale-label-large-weight': string;
    '--md-sys-typescale-label-large-weight-prominent': string;
    '--md-sys-typescale-label-large-size': string;
    '--md-sys-typescale-label-large-line-height': string;
    '--md-sys-typescale-label-large-tracking': string;
    '--md-sys-typescale-label-medium-font': string;
    '--md-sys-typescale-label-medium-weight': string;
    '--md-sys-typescale-label-medium-weight-prominent': string;
    '--md-sys-typescale-label-medium-size': string;
    '--md-sys-typescale-label-medium-line-height': string;
    '--md-sys-typescale-label-medium-tracking': string;
    '--md-sys-typescale-label-small-font': string;
    '--md-sys-typescale-label-small-weight': string;
    '--md-sys-typescale-label-small-weight-prominent': string;
    '--md-sys-typescale-label-small-size': string;
    '--md-sys-typescale-label-small-line-height': string;
    '--md-sys-typescale-label-small-tracking': string;
};
/**
 * Converts typescaleTokens object to raw CSS rules for custom properties.
 */
export declare const cssVariablesString: string;
/**
 * Raw vanilla CSS string for class rules.
 */
export declare const classesCssString = "\n@layer {\n  /* Display Styles */\n  .md-typescale-display-large {\n    font: var(--md-sys-typescale-display-large-weight, var(--md-ref-typeface-weight-regular, 400))\n      var(--md-sys-typescale-display-large-size, 3.5625rem) / var(--md-sys-typescale-display-large-line-height, 4rem)\n      var(--md-sys-typescale-display-large-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-display-large-tracking, -0.015625rem);\n  }\n  .md-typescale-display-large-prominent {\n    font: var(--md-sys-typescale-display-large-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-display-large-size, 3.5625rem) / var(--md-sys-typescale-display-large-line-height, 4rem)\n      var(--md-sys-typescale-display-large-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-display-large-tracking, -0.015625rem);\n  }\n\n  .md-typescale-display-medium {\n    font: var(--md-sys-typescale-display-medium-weight, var(--md-ref-typeface-weight-regular, 400))\n      var(--md-sys-typescale-display-medium-size, 2.8125rem) / var(--md-sys-typescale-display-medium-line-height, 3.25rem)\n      var(--md-sys-typescale-display-medium-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-display-medium-tracking, 0rem);\n  }\n  .md-typescale-display-medium-prominent {\n    font: var(--md-sys-typescale-display-medium-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-display-medium-size, 2.8125rem) / var(--md-sys-typescale-display-medium-line-height, 3.25rem)\n      var(--md-sys-typescale-display-medium-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-display-medium-tracking, 0rem);\n  }\n\n  .md-typescale-display-small {\n    font: var(--md-sys-typescale-display-small-weight, var(--md-ref-typeface-weight-regular, 400))\n      var(--md-sys-typescale-display-small-size, 2.25rem) / var(--md-sys-typescale-display-small-line-height, 2.75rem)\n      var(--md-sys-typescale-display-small-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-display-small-tracking, 0rem);\n  }\n  .md-typescale-display-small-prominent {\n    font: var(--md-sys-typescale-display-small-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-display-small-size, 2.25rem) / var(--md-sys-typescale-display-small-line-height, 2.75rem)\n      var(--md-sys-typescale-display-small-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-display-small-tracking, 0rem);\n  }\n\n  /* Headline Styles */\n  .md-typescale-headline-large {\n    font: var(--md-sys-typescale-headline-large-weight, var(--md-ref-typeface-weight-regular, 400))\n      var(--md-sys-typescale-headline-large-size, 2rem) / var(--md-sys-typescale-headline-large-line-height, 2.5rem)\n      var(--md-sys-typescale-headline-large-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-headline-large-tracking, 0rem);\n  }\n  .md-typescale-headline-large-prominent {\n    font: var(--md-sys-typescale-headline-large-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-headline-large-size, 2rem) / var(--md-sys-typescale-headline-large-line-height, 2.5rem)\n      var(--md-sys-typescale-headline-large-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-headline-large-tracking, 0rem);\n  }\n\n  .md-typescale-headline-medium {\n    font: var(--md-sys-typescale-headline-medium-weight, var(--md-ref-typeface-weight-regular, 400))\n      var(--md-sys-typescale-headline-medium-size, 1.75rem) / var(--md-sys-typescale-headline-medium-line-height, 2.25rem)\n      var(--md-sys-typescale-headline-medium-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-headline-medium-tracking, 0rem);\n  }\n  .md-typescale-headline-medium-prominent {\n    font: var(--md-sys-typescale-headline-medium-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-headline-medium-size, 1.75rem) / var(--md-sys-typescale-headline-medium-line-height, 2.25rem)\n      var(--md-sys-typescale-headline-medium-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-headline-medium-tracking, 0rem);\n  }\n\n  .md-typescale-headline-small {\n    font: var(--md-sys-typescale-headline-small-weight, var(--md-ref-typeface-weight-regular, 400))\n      var(--md-sys-typescale-headline-small-size, 1.5rem) / var(--md-sys-typescale-headline-small-line-height, 2rem)\n      var(--md-sys-typescale-headline-small-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-headline-small-tracking, 0rem);\n  }\n  .md-typescale-headline-small-prominent {\n    font: var(--md-sys-typescale-headline-small-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-headline-small-size, 1.5rem) / var(--md-sys-typescale-headline-small-line-height, 2rem)\n      var(--md-sys-typescale-headline-small-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-headline-small-tracking, 0rem);\n  }\n\n  /* Title Styles */\n  .md-typescale-title-large {\n    font: var(--md-sys-typescale-title-large-weight, var(--md-ref-typeface-weight-regular, 400))\n      var(--md-sys-typescale-title-large-size, 1.375rem) / var(--md-sys-typescale-title-large-line-height, 1.75rem)\n      var(--md-sys-typescale-title-large-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-title-large-tracking, 0rem);\n  }\n  .md-typescale-title-large-prominent {\n    font: var(--md-sys-typescale-title-large-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-title-large-size, 1.375rem) / var(--md-sys-typescale-title-large-line-height, 1.75rem)\n      var(--md-sys-typescale-title-large-font, var(--md-ref-typeface-brand, Roboto));\n    letter-spacing: var(--md-sys-typescale-title-large-tracking, 0rem);\n  }\n\n  .md-typescale-title-medium {\n    font: var(--md-sys-typescale-title-medium-weight, var(--md-ref-typeface-weight-medium, 500))\n      var(--md-sys-typescale-title-medium-size, 1rem) / var(--md-sys-typescale-title-medium-line-height, 1.5rem)\n      var(--md-sys-typescale-title-medium-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-title-medium-tracking, 0.009375rem);\n  }\n  .md-typescale-title-medium-prominent {\n    font: var(--md-sys-typescale-title-medium-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-title-medium-size, 1rem) / var(--md-sys-typescale-title-medium-line-height, 1.5rem)\n      var(--md-sys-typescale-title-medium-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-title-medium-tracking, 0.009375rem);\n  }\n\n  .md-typescale-title-small {\n    font: var(--md-sys-typescale-title-small-weight, var(--md-ref-typeface-weight-medium, 500))\n      var(--md-sys-typescale-title-small-size, 0.875rem) / var(--md-sys-typescale-title-small-line-height, 1.25rem)\n      var(--md-sys-typescale-title-small-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-title-small-tracking, 0.00625rem);\n  }\n  .md-typescale-title-small-prominent {\n    font: var(--md-sys-typescale-title-small-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-title-small-size, 0.875rem) / var(--md-sys-typescale-title-small-line-height, 1.25rem)\n      var(--md-sys-typescale-title-small-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-title-small-tracking, 0.00625rem);\n  }\n\n  /* Body Styles */\n  .md-typescale-body-large {\n    font: var(--md-sys-typescale-body-large-weight, var(--md-ref-typeface-weight-regular, 400))\n      var(--md-sys-typescale-body-large-size, 1rem) / var(--md-sys-typescale-body-large-line-height, 1.5rem)\n      var(--md-sys-typescale-body-large-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-body-large-tracking, 0.03125rem);\n  }\n  .md-typescale-body-large-prominent {\n    font: var(--md-sys-typescale-body-large-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-body-large-size, 1rem) / var(--md-sys-typescale-body-large-line-height, 1.5rem)\n      var(--md-sys-typescale-body-large-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-body-large-tracking, 0.03125rem);\n  }\n\n  .md-typescale-body-medium {\n    font: var(--md-sys-typescale-body-medium-weight, var(--md-ref-typeface-weight-regular, 400))\n      var(--md-sys-typescale-body-medium-size, 0.875rem) / var(--md-sys-typescale-body-medium-line-height, 1.25rem)\n      var(--md-sys-typescale-body-medium-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-body-medium-tracking, 0.015625rem);\n  }\n  .md-typescale-body-medium-prominent {\n    font: var(--md-sys-typescale-body-medium-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-body-medium-size, 0.875rem) / var(--md-sys-typescale-body-medium-line-height, 1.25rem)\n      var(--md-sys-typescale-body-medium-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-body-medium-tracking, 0.015625rem);\n  }\n\n  .md-typescale-body-small {\n    font: var(--md-sys-typescale-body-small-weight, var(--md-ref-typeface-weight-regular, 400))\n      var(--md-sys-typescale-body-small-size, 0.75rem) / var(--md-sys-typescale-body-small-line-height, 1rem)\n      var(--md-sys-typescale-body-small-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-body-small-tracking, 0.025rem);\n  }\n  .md-typescale-body-small-prominent {\n    font: var(--md-sys-typescale-body-small-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-body-small-size, 0.75rem) / var(--md-sys-typescale-body-small-line-height, 1rem)\n      var(--md-sys-typescale-body-small-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-body-small-tracking, 0.025rem);\n  }\n\n  /* Label Styles */\n  .md-typescale-label-large {\n    font: var(--md-sys-typescale-label-large-weight, var(--md-ref-typeface-weight-medium, 500))\n      var(--md-sys-typescale-label-large-size, 0.875rem) / var(--md-sys-typescale-label-large-line-height, 1.25rem)\n      var(--md-sys-typescale-label-large-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-label-large-tracking, 0.00625rem);\n  }\n  .md-typescale-label-large-prominent {\n    font: var(--md-sys-typescale-label-large-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-label-large-size, 0.875rem) / var(--md-sys-typescale-label-large-line-height, 1.25rem)\n      var(--md-sys-typescale-label-large-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-label-large-tracking, 0.00625rem);\n  }\n\n  .md-typescale-label-medium {\n    font: var(--md-sys-typescale-label-medium-weight, var(--md-ref-typeface-weight-medium, 500))\n      var(--md-sys-typescale-label-medium-size, 0.75rem) / var(--md-sys-typescale-label-medium-line-height, 1rem)\n      var(--md-sys-typescale-label-medium-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-label-medium-tracking, 0.03125rem);\n  }\n  .md-typescale-label-medium-prominent {\n    font: var(--md-sys-typescale-label-medium-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-label-medium-size, 0.75rem) / var(--md-sys-typescale-label-medium-line-height, 1rem)\n      var(--md-sys-typescale-label-medium-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-label-medium-tracking, 0.03125rem);\n  }\n\n  .md-typescale-label-small {\n    font: var(--md-sys-typescale-label-small-weight, var(--md-ref-typeface-weight-medium, 500))\n      var(--md-sys-typescale-label-small-size, 0.6875rem) / var(--md-sys-typescale-label-small-line-height, 1rem)\n      var(--md-sys-typescale-label-small-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-label-small-tracking, 0.03125rem);\n  }\n  .md-typescale-label-small-prominent {\n    font: var(--md-sys-typescale-label-small-weight-prominent, var(--md-ref-typeface-weight-bold, 700))\n      var(--md-sys-typescale-label-small-size, 0.6875rem) / var(--md-sys-typescale-label-small-line-height, 1rem)\n      var(--md-sys-typescale-label-small-font, var(--md-ref-typeface-plain, Roboto));\n    letter-spacing: var(--md-sys-typescale-label-small-tracking, 0.03125rem);\n  }\n}\n";
/**
 * Complete raw CSS stylesheet as a string, with variables defined on :root.
 */
export declare const typescaleCss: string;
export declare const typescaleStyles: import("lit").CSSResult;
export declare const styles: import("lit").CSSResult;
/**
 * Helper to dynamically inject CSS styles into the document.
 * Useful for projects not using Lit.
 * @param {HTMLElement | null} [target] - Destination head or body element (defaults to document.head).
 */
export declare function injectTypescaleStyles(target?: HTMLElement | null): void;
