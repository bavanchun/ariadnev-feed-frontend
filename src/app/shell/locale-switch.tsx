import { Segmented } from "#/components/ui/inputs/segmented";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale, type Locale } from "#/i18n/paraglide/runtime.js";
import { switchLocale } from "#/lib/locale/switch-locale";

/**
 * VI and EN. A button's accessible name has to contain its visible text, so each name starts
 * with the two letters shown. Paraglide stores the choice in its cookie and reloads, so the
 * server renders it.
 */
export function LocaleSwitch() {
	return (
		<Segmented
			aria-label={m.common_locale_label()}
			size="sm"
			className="locale-switch"
			value={getLocale()}
			options={[
				{ value: "vi", label: "VI", ariaLabel: `VI, ${m.common_locale_vi()}` },
				{ value: "en", label: "EN", ariaLabel: `EN, ${m.common_locale_en()}` },
			]}
			onValueChange={(next) => switchLocale(next as Locale)}
		/>
	);
}
