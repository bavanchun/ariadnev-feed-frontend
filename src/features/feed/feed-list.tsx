import { useNavigate } from "@tanstack/react-router";
import * as motion from "motion/react-m";
import {
	type ComponentPropsWithoutRef,
	useEffect,
	useRef,
	useState,
} from "react";
import { useNow } from "#/app/clock";
import { useScreenShortcut } from "#/app/shortcuts/use-screen-shortcut";
import { useMorph } from "#/app/transitions/morph";
import { Button } from "#/components/ui/actions";
import { AppearList } from "#/components/ui/display/appear-list";
import { CursorPager } from "#/components/ui/display/cursor-pager";
import type { RowAppear } from "#/components/ui/display/list";
import { m } from "#/i18n/paraglide/messages.js";
import { number, relative } from "#/lib/format";
import { duration, ease } from "#/lib/motion";
import { LanguageBadge, SourceBadge } from "../core-screens/source-badge";
import "../core-screens/core.css";
import "./feed.css";
import type { FeedItemView } from "./model";

/** The address of a story's own screen. */
export const feedItemHref = (item: FeedItemView) =>
	`/feed/${encodeURIComponent(item.id)}`;

function domainOf(item: FeedItemView): string {
	try {
		return new URL(item.originalUrl).hostname;
	} catch {
		return "";
	}
}

/** Opens the story's own page in a new tab; the link never gives the page access to this one. */
export function openOriginal(item: FeedItemView): void {
	window.open(item.originalUrl, "_blank", "noopener,noreferrer");
}

type RowProps = {
	item: FeedItemView;
	href: string;
	/** The row that j and k last reached: it is the one that morphs into its story. */
	armed: boolean;
	onArm: () => void;
	appear?: RowAppear;
};

function FeedRow({ item, href, armed, onArm, appear }: RowProps) {
	const now = useNow();
	const cardRef = useMorph(armed ? `feed-card-${item.id}` : null);
	const titleRef = useMorph(armed ? `feed-title-${item.id}` : null);
	const domain = domainOf(item);
	return (
		<motion.li
			data-key={item.id}
			initial={appear?.enter ? { opacity: 0, y: 8 } : false}
			animate={{ opacity: 1, y: 0 }}
			transition={{
				duration: duration[3] / 1000,
				ease: [...ease.out],
				delay: appear?.delay ?? 0,
			}}
		>
			<article
				className="core-news"
				data-key={item.id}
				data-href={href}
				ref={cardRef}
				tabIndex={-1}
				onPointerDownCapture={onArm}
				onFocus={(event) => {
					if (event.target === event.currentTarget) onArm();
				}}
			>
				<div className="core-news__meta">
					<SourceBadge name={item.source.name} kind={item.source.kind} />
					<LanguageBadge language={item.language} />
					{item.topics?.[0] ? (
						<span className="core-topic">{item.topics[0]}</span>
					) : null}
					<span className="core-muted" suppressHydrationWarning>
						{relative(item.publishedAt, { now })}
					</span>
				</div>
				<h2 className="core-news__title" ref={titleRef}>
					<a href={href} lang={item.language} data-feed-link>
						{item.title}
					</a>
				</h2>
				{item.excerpt ? (
					<p className="core-news__excerpt" lang={item.language}>
						{item.excerpt}
					</p>
				) : null}
				<div className="core-news__foot">
					<span className="t-mono core-muted core-news__domain">{domain}</span>
					{item.points !== undefined ? (
						<span className="core-news__stat">
							<span className="t-num">{number(item.points)}</span>{" "}
							{m.core_feed_points()}
						</span>
					) : null}
					{item.comments !== undefined ? (
						<span className="core-news__stat">
							<span className="t-num">{number(item.comments)}</span>{" "}
							{m.core_feed_comments()}
						</span>
					) : null}
					<Button
						variant="ghost"
						size="sm"
						iconEnd="external-link"
						className="core-news__read"
						aria-label={m.core_feed_read_named({ title: item.title })}
						onClick={() => openOriginal(item)}
					>
						{m.core_action_read()}
					</Button>
				</div>
			</article>
		</motion.li>
	);
}

export type FeedListProps = Omit<
	ComponentPropsWithoutRef<"div">,
	"children"
> & {
	items: FeedItemView[];
	/** The address of a story's own screen; the default is `/feed/<id>`. */
	hrefFor?: (item: FeedItemView) => string;
	/** There is a next page. */
	hasMore?: boolean;
	loading?: boolean;
	onLoadMore?: () => void;
	/** How many stories the last load appended. */
	loaded?: number;
};

/**
 * The stories, newest first, as the design lays them out: source badge, language, relative
 * time, title, excerpt and a link to the original. Stories that arrive through "Load more"
 * fade and rise in. J and K move between rows, Enter opens the story's screen and O the
 * original, through the single-key shortcuts (so the setting that turns them off applies).
 */
export function FeedList({
	items,
	hrefFor = feedItemHref,
	hasMore = false,
	loading,
	onLoadMore,
	loaded,
	...props
}: FeedListProps) {
	const host = useRef<HTMLDivElement>(null);
	const navigate = useNavigate();
	const [armed, setArmed] = useState<string | null>(null);

	const rows = (): HTMLElement[] =>
		Array.from(
			host.current?.querySelectorAll<HTMLElement>("article[data-key]") ?? [],
		);
	const current = (): number => {
		const active = document.activeElement?.closest("article[data-key]");
		return active ? rows().indexOf(active as HTMLElement) : -1;
	};
	const move = (delta: 1 | -1) => {
		const all = rows();
		if (all.length === 0) return;
		const index = current();
		const next = all[Math.min(all.length - 1, Math.max(0, index + delta))];
		next?.focus();
		next?.scrollIntoView({ block: "nearest" });
	};
	const focused = (): FeedItemView | undefined => {
		const key = document.activeElement
			?.closest("article[data-key]")
			?.getAttribute("data-key");
		return items.find((item) => item.id === key);
	};

	// Enter on a focused row (not on a link or button inside it) opens the story.
	useEffect(() => {
		const element = host.current;
		if (!element) return;
		const onKeyDown = (event: KeyboardEvent) => {
			const row = event.target as HTMLElement;
			if (event.key === "Enter" && row.matches("article[data-href]")) {
				event.preventDefault();
				void navigate({ to: row.dataset.href as "/" });
			}
		};
		element.addEventListener("keydown", onKeyDown);
		return () => element.removeEventListener("keydown", onKeyDown);
	}, [navigate]);

	useScreenShortcut("j", () => move(1), {
		description: m.core_keys_move,
		target: host,
	});
	useScreenShortcut("k", () => move(-1), {
		description: m.core_keys_move,
	});
	useScreenShortcut(
		"o",
		() => {
			const item = focused();
			if (item) openOriginal(item);
		},
		{ description: m.core_action_read },
	);

	return (
		<div {...props} className="core-feed-host" ref={host}>
			<AppearList className="core-feed-list">
				{items.map((item) => (
					<FeedRow
						key={item.id}
						item={item}
						href={hrefFor(item)}
						armed={armed === item.id}
						onArm={() => setArmed(item.id)}
					/>
				))}
			</AppearList>
			{hasMore ? null : (
				<p className="core-feed-end t-sm core-muted">
					{m.core_feed_end({ n: number(items.length) })}
				</p>
			)}
			{onLoadMore ? (
				<CursorPager
					variant="more"
					hasMore={hasMore}
					loading={loading}
					onLoadMore={onLoadMore}
					loaded={loaded}
				/>
			) : null}
		</div>
	);
}
