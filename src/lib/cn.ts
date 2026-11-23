import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The design has its own scales (see src/styles/theme.css). Telling tailwind-merge about
// their names lets it drop the earlier of two conflicting classes, such as `text-sm` and
// `text-md`, instead of keeping both and leaving the winner to stylesheet order.
const twMerge = extendTailwindMerge({
	extend: {
		theme: {
			text: ["kbd"],
			"font-weight": ["regular", "heavy"],
			leading: ["display", "heading", "snug", "body", "ui"],
			tracking: ["display", "heading", "body", "num"],
			radius: ["hair", "mark", "tick", "check"],
			shadow: ["1", "2", "3", "4"],
			ease: ["spring"],
		},
		classGroups: {
			z: [
				{
					z: [
						"base",
						"raised",
						"sticky",
						"sidebar",
						"tabbar",
						"overlay",
						"dialog",
						"popover",
						"palette",
						"toast",
						"tooltip",
					],
				},
			],
		},
	},
});

/** Joins class names and resolves Tailwind conflicts in favour of the later class. */
export function cn(...inputs: ClassValue[]): string {
	return twMerge(clsx(inputs));
}
