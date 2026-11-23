import { createFileRoute } from "@tanstack/react-router";
import { AppLink } from "#/app/app-link";
import { kitScreens } from "#/app/kit-screens/registry";
import { ShellFrame } from "#/app/layouts/shell-frame";
import { titled } from "#/app/page-title";
import { Page, PageHeader } from "#/app/shell/page-header";
import { Button } from "#/components/ui/actions";
import { Banner } from "#/components/ui/feedback/banner";
import { m } from "#/i18n/paraglide/messages.js";

export const Route = createFileRoute("/kit_/screens/")({
	head: () => ({
		meta: [
			{ title: titled(m.common_kit_screens_title()) },
			{ name: "robots", content: "noindex" },
		],
	}),
	// Titles are read here, in the visitor's language, because loader data is sent to the browser
	// as plain data and a title function cannot be.
	loader: async () =>
		(await kitScreens.list()).map((entry) => ({
			id: entry.id,
			area: entry.area,
			title: entry.titleKey(),
			prototypeHash: entry.prototypeHash,
			dataStage: entry.dataStage?.() ?? null,
		})),
	component: KitScreensIndex,
});

function KitScreensIndex() {
	const entries = Route.useLoaderData();
	const areas = [...new Set(entries.map((entry) => entry.area))];
	return (
		<ShellFrame layout="app">
			<Page width="wide">
				<PageHeader
					title={m.common_kit_screens_title()}
					description={m.common_kit_screens_lead()}
					actions={
						<Button
							variant="secondary"
							iconStart="arrow-left"
							render={<AppLink href="/kit" />}
						>
							{m.common_kit_screens_back()}
						</Button>
					}
					breadcrumbs={[
						{ label: m.common_route_kit(), href: "/kit" },
						{ label: m.common_kit_screens_title() },
					]}
				/>
				<div className="kit-screen-banner">
					<Banner
						tone="info"
						title={m.common_kit_screens_banner_title()}
						text={m.common_kit_screens_banner_text()}
					/>
				</div>
				{entries.length === 0 ? (
					<p className="t-secondary">{m.common_kit_screens_empty()}</p>
				) : (
					areas.map((area) => (
						<section
							key={area}
							className="kit-screens-area"
							aria-labelledby={`area-${area}`}
						>
							<h2 className="t-h3" id={`area-${area}`}>
								{area}
							</h2>
							<ul className="list">
								{entries
									.filter((entry) => entry.area === area)
									.map((entry) => (
										<li key={entry.id}>
											<AppLink
												href={`/kit/screens/${entry.id}`}
												className="list-row"
											>
												<span className="list-row__main">
													<span className="list-row__title">{entry.title}</span>
													<span className="list-row__meta">
														{m.common_kit_screens_prototype({
															route: `#${entry.prototypeHash}`,
														})}
														{entry.dataStage
															? ` · ${m.common_kit_screens_stage({ stage: entry.dataStage })}`
															: ""}
													</span>
												</span>
											</AppLink>
										</li>
									))}
							</ul>
						</section>
					))
				)}
			</Page>
		</ShellFrame>
	);
}
