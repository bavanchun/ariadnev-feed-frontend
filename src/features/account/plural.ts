import { number } from "#/lib/format";
import { intlLocale } from "#/lib/format/locale";

type Counted = (params: { count: string }) => string;

/**
 * Chooses between a message's singular and plural wording for the current language, and fills
 * in the count formatted for it. Vietnamese has one form, so both messages say the same.
 */
export function plural(count: number, one: Counted, other: Counted): string {
	const form = new Intl.PluralRules(intlLocale()).select(count);
	return (form === "one" ? one : other)({ count: number(count) });
}
