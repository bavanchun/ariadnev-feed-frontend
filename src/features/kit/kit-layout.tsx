import type { ReactNode } from "react";
import type { KitSection } from "./registry";

/** One section as the prototype lays it out: heading and description, then the body. */
export function KitSectionFrame({ section }: { section: KitSection }) {
	const { id, titleKey, descKey, Section } = section;
	return (
		<section
			className="kit-section"
			id={`kit-${id}`}
			aria-labelledby={`kit-h-${id}`}
		>
			<div className="kit-section__head">
				<h2 className="t-h2" id={`kit-h-${id}`}>
					{titleKey()}
				</h2>
				{descKey ? (
					<p className="t-secondary kit-measure">{descKey()}</p>
				) : null}
			</div>
			<Section />
		</section>
	);
}

/** A titled part of a section, with an optional note under its heading. */
export function KitSub({
	title,
	note,
	children,
}: {
	title: string;
	note?: string;
	children: ReactNode;
}) {
	return (
		<div className="kit-sub">
			<div className="kit-sub__head">
				<h3 className="t-h4">{title}</h3>
				{note ? <p className="t-sm text-fg-3 kit-measure">{note}</p> : null}
			</div>
			{children}
		</div>
	);
}
