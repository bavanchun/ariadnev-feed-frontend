import { type ReactNode, useEffect, useRef, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { number } from "#/lib/format";
import "./display.css";

/** What a link renderer receives for an enabled Previous or Next link. */
export type PagerLinkProps = {
	href: string;
	rel: "prev" | "next";
	className: string;
	children: ReactNode;
};

type LinksPager = {
	variant?: "links";
	/**
	 * App URLs of the previous and next page, such as `/?cursor=…` built from the opaque cursor
	 * of the API's `prev` and `next` links (`cursorFromHref` in `src/lib/api/hal.ts`). Never pass
	 * an API href: it is a backend path, and the browser never calls the backend. Null or missing
	 * means there is no such page.
	 */
	prev?: string | null;
	next?: string | null;
	/**
	 * Renders an enabled link. The default is a plain anchor; pass the router's `Link` so a page
	 * change is a client-side navigation.
	 */
	renderLink?: (props: PagerLinkProps) => ReactNode;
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
function anchor({ children, ...props }: PagerLinkProps) {
	return <a {...props}>{children}</a>;
}

const offClass = cn(linkClass, "opacity-45 cursor-not-allowed");

/**
 * Cursor pagination. Page numbers need a total and a stable order, which a feed does not
 * have, so the pager is Previous and Next links to app URLs (the caller turns the API's `prev`
 * and `next` links into URLs of its own pages), or a "Load more" button that appends and says
 * how many items arrived.
 */
export function CursorPager(props: LinksPager | MorePager) {
	if (props.variant === "more") return <LoadMore {...props} />;
	const { prev, next, renderLink = anchor } = props;
	return (
		<nav className="cursor-pager" aria-label={m.ui_display_pager_label()}>
			{prev ? (
				renderLink({
					href: prev,
					rel: "prev",
					className: linkClass,
					children: (
						<>
							<Icon name="chevron-left" size={16} />
							<span>{m.ui_display_pager_prev()}</span>
						</>
					),
				})
			) : (
				<span className={offClass} aria-disabled="true">
					<Icon name="chevron-left" size={16} />
					<span>{m.ui_display_pager_prev()}</span>
				</span>
			)}
			{next ? (
				renderLink({
					href: next,
					rel: "next",
					className: linkClass,
					children: (
						<>
							<span>{m.ui_display_pager_next()}</span>
							<Icon name="chevron-right" size={16} />
						</>
					),
				})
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
