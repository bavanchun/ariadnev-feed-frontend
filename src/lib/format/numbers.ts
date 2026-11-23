import { type FormatOptions, intlLocale, withTrueMinus } from "./locale";

/** A plain figure with the locale's grouping and decimal marks. */
export function number(
	value: number,
	options?: Intl.NumberFormatOptions & FormatOptions,
): string {
	const { locale, ...intl } = options ?? {};
	return withTrueMinus(
		new Intl.NumberFormat(intlLocale({ locale }), intl).format(value),
	);
}

/**
 * A large figure with its scale written out: "38,4 nghìn" in Vietnamese and "38.4 thousand"
 * in English, never an abbreviation. Figures under 1000 keep no decimals. Add the unit
 * yourself.
 */
export function compact(value: number, options?: FormatOptions): string {
	return withTrueMinus(
		new Intl.NumberFormat(intlLocale(options), {
			notation: "compact",
			compactDisplay: "long",
			maximumFractionDigits: Math.abs(value) < 1000 ? 0 : 1,
		}).format(value),
	);
}

/**
 * A percentage from a value already in percent (12.5 is "12,5%"). `digits` caps the decimals
 * (default 1); `fixed` always shows that many; `signed` adds a plus sign to positive values.
 */
export function percent(
	value: number,
	options?: FormatOptions & {
		digits?: number;
		fixed?: boolean;
		signed?: boolean;
	},
): string {
	const digits = options?.digits ?? 1;
	return withTrueMinus(
		new Intl.NumberFormat(intlLocale(options), {
			style: "percent",
			minimumFractionDigits: options?.fixed ? digits : 0,
			maximumFractionDigits: digits,
			signDisplay: options?.signed ? "exceptZero" : "auto",
		}).format(value / 100),
	);
}

/** A figure that always shows its sign: "+5" and "−5", while zero stays "0". */
export function signed(
	value: number,
	options?: Intl.NumberFormatOptions & FormatOptions,
): string {
	const { locale, ...intl } = options ?? {};
	return withTrueMinus(
		new Intl.NumberFormat(intlLocale({ locale }), {
			signDisplay: "exceptZero",
			...intl,
		}).format(value),
	);
}
