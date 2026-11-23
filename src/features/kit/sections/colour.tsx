import {
	type CSSProperties,
	Fragment,
	useEffect,
	useRef,
	useState,
} from "react";
import { Icon } from "#/components/icon/icon";
import { Avatar } from "#/components/ui/display/avatar";
import { Badge } from "#/components/ui/display/badge";
import { Delta } from "#/components/ui/display/delta";
import { m } from "#/i18n/paraglide/messages.js";
import { number, signed } from "#/lib/format";
import { contrastRatio, parseColour, type Rgba, toHex } from "../colour-maths";
import { sampleUsers } from "../fixtures/sample-data";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";
import { Chip } from "../specimens/specimens";

type Kind = "text" | "graphic" | "exempt";
type TokenRow = [token: string, role: () => string, kind?: Kind];

const stackGap = (gap: string) => ({ "--gap": gap }) as CSSProperties;

const tokenGroups: { title: () => string; rows: TokenRow[] }[] = [
	{
		title: m.kit_color_group_neutrals,
		rows: [
			["--bg", m.kit_color_r_page],
			["--surface-1", m.kit_color_r_surface1],
			["--surface-2", m.kit_color_r_surface2],
			["--surface-3", m.kit_color_r_surface3],
			["--surface-4", m.kit_color_r_surface4],
			["--line-1", m.kit_color_r_line1],
			["--line-2", m.kit_color_r_line2],
			["--line-3", m.kit_color_r_line3],
		],
	},
	{
		title: m.kit_color_group_text,
		rows: [
			["--fg", m.kit_color_r_fg, "text"],
			["--fg-2", m.kit_color_r_fg2, "text"],
			["--fg-3", m.kit_color_r_fg3, "text"],
			["--fg-disabled", m.kit_color_r_fg_disabled, "exempt"],
		],
	},
	{
		title: m.kit_color_group_brand,
		rows: [
			["--brand", m.kit_color_r_brand, "graphic"],
			["--brand-text", m.kit_color_r_brand_text, "text"],
			["--focus", m.kit_color_r_focus, "graphic"],
		],
	},
	{
		title: m.kit_color_group_data,
		rows: [
			["--data-1", m.kit_color_r_data1, "graphic"],
			["--data-2", m.kit_color_r_data2, "graphic"],
			["--data-3", m.kit_color_r_data3, "graphic"],
			["--data-4", m.kit_color_r_data4, "graphic"],
			["--data-5", m.kit_color_r_data5, "graphic"],
			["--data-1-text", m.kit_color_r_data1t, "text"],
			["--data-2-text", m.kit_color_r_data2t, "text"],
			["--data-3-text", m.kit_color_r_data3t, "text"],
			["--data-4-text", m.kit_color_r_data4t, "text"],
			["--data-5-text", m.kit_color_r_data5t, "text"],
		],
	},
	{
		title: m.kit_color_group_semantic,
		rows: [
			["--pos-text", m.kit_color_r_pos, "text"],
			["--neg-text", m.kit_color_r_neg, "text"],
			["--warn-text", m.kit_color_r_warn, "text"],
			["--info-text", m.kit_color_r_info, "text"],
		],
	},
];

const pairRows: [fg: string, bg: string, role: () => string][] = [
	["--on-brand", "--brand", m.kit_color_r_pair_brand],
	["--on-danger", "--danger", m.kit_color_r_pair_danger],
	["--inverse-fg", "--inverse-bg", m.kit_color_r_pair_inverse],
	["--on-fill", "--fill-1", m.kit_color_r_pair_fill1],
	["--on-fill", "--fill-2", m.kit_color_r_pair_fill2],
	["--on-fill", "--fill-3", m.kit_color_r_pair_fill3],
	["--on-fill", "--fill-4", m.kit_color_r_pair_fill4],
	["--on-fill", "--fill-5", m.kit_color_r_pair_fill5],
];

const surfaces = [
	"--bg",
	"--surface-1",
	"--surface-2",
	"--surface-3",
	"--surface-4",
];
const themes = ["dark", "light"] as const;
type ThemeName = (typeof themes)[number];

/** The token values of both themes, read from probes that carry each theme's scope. */
type Probe = (name: string) => Rgba | null;

function Verdict({ ratio, kind }: { ratio: number; kind: Kind }) {
	if (kind === "exempt") return <Badge>{m.kit_color_exempt()}</Badge>;
	const needed = kind === "text" ? 4.5 : 3;
	const passes = ratio >= needed;
	return (
		<Badge
			tone={passes ? "pos" : "neg"}
			icon={passes ? "check" : "alert-triangle"}
		>
			{`${number(ratio, { maximumFractionDigits: 1 })}:1`}
		</Badge>
	);
}

