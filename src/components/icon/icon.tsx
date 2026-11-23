import type { LucideProps } from "lucide-react";
import { cn } from "#/lib/cn";
import { type IconName, iconComponents } from "./icon-names";

type IconProps = Omit<LucideProps, "name" | "size" | "title"> & {
	name: IconName;
	size?: number;
	/** Gives the icon an accessible name; without it the icon is decorative and hidden. */
	title?: string;
};

/**
 * One icon of the design's set, at the design's stroke. Lucide draws on a 24 grid; the stroke
 * is 1.75 in grid units and scales with the icon, as the prototype's icons do (Lucide's absolute stroke option stays off, which is its default, so no component receives it).
 */
export function Icon({
	name,
	size = 18,
	title,
	className,
	...props
}: IconProps) {
	const Component = iconComponents[name];
	return (
		<Component
			size={size}
			strokeWidth={1.75}
			strokeLinecap="round"
			strokeLinejoin="round"
			className={cn("icon", className)}
			data-icon={name}
			focusable="false"
			{...(title
				? { role: "img", "aria-label": title, "aria-hidden": undefined }
				: { "aria-hidden": true })}
			{...props}
		/>
	);
}
