import { Sparkline } from "#/components/charts/sparkline";
import { Icon } from "#/components/icon/icon";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import { Chip } from "#/components/ui/actions/chip";
import { Badge } from "#/components/ui/display/badge";
import { Stat } from "#/components/ui/display/stat";
import { Field, SearchInput } from "#/components/ui/inputs";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { percent } from "#/lib/format";
import { sampleRepo } from "../fixtures/sample-data";
import type { KitSection } from "../registry";

const topics = [
	{ id: "ai", label: m.kit_sample_topic_ai },
	{ id: "dotnet", label: m.kit_sample_topic_dotnet },
	{ id: "frontend", label: m.kit_sample_topic_frontend },
];

function ThemePanel({ theme }: { theme: "dark" | "light" }) {
	return (
		<div className="kit-theme ks-theme-scope" data-theme={theme}>
			<div className="ks-spread">
				<span className="t-label">
					{theme === "dark" ? m.kit_theme_dark() : m.kit_theme_light()}
				</span>
				<Badge>{`data-theme=“${theme}”`}</Badge>
			</div>
			<div className="kit-theme__summary">
				<div className="ks-spread">
					<span className="t-repo truncate min-w-0">{sampleRepo.id}</span>
					<Badge tone={0} dot>
						{sampleRepo.language}
					</Badge>
				</div>
				<div className="ks-spread" style={{ alignItems: "flex-end" }}>
					<Stat
						label={m.kit_sample_stars_today()}
						value={sampleRepo.starsToday}
						delta={sampleRepo.growthToday}
						deltaAsPercent
					/>
					<Sparkline
						values={sampleRepo.history}
						width={120}
						height={36}
						label={m.kit_sample_trend30()}
					/>
				</div>
			</div>
			<div className="ks-cluster">
				<button
					type="button"
					className={buttonVariants({ variant: "primary" })}
				>
					<Icon name="bookmark" size={16} />
					<span>{m.kit_btn_primary()}</span>
				</button>
				<button
					type="button"
					className={buttonVariants({ variant: "secondary" })}
				>
					<span>{m.kit_btn_secondary()}</span>
				</button>
				<button
					type="button"
					className={cn(
						buttonVariants({ variant: "ghost" }),
						"w-(--control-h) px-0",
					)}
					aria-label={m.kit_btn_more()}
				>
					<Icon name="more" size={16} />
				</button>
			</div>
			<Field label={m.kit_form_search()}>
				<SearchInput placeholder={m.kit_form_search_placeholder()} />
			</Field>
			<div className="ks-cluster">
				{topics.map((topic, index) => (
					<Chip
						key={topic.id}
						label={topic.label()}
						color={0}
						defaultPressed={index === 0}
					/>
				))}
			</div>
			<div className="ks-cluster">
				<Badge tone="brand">{m.kit_badge_new()}</Badge>
				<Badge tone="pos">{percent(12.4, { signed: true })}</Badge>
				<Badge tone="neg">{percent(-2.1, { signed: true })}</Badge>
				<Badge dot>{m.kit_badge_pending()}</Badge>
			</div>
		</div>
	);
}

function Themes() {
	return (
		<div className="kit-themes">
			<ThemePanel theme="dark" />
			<ThemePanel theme="light" />
		</div>
	);
}

export const kitSection: KitSection = {
	id: "themes",
	order: 10,
	titleKey: m.kit_themes_title,
	descKey: m.kit_themes_desc,
	Section: Themes,
};