function TokenCell({
	probe,
	theme,
	name,
	kind,
}: {
	probe: Probe;
	theme: ThemeName;
	name: string;
	kind?: Kind;
}) {
	const colour = probe(name);
	let worst = Number.POSITIVE_INFINITY;
	if (kind && colour) {
		for (const surface of surfaces) {
			const background = probe(surface);
			if (background)
				worst = Math.min(worst, contrastRatio(colour, background));
		}
	}
	return (
		<td>
			<div className="kit-token-cell" data-theme={theme}>
				<span
					className="kit-chip-swatch"
					style={{ background: `var(${name})` }}
				/>
				<span className="t-num t-sm">{toHex(colour)}</span>
				{kind && colour ? <Verdict ratio={worst} kind={kind} /> : null}
			</div>
		</td>
	);
}

function PairCell({
	probe,
	theme,
	fg,
	bg,
}: {
	probe: Probe;
	theme: ThemeName;
	fg: string;
	bg: string;
}) {
	const foreground = probe(fg);
	const background = probe(bg);
	return (
		<td>
			<div className="kit-token-cell" data-theme={theme}>
				<span
					className="kit-pair"
					style={{ background: `var(${bg})`, color: `var(${fg})` }}
				>
					Aa
				</span>
				{foreground && background ? (
					<Verdict ratio={contrastRatio(foreground, background)} kind="text" />
				) : null}
			</div>
		</td>
	);
}

/** Both tables. They read live token values, so they render once the page is in the browser. */
function ContrastTables() {
	const probes = useRef<HTMLDivElement>(null);
	const [read, setRead] = useState<Record<ThemeName, Probe> | null>(null);

	useEffect(() => {
		const element = probes.current;
		if (!element) return;
		const reader = (index: number): Probe => {
			const target = element.children[index];
			return (name) =>
				target
					? parseColour(getComputedStyle(target).getPropertyValue(name))
					: null;
		};
		setRead({ dark: reader(0), light: reader(1) });
	}, []);

	return (
		<>
			<KitSub
				title={m.kit_color_tokens_title()}
				note={m.kit_color_tokens_note()}
			>
				<div className="ks-table-wrap">
					<table className="ks-table ks-table--compact kit-token-table">
						<thead>
							<tr>
								<th>{m.kit_color_token()}</th>
								<th>{m.kit_color_role()}</th>
								<th>{m.kit_theme_dark()}</th>
								<th>{m.kit_theme_light()}</th>
							</tr>
						</thead>
						<tbody>
							{read
								? tokenGroups.map((group) => (
										<Fragment key={group.rows[0]?.[0]}>
											<tr className="kit-group-row">
												<th colSpan={4} scope="colgroup">
													{group.title()}
												</th>
											</tr>
											{group.rows.map(([token, role, kind]) => (
												<tr key={token}>
													<td>
														<code>{token}</code>
													</td>
													<td className="t-secondary">{role()}</td>
													<TokenCell
														probe={read.dark}
														theme="dark"
														name={token}
														kind={kind}
													/>
													<TokenCell
														probe={read.light}
														theme="light"
														name={token}
														kind={kind}
													/>
												</tr>
											))}
										</Fragment>
									))
								: null}
						</tbody>
					</table>
				</div>
			</KitSub>
			<KitSub title={m.kit_color_pairs_title()}>
				<div className="ks-table-wrap">
					<table className="ks-table ks-table--compact kit-token-table">
						<thead>
							<tr>
								<th>{m.kit_color_pair()}</th>
								<th>{m.kit_color_role()}</th>
								<th>{m.kit_theme_dark()}</th>
								<th>{m.kit_theme_light()}</th>
							</tr>
						</thead>
						<tbody>
							{read
								? pairRows.map(([fg, bg, role]) => (
										<tr key={`${fg}${bg}`}>
											<td>
												<code>{`${fg} / ${bg}`}</code>
											</td>
											<td className="t-secondary">{role()}</td>
											<PairCell
												probe={read.dark}
												theme="dark"
												fg={fg}
												bg={bg}
											/>
											<PairCell
												probe={read.light}
												theme="light"
												fg={fg}
												bg={bg}
											/>
										</tr>
									))
								: null}
						</tbody>
					</table>
				</div>
			</KitSub>
			<div className="kit-probes" aria-hidden="true" ref={probes}>
				<div data-theme="dark" />
				<div data-theme="light" />
			</div>
		</>
	);
}

function PolicyRule({
	n,
	children,
	code,
}: {
	n: 1 | 2 | 3 | 4 | 5;
	children?: React.ReactNode;
	code?: string;
}) {
	const titles = {
		1: m.kit_policy_r1_title,
		2: m.kit_policy_r2_title,
		3: m.kit_policy_r3_title,
		4: m.kit_policy_r4_title,
		5: m.kit_policy_r5_title,
	};
	const texts = {
		1: m.kit_policy_r1_text,
		2: m.kit_policy_r2_text,
		3: m.kit_policy_r3_text,
		4: m.kit_policy_r4_text,
		5: m.kit_policy_r5_text,
	};
	return (
		<li className="kit-rule">
			<span className="kit-rule__n t-num" aria-hidden="true">
				{number(n)}
			</span>
			<div className="kit-rule__body">
				<p className="font-semibold">{titles[n]()}</p>
				<p className="t-sm t-secondary kit-measure">{texts[n]()}</p>
				{children ? <div className="kit-row">{children}</div> : null}
				{code ? <code>{code}</code> : null}
			</div>
		</li>
	);
}

