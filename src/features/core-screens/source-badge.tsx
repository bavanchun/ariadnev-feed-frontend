import { Badge } from "#/components/ui/display/badge";
import {
	colourClass,
	type SourceKind,
	sourceColour,
} from "#/components/ui/display/colour-policy";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import "./core.css";

/**
 * Where a story comes from: a neutral outline badge with a small dot. The dot takes the colour
 * of the source's kind; a source without a kind is neutral.
 */
export function SourceBadge({
	name,
	kind,
	plain,
}: {
	name: string;
	kind?: SourceKind;
	/** No dot: the colour is kept for views whose dimension is the source. */
	plain?: boolean;
}) {
	if (plain) {
		return <Badge className="badge--outline core-src">{name}</Badge>;
	}
	return (
		<Badge
			className={cn(
				"badge--outline core-src core-src--hued",
				colourClass(sourceColour(kind ?? "")),
			)}
		>
			<span className="core-src__dot" aria-hidden="true" />
			{name}
		</Badge>
	);
}

const languageNames: Record<string, () => string> = {
	vi: m.core_lang_vi,
	en: m.core_lang_en,
};

/** The name of a story's language in the visitor's language. */
export const languageName = (language: string): string =>
	languageNames[language]?.() ?? language.toUpperCase();

/** The language a story is written in: two letters on screen, the whole name for a screen reader. */
export function LanguageBadge({ language }: { language: string }) {
	const name = languageName(language);
	return (
		<Badge className="badge--outline core-lang">
			<span aria-hidden="true">{language.slice(0, 2).toUpperCase()}</span>
			<span className="sr-only">{m.core_lang_original({ lang: name })}</span>
		</Badge>
	);
}
