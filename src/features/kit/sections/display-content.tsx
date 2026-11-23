import { type CSSProperties, useState } from "react";
import { Sparkline } from "#/components/charts/sparkline";
import { Icon } from "#/components/icon/icon";
import { AppearList } from "#/components/ui/display/appear-list";
import { Avatar, AvatarStack } from "#/components/ui/display/avatar";
import { Badge, Count } from "#/components/ui/display/badge";
import { Breadcrumbs } from "#/components/ui/display/breadcrumbs";
import { Tile } from "#/components/ui/display/card";
import { CodeBlock } from "#/components/ui/display/code-block";
import {
	type ColourIndex,
	changeColour,
	colourClass,
} from "#/components/ui/display/colour-policy";
import { CursorPager } from "#/components/ui/display/cursor-pager";
import { iconActionClass } from "#/components/ui/display/icon-action";
import { Kbd, KbdCombo } from "#/components/ui/display/kbd";
import { List, ListRow } from "#/components/ui/display/list";
import { LiveIndicator } from "#/components/ui/display/live-indicator";
import { Stat } from "#/components/ui/display/stat";
import {
	type SortDirection,
	Table,
	Td,
	Th,
} from "#/components/ui/display/table";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { compact, number, percent, signed } from "#/lib/format";
import {
	type SampleRepo,
	samplePeople,
	sampleRepos,
	sampleStats,
	sampleTileGain,
} from "../fixtures/display-content";
import { sampleStream } from "../fixtures/display-status";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";
import "./display-sections.css";

const stackGap = (gap: string) => ({ "--gap": gap }) as CSSProperties;

const Demo = ({ children }: { children: React.ReactNode }) => (
	<div className="kit-demo">{children}</div>
);
const Row = ({ children }: { children: React.ReactNode }) => (
	<div className="kit-row">{children}</div>
);

const hues: { index: ColourIndex; name: () => string }[] = [
	{ index: 1, name: m.ui_display_kit_cyan },
	{ index: 2, name: m.ui_display_kit_lime },
	{ index: 3, name: m.ui_display_kit_amber },
	{ index: 4, name: m.ui_display_kit_rose },
	{ index: 5, name: m.ui_display_kit_violet },
];

function Badges() {
	return (
		<Demo>
			<div className="ks-stack" style={stackGap("var(--sp-4)")}>
				<Row>
					<Badge>{m.ui_display_kit_badge_neutral()}</Badge>
					<Badge tone="brand">{m.ui_display_kit_badge_new()}</Badge>
					<Badge tone="pos" dot>
						{m.ui_display_kit_badge_approved()}
					</Badge>
					<Badge tone="neg" dot>
						{m.ui_display_kit_badge_failing()}
					</Badge>
					<Badge tone="warn" dot>
						{m.ui_display_kit_warning()}
					</Badge>
					<Badge dot>{m.ui_display_kit_badge_pending()}</Badge>
					<Badge tone="info">{m.ui_display_kit_badge_info()}</Badge>
					<Badge tone="outline">{m.ui_display_kit_badge_outline()}</Badge>
					<Count>8</Count>
				</Row>
				<Row>
					{hues.map((hue) => (
						<Badge key={hue.index} tone={hue.index}>
							{hue.name()}
						</Badge>
					))}
				</Row>
				<Row>
					<Avatar
						name={samplePeople[0].name}
						initials={samplePeople[0].initials}
						size="xs"
					/>
					<Avatar
						name={samplePeople[1].name}
						initials={samplePeople[1].initials}
						size="sm"
					/>
					<Avatar
						name={samplePeople[2].name}
						initials={samplePeople[2].initials}
					/>
					<Avatar
						name={samplePeople[3].name}
						initials={samplePeople[3].initials}
						size="lg"
					/>
					<Avatar
						name={samplePeople[4].name}
						initials={samplePeople[4].initials}
						size="xl"
					/>
					<AvatarStack more={signed(24)}>
						{samplePeople.slice(0, 6).map((person) => (
							<Avatar
								key={person.email}
								name={person.name}
								initials={person.initials}
								size="sm"
							/>
						))}
					</AvatarStack>
				</Row>
			</div>
		</Demo>
	);
}

