import * as m from "motion/react-m";
import type { ReactNode } from "react";
import { cn } from "#/lib/cn";
import { duration, ease } from "#/lib/motion";
import "./display.css";

export function List({
	divided,
	className,
	children,
}: {
	divided?: boolean;
	className?: string;
	children: ReactNode;
}) {
	return (
		<ul className={cn("list", divided && "list--divided", className)}>
			{children}
		</ul>
	);
}

/** Set by `AppearList` on rows that arrive after the first render. */
export type RowAppear = { enter: boolean; delay: number };

type ListRowProps = {
	/** A link row. */
	href?: string;
	/** A button row. */
	onClick?: () => void;
	title: ReactNode;
	meta?: ReactNode;
	/** Leading content, such as an avatar. */
	start?: ReactNode;
	/** Trailing content, such as a badge and a chevron. */
	end?: ReactNode;
	appear?: RowAppear;
};

/** One row of a list. A row with `href` or `onClick` is interactive and presses to 0.985. */
export function ListRow({
	href,
	onClick,
	title,
	meta,
	start,
	end,
	appear,
}: ListRowProps) {
	const body = (
		<>
			{start}
			<span className="list-row__main">
				<span className="list-row__title">{title}</span>
				{meta ? <span className="list-row__meta">{meta}</span> : null}
			</span>
			{end ? <span className="list-row__end">{end}</span> : null}
		</>
	);
	return (
		<m.li
			initial={appear?.enter ? { opacity: 0, y: 8 } : false}
			animate={{ opacity: 1, y: 0 }}
			transition={{
				duration: duration[3] / 1000,
				ease: [...ease.out],
				delay: appear?.delay ?? 0,
			}}
		>
			{href ? (
				<a className="list-row" href={href}>
					{body}
				</a>
			) : onClick ? (
				<button type="button" className="list-row" onClick={onClick}>
					{body}
				</button>
			) : (
				<div className="list-row">{body}</div>
			)}
		</m.li>
	);
}
