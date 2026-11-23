import { useEffect, useRef, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { number } from "#/lib/format";
import "./display.css";

type LinksPager = {
	variant?: "links";
	/** HAL `prev` and `next` hrefs; null or missing means there is no such page. */
	prev?: string | null;
	next?: string | null;
};

type MorePager = {
	variant: "more";
	/** The HAL `next` link exists. */
	hasMore: boolean;
	loading?: boolean;
	onLoadMore: () => void;
	/** How many items the last load appended; announced politely. */
	loaded?: number;
};

const linkClass = buttonVariants({ variant: "secondary", size: "sm" });
const offClass = cn(linkClass, "opacity-45 cursor-not-allowed");

/**
 * Cursor pagination. Page numbers need a total and a stable order, which a feed does not
 * have, so the pager is Previous and Next links taken from the HAL `prev` and `next` links, or
 * a "Load more" button that appends and says how many items arrived.
 */
export function CursorPager(props: LinksPager | MorePager) {
	if (props.variant === "more") return <LoadMore {...props} />;
	const { prev, next } = props;
	return (
		<nav className="cursor-pager" aria-label={m.ui_display_pager_label()}>
			{prev ? (
				<a className={linkClass} href={prev} rel="prev">
					<Icon name="chevron-left" size={16} />
					<span>{m.ui_display_pager_prev()}</span>
				</a>
			) : (
				<span className={offClass} aria-disabled="true">
					<Icon name="chevron-left" size={16} />
					<span>{m.ui_display_pager_prev()}</span>
				</span>
			)}
			{next ? (
				<a className={linkClass} href={next} rel="next">
					<span>{m.ui_display_pager_next()}</span>
					<Icon name="chevron-right" size={16} />
				</a>
			) : (
				<span className={offClass} aria-disabled="true">
					<span>{m.ui_display_pager_next()}</span>
					<Icon name="chevron-right" size={16} />
				</span>
			)}
		</nav>
	);
}

function LoadMore({ hasMore, loading, onLoadMore, loaded }: MorePager) {
	// The message is set after the click so the live region announces a change.
	const [message, setMessage] = useState("");
	const loads = useRef(0);
	useEffect(() => {
		if (!loaded || loaded < 1) {
			setMessage("");
			return;
		}
		// A trailing no-break space on every other load makes two loads of the same size read as
		// a change, so the live region speaks both.
		loads.current += 1;
		setMessage(
			m.ui_display_pager_loaded({ count: number(loaded) }) +
				(loads.current % 2 ? "" : "\u00a0"),
		);
	}, [loaded]);
	return (
		<div className="cursor-pager">
			{hasMore ? (
				<button
					type="button"
					className={buttonVariants({ variant: "secondary" })}
					onClick={onLoadMore}
					disabled={loading}
					aria-busy={loading || undefined}
				>
					{loading ? m.ui_display_pager_loading() : m.ui_display_pager_more()}
				</button>
			) : null}
			<div role="status" aria-live="polite" className="sr-only">
				{message}
			</div>
		</div>
	);
}