function TileSample({
	label,
	tier,
	tone,
	interactive,
	selected,
	hover,
}: {
	label: string;
	tier?: 1 | 2 | 3;
	tone?: { kind: "tint" | "fill"; colour: ColourIndex };
	interactive?: boolean;
	selected?: boolean;
	hover?: boolean;
}) {
	return (
		<Tile
			tier={tier}
			tone={tone}
			interactive={interactive}
			selected={selected}
			className={cn("kit-display-tile", hover && "is-hover")}
		>
			<div className="ks-stack" style={stackGap("var(--sp-2)")}>
				<span className="card__title">{label}</span>
				<span
					className={cn(
						"stat__value kit-display-tile-figure",
						`is-${changeColour(sampleTileGain)}`,
					)}
				>
					{sampleTileGain > 0 ? "+" : ""}
					{compact(sampleTileGain)}
				</span>
				<span className="t-sm t-secondary">
					{m.ui_display_kit_card_caption()}
				</span>
			</div>
		</Tile>
	);
}

function Cards() {
	const tones = [1, 2, 3, 4, 5] as const;
	return (
		<div className="ks-stack">
			<Demo>
				<div className="kit-bento">
					<TileSample label={m.ui_display_kit_card_tier1()} />
					<TileSample label={m.ui_display_kit_card_tier2()} tier={2} />
					<TileSample label={m.ui_display_kit_card_tier3()} tier={3} />
					<TileSample label={m.ui_display_kit_card_interactive()} interactive />
					<TileSample label={m.ui_display_kit_card_selected()} selected />
					<TileSample label={m.ui_display_kit_card_hover()} interactive hover />
				</div>
			</Demo>
			<Demo>
				<div className="kit-bento">
					{tones.map((colour) => (
						<TileSample
							key={colour}
							label={m.ui_display_kit_card_tint()}
							tone={{ kind: "tint", colour }}
						/>
					))}
				</div>
			</Demo>
			<Demo>
				<div className="kit-bento">
					{tones.map((colour) => (
						<TileSample
							key={colour}
							label={m.ui_display_kit_card_fill()}
							tone={{ kind: "fill", colour }}
						/>
					))}
				</div>
			</Demo>
		</div>
	);
}

type SortKey = "name" | "day" | "week";

function SampleTable() {
	const [sort, setSort] = useState<{
		key: SortKey;
		direction: "ascending" | "descending";
	}>({
		key: "week",
		direction: "descending",
	});
	const sorted = [...sampleRepos].sort((a: SampleRepo, b: SampleRepo) => {
		const difference =
			sort.key === "name"
				? a.id.localeCompare(b.id)
				: a[sort.key] - b[sort.key];
		return sort.direction === "ascending" ? difference : -difference;
	});
	const direction = (key: SortKey): SortDirection =>
		sort.key === key ? sort.direction : "none";
	const toggle = (key: SortKey) =>
		setSort((current) =>
			current.key === key
				? {
						key,
						direction:
							current.direction === "ascending" ? "descending" : "ascending",
					}
				: { key, direction: key === "name" ? "ascending" : "descending" },
		);
	return (
		<Table
			caption={m.ui_display_kit_table_caption()}
			scroll
			className="kit-display-table"
		>
			<thead>
				<tr>
					<Th shrink>{m.ui_display_kit_col_rank()}</Th>
					<Th sort={direction("name")} onSort={() => toggle("name")}>
						{m.ui_display_kit_col_repo()}
					</Th>
					<Th>{m.ui_display_kit_col_lang()}</Th>
					<Th numeric sort={direction("day")} onSort={() => toggle("day")}>
						{m.ui_display_kit_period_day()}
					</Th>
					<Th numeric sort={direction("week")} onSort={() => toggle("week")}>
						{m.ui_display_kit_period_week()}
					</Th>
					<Th>{m.ui_display_kit_col_trend()}</Th>
				</tr>
			</thead>
			<tbody>
				{sorted.map((repo, index) => (
					<tr key={repo.id} aria-selected={index === 1 ? "true" : undefined}>
						<Td numeric shrink>
							{number(index + 1)}
						</Td>
						<Td>
							<span className="t-repo">{repo.id}</span>
						</Td>
						<Td>
							<span
								className="ks-cluster kit-display-lang"
								style={stackGap("6px")}
							>
								<span className={cn("swatch", colourClass(0))} />
								{repo.language}
							</span>
						</Td>
						<Td numeric>{signed(repo.day)}</Td>
						<Td numeric>{signed(repo.week)}</Td>
						<Td>
							<Sparkline
								values={repo.trend}
								width={96}
								height={24}
								label={m.ui_display_kit_sample_trend30()}
							/>
						</Td>
					</tr>
				))}
			</tbody>
		</Table>
	);
}

