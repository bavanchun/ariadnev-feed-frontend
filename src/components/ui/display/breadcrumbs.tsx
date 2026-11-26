import { Fragment } from "react";
import { Icon } from "#/components/icon/icon";
import { m } from "#/i18n/paraglide/messages.js";
import "./display.css";

export type Crumb = { label: string; href?: string };

/** The path to the current page; the last item is the page itself and is not a link. */
export function Breadcrumbs({ items }: { items: Crumb[] }) {
	return (
		<nav aria-label={m.ui_display_breadcrumbs()}>
			<ol className="breadcrumbs">
				{items.map((item, index) => {
					const last = index === items.length - 1;
					return (
						<Fragment key={item.label}>
							<li>
								{last || !item.href ? (
									<span aria-current={last ? "page" : undefined}>
										{item.label}
									</span>
								) : (
									<a href={item.href}>{item.label}</a>
								)}
								{last ? null : <Icon name="chevron-right" size={14} />}
							</li>
						</Fragment>
					);
				})}
			</ol>
		</nav>
	);
}
