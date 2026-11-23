/** The product mark: a rounded square in the brand colour holding a rising line. */
export function BrandMark({
	size = 28,
	title,
	className,
}: {
	size?: number;
	title?: string;
	className?: string;
}) {
	return (
		// biome-ignore lint/a11y/noSvgWithoutTitle: without a title the mark is decorative and hidden from assistive technology.
		<svg
			viewBox="0 0 28 28"
			width={size}
			height={size}
			className={className}
			focusable="false"
			{...(title
				? { role: "img", "aria-label": title }
				: { "aria-hidden": true })}
		>
			{title ? <title>{title}</title> : null}
			<rect width={28} height={28} rx={8} fill="currentColor" />
			<path
				d="M7 18.5 11.6 13.6l3.6 3.3L21 10"
				fill="none"
				style={{ stroke: "var(--on-brand)" }}
				strokeWidth={2.2}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
			<circle cx={21} cy={10} r={2} style={{ fill: "var(--on-brand)" }} />
		</svg>
	);
}
