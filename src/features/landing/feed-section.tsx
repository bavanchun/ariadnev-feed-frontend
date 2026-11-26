import type { ReactNode } from "react";
import { AppLink } from "#/app/app-link";
import { useNow } from "#/app/clock";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions/button";
import { Badge } from "#/components/ui/display/badge";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import { number, relative } from "#/lib/format";
import { switchLocale } from "#/lib/locale/switch-locale";
import { ButtonLink } from "./button-link";
import type { FeedPreviewView } from "./model";
import "./landing.css";

/** The feed preview's rows: the news items of the feed, each in its own language. */
export function FeedPreviewList({ view }: { view: FeedPreviewView }) {
	const now = useNow();
	return (
		<ol className="wl-items" aria-label={m.landing_feed_items_label()}>
			{view.items.map((item) => (
				<li key={item.id} className="wl-item">
					<div className="wl-item__meta">
						<Badge>{item.sourceName}</Badge>
						<Badge icon="globe">
							{item.lang === "vi" ? m.landing_lang_vi() : m.landing_lang_en()}
						</Badge>
						<span className="wl-item__time" suppressHydrationWarning>
							{relative(item.publishedAt, { now })}
						</span>
						{item.score != null ? (
							<span className="wl-item__score t-num">
								{m.landing_feed_points({ n: number(item.score) })}
							</span>
						) : null}
					</div>
					<AppLink
						className="wl-item__title"
						lang={item.lang}
						href={`/feed/${encodeURIComponent(item.id)}`}
					>
						{item.title}
					</AppLink>
					<p className="wl-item__excerpt" lang={item.lang}>
						{item.excerpt}
					</p>
					<p className="wl-item__src">
						<Icon name="link" size={14} />
						<span>{m.landing_feed_source({ domain: item.domain })}</span>
					</p>
				</li>
			))}
		</ol>
	);
}

const illustrationRows = [0, 1, 2, 3, 4] as const;

/** The list's row frames with neutral placeholder bars in place of titles, until the feed is live. */
export function FeedPreviewIllustration() {
	return (
		<div className="wl-ill">
			<p className="wl-ill__label">{m.landing_ill_label()}</p>
			<ol className="wl-items" aria-hidden="true">
				{illustrationRows.map((row) => (
					<li key={row} className="wl-item">
						<div className="wl-item__meta">
							<span className="wl-ph wl-ph--badge" />
							<span className="wl-ph wl-ph--badge" />
							<span className="wl-ph wl-ph--time" />
						</div>
						<span className="wl-ph wl-ph--title" />
						<span className="wl-ph wl-ph--line" />
						<span className="wl-ph wl-ph--line wl-ph--short" />
					</li>
				))}
			</ol>
		</div>
	);
}

/** The feed section: what the feed is on the left, a preview of its newest items on the right. */
export function FeedSection({ preview }: { preview: ReactNode }) {
	const otherLocale = getLocale() === "vi" ? "en" : "vi";
	return (
		<section
			className="wl-sec wl-feed"
			id="wl-feed"
			aria-labelledby="wl-feed-h"
		>
			<div className="wl-wrap wl-split">
				<div className="wl-split__text">
					<h2 className="wl-h2" id="wl-feed-h">
						{m.landing_feed_h2()}
					</h2>
					<p className="wl-lead">{m.landing_feed_lead()}</p>
					<p className="wl-body">{m.landing_feed_ui()}</p>
					<div className="wl-cta">
						<ButtonLink variant="secondary" iconStart="newspaper" href="/feed">
							{m.landing_feed_open()}
						</ButtonLink>
						<Button
							variant="ghost"
							iconStart="language"
							lang={otherLocale}
							onClick={() => switchLocale(otherLocale)}
						>
							{m.landing_feed_switch()}
						</Button>
					</div>
				</div>
				{preview}
			</div>
		</section>
	);
}