function People() {
	return (
		<Demo>
			<List divided className="kit-display-list">
				{samplePeople.slice(0, 4).map((person) => (
					<ListRow
						key={person.email}
						href="/kit"
						start={
							<Avatar name={person.name} initials={person.initials} size="sm" />
						}
						title={person.name}
						meta={person.email}
						end={
							<>
								<Badge tone={person.role === "admin" ? "brand" : undefined}>
									{person.role === "admin"
										? m.ui_display_kit_role_admin()
										: m.ui_display_kit_role_member()}
								</Badge>
								<Icon name="chevron-right" size={16} />
							</>
						}
					/>
				))}
			</List>
		</Demo>
	);
}

const sampleCode = `curl -H "Authorization: Bearer avf_3kQ9…" \\
  "https://feed.ariadnev.com/v1/rankings?period=week&limit=5"

{
  "period": "week",
  "items": [
    { "repo": "browser-use/browser-use", "gained": 7480 },
    { "repo": "ollama/ollama", "gained": 6120 }
  ]
}`;

/** The copy action a screen puts in a code block's actions slot. */
function CopyButton({ text }: { text: string }) {
	const [done, setDone] = useState(false);
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(text);
			setDone(true);
			setTimeout(() => setDone(false), 1600);
		} catch {
			// The browser refused; the text stays selectable in the block.
		}
	};
	return (
		<button
			type="button"
			className={iconActionClass}
			aria-label={m.ui_display_kit_copy()}
			onClick={copy}
		>
			<Icon name={done ? "check" : "copy"} size={16} />
		</button>
	);
}

function DataDisplay() {
	return (
		<Demo>
			<div className="ks-stack" style={stackGap("var(--sp-5)")}>
				<div className="kit-stats">
					<Stat
						label={m.ui_display_kit_stat_tracked()}
						value={sampleStats.repositoriesTracked}
						live
						meta={m.ui_display_kit_stat_tracked_meta()}
					/>
					<Stat
						label={m.ui_display_kit_stat_stars()}
						value={sampleStats.starsGainedToday}
						delta={12.4}
						deltaAsPercent
						meta={m.ui_display_kit_stat_vs_yesterday()}
					/>
					<Stat
						label={m.ui_display_kit_stat_errors()}
						value={sampleStats.errorRatePercent}
						format={(value) => percent(value, { digits: 2 })}
						delta={-0.6}
						deltaFormat={(value) => percent(value, { digits: 1, signed: true })}
						meta={m.ui_display_kit_stat_last24h()}
					/>
					<Stat
						label={m.ui_display_kit_stat_lag()}
						value={sampleStats.outboxLagSeconds}
						format={(value) =>
							number(value, {
								style: "unit",
								unit: "second",
								unitDisplay: "short",
								maximumFractionDigits: 1,
							})
						}
						delta={0}
						meta={m.ui_display_kit_stat_now()}
					/>
				</div>
				<Row>
					<KbdCombo keys={["mod", "K"]} />
					<KbdCombo keys={["/"]} />
					<KbdCombo keys={["?"]} />
					<span className="kbd-combo">
						<Kbd>G</Kbd>
						{m.ui_display_kit_shortcuts_then()}
						<Kbd>R</Kbd>
					</span>
					<LiveIndicator stream={sampleStream} />
					<span className="t-sm">
						{m.ui_display_kit_code_inline()}{" "}
						<code className="code">GET /v1/rankings?period=week</code>
					</span>
				</Row>
				<CodeBlock
					code={sampleCode}
					label={m.ui_display_kit_code_label()}
					actions={<CopyButton text={sampleCode} />}
				/>
			</div>
		</Demo>
	);
}

