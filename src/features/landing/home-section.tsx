import type { CSSProperties, ReactNode } from "react";
import { useNow } from "#/app/clock";
import { Tile } from "#/components/ui/display/card";
import { tileName } from "#/features/auth/home-presets";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { date, number, percent, relative, signed } from "#/lib/format";
import { ButtonLink } from "./button-link";
import {
	type DigestPreviewView,
	type HomePreviewTile,
	type HomePreviewView,
	homePreviewLayout,
} from "./model";
import "./landing.css";

const change = (value: number) =>
	cn("wl-chg", value > 0 && "is-up", value < 0 && "is-down");

const sizeOf = (width: number, height: number) =>
	({ "--tw": width, "--th": height }) as CSSProperties;

function TileBody({ tile }: { tile: HomePreviewTile }) {
	const now = useNow();
	switch (tile.id) {
		case "pulse":
			return (
				<>
					<span className={cn("wl-tile__big t-num", change(tile.total))}>
						{signed(tile.total)}
					</span>
					<span className="wl-tile__line">{m.landing_pulse_stars()}</span>
				</>
			);
		case "top-repos":
			return (
				<>
					<ol className="wl-tile__list">
						{tile.rows.map((row) => (
							<li key={row.id}>
								<span className="t-repo wl-tile__repo">{row.id}</span>
								<span className={cn("t-num", change(row.gain))}>
									{signed(row.gain)}
								</span>
							</li>
						))}
					</ol>
					<span className="wl-tile__line">{m.landing_pulse_stars()}</span>
				</>
			);
		case "rising":
			return (
				<>
					<span className="t-repo wl-tile__repo">{tile.repo}</span>
					<span className="wl-tile__rate">
						<span className={cn("t-num", change(tile.growth))}>
							{percent(tile.growth, { signed: true, digits: 1, fixed: true })}
						</span>{" "}
						<span className="wl-tile__line">
							{m.landing_tile_rising_period()}
						</span>
					</span>
				</>
			);
		case "latest-news":
			return (
				<ul className="wl-tile__list wl-tile__list--news">
					{tile.headlines.map((headline) => (
						<li key={headline.title} lang={headline.lang}>
							<span className="wl-tile__headline">{headline.title}</span>
						</li>
					))}
				</ul>
			);
		case "releases":
			return (
				<>
					<span className="t-repo wl-tile__repo">{`${tile.repo} ${tile.version}`}</span>
					<span className="wl-tile__line" suppressHydrationWarning>
						{relative(tile.publishedAt, { now })}
					</span>
				</>
			);
		case "digest":
			return (
				<>
					<span className="wl-tile__line">{date(tile.date, "day")}</span>
					<span className="wl-tile__headline">{tile.headline}</span>
				</>
			);
	}
}

/** The bento preview with its tile bodies, in the balanced layout. */
export function HomePreviewGrid({ view }: { view: HomePreviewView }) {
	return (
		<div
			className="wl-mini"
			role="img"
			aria-label={m.landing_home_preview({ name: m.landing_preset_balanced() })}
		>
			{view.tiles.map((tile) => (
				<Tile
					key={tile.id}
					className={cn("wl-tile", tile.width >= 8 && "is-wide")}
					style={sizeOf(tile.width, tile.height)}
				>
					<span className="wl-tile__name">{tileName[tile.id]()}</span>
					<div className="wl-tile__body">
						<TileBody tile={tile} />
					</div>
				</Tile>
			))}
		</div>
	);
}

/** The same grid with each tile's title and a neutral placeholder bar where its body would be. */
export function HomePreviewIllustration() {
	return (
		<div
			className="wl-mini"
			role="img"
			aria-label={m.landing_ill_home_preview({
				name: m.landing_preset_balanced(),
			})}
		>
			{homePreviewLayout.map((tile) => (
				<Tile
					key={tile.id}
					className={cn("wl-tile", tile.width >= 8 && "is-wide")}
					style={sizeOf(tile.width, tile.height)}
				>
					<span className="wl-tile__name">{tileName[tile.id]()}</span>
					<div className="wl-tile__body">
						<span className="wl-ph wl-ph--big" />
						<span className="wl-ph wl-ph--line" />
					</div>
				</Tile>
			))}
		</div>
	);
}

/** The latest digest's card: its date, headline, counts, standout repositories and a link. */
export function DigestCard({ view }: { view: DigestPreviewView }) {
	return (
		<section className="wl-digest" aria-labelledby="wl-digest-h">
			<h2 className="wl-h2 wl-digest__h" id="wl-digest-h">
				{m.landing_digest_h2()}
			</h2>
			<p className="wl-digest__date">{date(view.date, "long")}</p>
			<p className="wl-digest__headline">{view.headline}</p>
			<p className="wl-digest__counts">
				{m.landing_digest_counts({
					stories: number(view.counts.stories),
					repos: number(view.counts.repos),
					releases: number(view.counts.releases),
				})}
			</p>
			{view.repos.length ? (
				<div className="wl-digest__ed">
					<p className="wl-digest__repos-h" id="wl-digest-repos-h">
						{m.landing_digest_repos_h()}
					</p>
					<ol className="wl-digest__repos" aria-labelledby="wl-digest-repos-h">
						{view.repos.slice(0, 3).map((repo) => (
							<li key={repo.id}>
								<span className="t-repo wl-digest__repo">{repo.id}</span>
								<span
									className={cn("t-num wl-digest__gain", change(repo.gain))}
								>
									{signed(repo.gain)}
								</span>
							</li>
						))}
					</ol>
				</div>
			) : null}
			<ButtonLink
				variant="primary"
				size="lg"
				iconStart="book-open"
				className="wl-digest__read"
				href="/digest"
			>
				{m.landing_digest_read()}
			</ButtonLink>
			<p className="wl-digest__note">
				{m.landing_digest_offline()} · {m.landing_sample()}
			</p>
		</section>
	);
}

/** The digest card's frame with placeholder bars for its date, headline, counts and rows. */
export function DigestIllustration() {
	return (
		<section className="wl-digest" aria-labelledby="wl-digest-h">
			<h2 className="wl-h2 wl-digest__h" id="wl-digest-h">
				{m.landing_digest_h2()}
			</h2>
			<span className="wl-ph wl-ph--date" />
			<span className="wl-ph wl-ph--headline" />
			<span className="wl-ph wl-ph--headline wl-ph--short" />
			<span className="wl-ph wl-ph--line" />
			<ButtonLink
				variant="primary"
				size="lg"
				iconStart="book-open"
				className="wl-digest__read"
				href="/digest"
			>
				{m.landing_digest_read()}
			</ButtonLink>
			<p className="wl-digest__note">{m.landing_ill_label()}</p>
		</section>
	);
}

/** The home section: a bento preview beside the latest digest. */
export function HomeSection({
	bento,
	digest,
	caption = m.landing_ill_home_preview({ name: m.landing_preset_balanced() }),
}: {
	bento: ReactNode;
	digest: ReactNode;
	/** Says what the preview is: an illustration, or the layout it shows with its data. */
	caption?: string;
}) {
	return (
		<section className="wl-sec wl-home" aria-labelledby="wl-home-h">
			<div className="wl-wrap wl-home__grid">
				<div className="wl-home__bento">
					<h2 className="wl-h2" id="wl-home-h">
						{m.landing_home_h2()}
					</h2>
					<p className="wl-body">{m.landing_home_text()}</p>
					{bento}
					<p className="wl-caption">{caption}</p>
				</div>
				{digest}
			</div>
		</section>
	);
}
