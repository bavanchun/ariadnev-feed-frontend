import { createFileRoute } from "@tanstack/react-router";
import { Icon } from "#/components/icon/icon";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import "#/features/kit/kit.css";
import { getKitTokens } from "#/features/kit/colour-tokens";
import { KitSectionFrame } from "#/features/kit/kit-layout";
import { kitSections } from "#/features/kit/registry";
import { Banner } from "#/features/kit/specimens/specimens";
import { m } from "#/i18n/paraglide/messages.js";
import { setTheme, type Theme } from "#/lib/theme";

export const Route = createFileRoute("/kit")({
	head: () => ({
		meta: [
			{ title: m.kit_title_kit() },
			// A documentation page: it holds sample content and is not for search results.
			{ name: "robots", content: "noindex" },
		],
	}),
	// The token values the colour and space sections show; read on the server so the first paint is the final page.
	loader: () => getKitTokens(),
	component: KitPage,
});

function jumpTo(id: string) {
	const reduced =
		document.documentElement.dataset.motion === "reduce" ||
		window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	document
		.getElementById(`kit-${id}`)
		?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
}

function KitPage() {
	const toggleTheme = (button: Element) => {
		const next: Theme =
			document.documentElement.dataset.theme === "light" ? "dark" : "light";
		setTheme(next, button);
	};

	return (
		<div className="kit-frame">
			<main className="ks-page ks-page--wide kit">
				<header className="ks-page-header">
					<div className="ks-page-header__text">
						<h1 className="t-h1">{m.kit_title_kit()}</h1>
						<p className="t-lead">{m.kit_lead()}</p>
					</div>
					<div className="ks-page-header__actions">
						<button
							type="button"
							className={buttonVariants({ variant: "secondary" })}
							onClick={(event) => toggleTheme(event.currentTarget)}
						>
							<Icon name="sun" size={16} />
							<span>{m.kit_toggle_theme()}</span>
						</button>
					</div>
				</header>
				<div className="kit-banner">
					<Banner
						tone="info"
						icon="info"
						title={m.kit_sample_banner_title()}
						text={m.kit_sample_banner_text()}
					/>
				</div>
				<nav className="kit-nav" aria-label={m.kit_nav_label()}>
					<div className="kit-nav__inner">
						{kitSections.map((section) => (
							<button
								key={section.id}
								type="button"
								className="ks-chip"
								onClick={() => jumpTo(section.id)}
							>
								{section.titleKey()}
							</button>
						))}
					</div>
				</nav>
				{kitSections.map((section) => (
					<KitSectionFrame key={section.id} section={section} />
				))}
			</main>
		</div>
	);
}
