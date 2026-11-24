import type { ReactNode, Ref } from "react";
import { AppLink } from "#/app/app-link";
import { Icon } from "#/components/icon/icon";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import "./home.css";

/**
 * The chrome every tile shares: a heading row with the title, an optional definition and aside,
 * and a "view all" link, over a content area that the grid sizes.
 */
export function TileFrame({
	title,
	def,
	aside,
	href,
	className,
	contentRef,
	children,
}: {
	title: string;
	/** A short definition printed beside the title: what the tile's figure measures. */
	def?: string;
	aside?: ReactNode;
	/** Where "view all" goes; no link without it. */
	href?: string;
	className?: string;
	/** Receives the content area, for a body that measures it. */
	contentRef?: Ref<HTMLDivElement>;
	children: ReactNode;
}) {
	return (
		<div className={cn("tile", className)}>
			<div className="tile-head">
				<h2 className="tile-title">{title}</h2>
				{def ? <span className="tile-def">{def}</span> : null}
				{aside}
				{href ? (
					<AppLink
						className="tile-more"
						href={href}
						data-focus-key={`tile-more:${href}`}
						aria-label={m.home_tile_more_for({ name: title })}
					>
						<span className="tile-more__text">{m.home_tile_more()}</span>
						<Icon name="arrow-right" size={14} />
					</AppLink>
				) : null}
			</div>
			<div className="tile-content" ref={contentRef}>
				{children}
			</div>
		</div>
	);
}
