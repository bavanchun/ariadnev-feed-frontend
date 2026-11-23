import { getLocale, type Locale } from "#/i18n/paraglide/runtime.js";

/** Every figure and date in the product is shown in Vietnam's time zone. */
export const timeZone = "Asia/Ho_Chi_Minh";

/** Options every helper accepts. The locale defaults to the current Paraglide locale. */
export type FormatOptions = { locale?: Locale };

export function intlLocale(options?: FormatOptions): string {
	return (options?.locale ?? getLocale()) === "vi" ? "vi-VN" : "en-US";
}

const hyphenMinus = /-/g;
const trueMinusSign = "−";

// Intl writes a negative figure with the hyphen-minus in both languages; the design uses the
// true minus sign (U+2212) so a figure never reads as a range or a dash.
export function withTrueMinus(text: string): string {
	return text.replace(hyphenMinus, trueMinusSign);
}