function Navigation() {
	return (
		<Demo>
			<div className="ks-stack" style={stackGap("var(--sp-4)")}>
				<Breadcrumbs
					items={[
						{ label: m.ui_display_kit_nav_rankings(), href: "/kit" },
						{ label: "Rust", href: "/kit" },
						{ label: "astral-sh/uv" },
					]}
				/>
			</div>
		</Demo>
	);
}

function LoadMoreDemo() {
	const [shown, setShown] = useState(3);
	const [justLoaded, setJustLoaded] = useState<number | undefined>();
	const people = samplePeople.slice(0, shown);
	return (
		<div className="ks-stack kit-display-measure">
			<AppearList divided>
				{people.map((person) => (
					<ListRow
						key={person.email}
						start={
							<Avatar name={person.name} initials={person.initials} size="sm" />
						}
						title={person.name}
						meta={person.email}
					/>
				))}
			</AppearList>
			<CursorPager
				variant="more"
				hasMore={shown < samplePeople.length}
				onLoadMore={() => {
					const next = Math.min(shown + 2, samplePeople.length);
					setJustLoaded(next - shown);
					setShown(next);
				}}
				loaded={justLoaded}
			/>
		</div>
	);
}

function Pagination() {
	return (
		<div className="ks-stack" style={stackGap("var(--sp-5)")}>
			<Demo>
				<div className="kit-display-measure">
					<CursorPager
						prev="#kit-display-content"
						next="#kit-display-content"
					/>
				</div>
			</Demo>
			<Demo>
				<LoadMoreDemo />
			</Demo>
		</div>
	);
}

function DisplayContent() {
	return (
		<div className="ks-stack" style={stackGap("var(--sp-9)")}>
			<KitSub
				title={m.ui_display_kit_badges()}
				note={m.ui_display_kit_badges_note()}
			>
				<Badges />
			</KitSub>
			<KitSub
				title={m.ui_display_kit_cards()}
				note={m.ui_display_kit_cards_note()}
			>
				<Cards />
			</KitSub>
			<KitSub
				title={m.ui_display_kit_table()}
				note={m.ui_display_kit_table_note()}
			>
				<SampleTable />
			</KitSub>
			<KitSub title={m.ui_display_kit_list()}>
				<People />
			</KitSub>
			<KitSub
				title={m.ui_display_kit_data()}
				note={m.ui_display_kit_data_note()}
			>
				<DataDisplay />
			</KitSub>
			<KitSub title={m.ui_display_kit_nav()}>
				<Navigation />
			</KitSub>
			<KitSub
				title={m.ui_display_kit_pager_title()}
				note={m.ui_display_kit_pager_note()}
			>
				<Pagination />
			</KitSub>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "display-content",
	order: 80,
	titleKey: m.ui_display_kit_content_title,
	descKey: m.ui_display_kit_content_desc,
	Section: DisplayContent,
};