const changeLabels = {
	up: m.kit_policy_dir_up,
	down: m.kit_policy_dir_down,
	flat: m.kit_policy_dir_flat,
};

function PolicySpecimen() {
	return (
		<ol className="kit-rules">
			<PolicyRule n={1} />
			<PolicyRule n={2} code="--pos-text · --neg-text · --fg-3">
				{[903, -41, 0].map((delta) => {
					const direction = delta > 0 ? "up" : delta < 0 ? "down" : "flat";
					return (
						<span
							key={delta}
							className={`kit-change t-num font-semibold is-${direction}`}
						>
							<Icon
								name={
									direction === "up"
										? "arrow-up"
										: direction === "down"
											? "arrow-down"
											: "minus"
								}
								size={14}
							/>
							<span>{delta === 0 ? number(0) : signed(delta)}</span>
							<span className="sr-only"> {changeLabels[direction]()}</span>
						</span>
					);
				})}
			</PolicyRule>
			<PolicyRule n={3} code="--data-0 · --data-0-soft">
				{["Rust", "Go", "TypeScript"].map((language) => (
					<Chip key={language} label={language} hue={0} />
				))}
				<Chip label={m.kit_sample_topic_ai()} hue={0} />
				<Chip label={m.kit_sample_topic_dotnet()} hue={0} />
				{sampleUsers.map((user) => (
					<Avatar
						key={user.initials}
						name={user.name}
						initials={user.initials}
						size="sm"
					/>
				))}
			</PolicyRule>
			<PolicyRule n={4} code="--data-1 · --data-5 · --data-0">
				<Badge tone={1} dot>
					{m.kit_sample_source_hn()}
				</Badge>
				<Badge tone={0} dot>
					{m.kit_sample_source_devto()}
				</Badge>
				<Badge tone={5} dot>
					{m.kit_sample_source_release()}
				</Badge>
				<Badge tone={0} dot>
					{m.kit_sample_source_rss()}
				</Badge>
			</PolicyRule>
			<PolicyRule n={5} />
		</ol>
	);
}

const palette = [
	{ hue: 1, name: m.kit_color_name_cyan, use: m.kit_color_use_cyan },
	{ hue: 2, name: m.kit_color_name_lime, use: m.kit_color_use_lime },
	{ hue: 3, name: m.kit_color_name_amber, use: m.kit_color_use_amber },
	{ hue: 4, name: m.kit_color_name_rose, use: m.kit_color_use_rose },
	{ hue: 5, name: m.kit_color_name_violet, use: m.kit_color_use_violet },
] as const;

/** Chart series take hues in this order; the fourth is the neutral one, drawn dashed. */
const seriesOrder = [1, 3, 5, 0] as const;

function Colour() {
	return (
		<div className="ks-stack" style={stackGap("var(--sp-7)")}>
			<KitSub title={m.kit_policy_title()} note={m.kit_policy_note()}>
				<PolicySpecimen />
			</KitSub>
			<KitSub
				title={m.kit_color_palette_title()}
				note={m.kit_color_palette_note()}
			>
				<div className="ks-stack">
					<div className="kit-palette">
						{palette.map(({ hue, name, use }) => (
							<div key={hue} className={`kit-palette__item ks-c-${hue}`}>
								<div className="kit-palette__fill" />
								<div className="kit-palette__meta">
									<span className="font-semibold">{name()}</span>
									<code>{`--data-${hue}`}</code>
									<span className="t-caption">{use()}</span>
								</div>
							</div>
						))}
					</div>
					<div className="ks-cluster">
						<span className="t-sm t-secondary">{m.kit_color_order()}</span>
						{seriesOrder.map((hue, index) => (
							<Chip key={hue} label={number(index + 1)} hue={hue} size="sm" />
						))}
					</div>
				</div>
			</KitSub>
			<KitSub
				title={m.kit_color_semantic_title()}
				note={m.kit_color_semantic_note()}
			>
				<div className="ks-cluster" style={stackGap("var(--sp-3)")}>
					<Delta value={903} />
					<Delta value={-41} />
					<Badge tone="pos" icon="trending-up">
						{m.kit_semantic_increase()}
					</Badge>
					<Badge tone="neg" icon="trending-down">
						{m.kit_semantic_decrease()}
					</Badge>
					<Badge tone="warn" icon="alert-triangle">
						{m.kit_semantic_warning()}
					</Badge>
					<Badge tone="info" icon="info">
						{m.kit_semantic_info()}
					</Badge>
				</div>
			</KitSub>
			<ContrastTables />
		</div>
	);
}

export const kitSection: KitSection = {
	id: "colour",
	order: 20,
	titleKey: m.kit_color_title,
	descKey: m.kit_color_desc,
	Section: Colour,
};
