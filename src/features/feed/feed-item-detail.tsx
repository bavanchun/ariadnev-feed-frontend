import { AppLink } from "#/app/app-link";
import { useNow } from "#/app/clock";
import { Page, PageHeader } from "#/app/shell/page-header";
import { Morph, useMorph } from "#/app/transitions/morph";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import { Card } from "#/components/ui/display/card";
import { m } from "#/i18n/paraglide/messages.js";
import { number, relative } from "#/lib/format";
import { messageSlots } from "../core-screens/message-slots";
import {
	LanguageBadge,
	languageName,
	SourceBadge,
} from "../core-screens/source-badge";
import "../core-screens/core.css";
import "./feed.css";
import type { FeedItemView } from "./model";

/**
 * One story: its title, source, language and time, the excerpt, the facts the source gave, and
 * a button to the original. The text stays in the story's own language. The title takes the
 * name the list row gave its title, so the row morphs into this heading.
 */
export function FeedItemDetail({
	item,
	backHref = "/feed",
}: {
	item: FeedItemView;
	backHref?: string;
}) {
	const now = useNow();
	const titleRef = useMorph(`feed-title-${item.id}`);
	const domain = new URL(item.originalUrl).hostname;
	return (
		<Page width="narrow" className="core-page core-feed-item">
			<div className="page-breadcrumbs">
				<Button
					variant="ghost"
					size="sm"
					iconStart="arrow-left"
					render={<AppLink href={backHref} />}
				>
					{m.core_feed_back()}
				</Button>
			</div>
			<PageHeader
				title={
					<span ref={titleRef} lang={item.language} className="block">
						{item.title}
					</span>
				}
				actions={
					// A real link, not `Button`'s anchor: that one is given the button role, and this
					// control leaves the app, so a reader must hear a link.
					<a
						href={item.originalUrl}
						target="_blank"
						rel="noopener noreferrer"
						className={buttonVariants({ variant: "primary" })}
					>
						{m.core_feed_open_original()}
						<Icon name="external-link" size={16} />
					</a>
				}
			/>
			<Morph name={`feed-card-${item.id}`}>
				<Card pad>
					<div className="core-item">
						<div className="cluster core-item__meta">
							<SourceBadge name={item.source.name} kind={item.source.kind} />
							<LanguageBadge language={item.language} />
							{item.topics?.[0] ? (
								<span className="core-topic">{item.topics[0]}</span>
							) : null}
							<time
								className="t-sm core-muted"
								dateTime={item.publishedAt}
								suppressHydrationWarning
							>
								{relative(item.publishedAt, { now })}
							</time>
						</div>
						{item.excerpt ? (
							<p className="core-item__excerpt" lang={item.language}>
								{item.excerpt}
							</p>
						) : null}
						<dl className="core-item__facts">
							<div>
								<dt>{m.core_item_source()}</dt>
								<dd>
									{item.source.name} · <span className="t-mono">{domain}</span>
								</dd>
							</div>
							{item.points !== undefined ? (
								<div>
									<dt>{m.core_item_score()}</dt>
									<dd>
										{messageSlots(
											(markers) => m.core_item_score_value(markers),
											{
												points: (
													<span className="t-num">{number(item.points)}</span>
												),
												comments: (
													<span className="t-num">
														{number(item.comments ?? 0)}
													</span>
												),
											},
										)}
									</dd>
								</div>
							) : null}
							<div>
								<dt>{m.core_item_language()}</dt>
								<dd>{languageName(item.language)}</dd>
							</div>
						</dl>
						<p className="t-sm core-muted">{m.core_item_note()}</p>
					</div>
				</Card>
			</Morph>
		</Page>
	);
}
