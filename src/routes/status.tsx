import { createFileRoute } from "@tanstack/react-router";
import { BareFrame } from "#/app/layouts/bare-frame";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale, type Locale } from "#/i18n/paraglide/runtime.js";
import { switchLocale } from "#/lib/locale/switch-locale";

export const Route = createFileRoute("/status")({ component: StatusRoute });

function localeName(locale: Locale): string {
	return locale === "vi"
		? m.common_locale_name_vi()
		: m.common_locale_name_en();
}

function StatusRoute() {
	return (
		<BareFrame>
			<StatusPage />
		</BareFrame>
	);
}

function StatusPage() {
	const current = getLocale();
	const other: Locale = current === "vi" ? "en" : "vi";

	return (
		<div className="mx-auto max-w-xl p-6">
			<h1 className="text-2xl font-bold">{m.common_app_name()}</h1>
			<h2 className="mt-4 text-lg font-semibold">
				{m.common_status_heading()}
			</h2>
			<p data-testid="status-message">{m.common_status_running()}</p>
			<dl className="mt-4">
				<dt>{m.common_build_version_label()}</dt>
				<dd data-testid="build-version">{__BUILD_VERSION__}</dd>
				<dt>{m.common_current_locale_label()}</dt>
				<dd data-testid="current-locale">{localeName(current)}</dd>
			</dl>
			<button
				type="button"
				className="mt-4 rounded border px-3 py-1"
				aria-label={m.common_switch_locale_prompt()}
				data-testid="locale-switch"
				onClick={() => switchLocale(other)}
			>
				{localeName(other)}
			</button>
		</div>
	);
}
