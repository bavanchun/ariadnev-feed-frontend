import { cva, type VariantProps } from "class-variance-authority";

/**
 * The one style recipe for buttons. `Button` is built on it, and so are the buttons inside
 * dialogs and menus, so no second button style can exist. Every value is a token.
 *
 * Pressing scales the button to 0.97 over the shortest duration; hover only changes colour.
 * A disabled button neither hovers nor presses.
 */
export const buttonVariants = cva(
	[
		"relative inline-flex items-center justify-center border font-sans font-semibold leading-none whitespace-nowrap select-none cursor-pointer",
		"transition duration-1 ease-out",
		"enabled:active:scale-97",
		"disabled:opacity-45 disabled:cursor-not-allowed",
	],
	{
		variants: {
			variant: {
				primary:
					"border-transparent bg-brand text-on-brand shadow-inset-highlight enabled:hover:bg-brand-hover enabled:active:bg-brand-active",
				secondary:
					"border-line-2 bg-surface-3 text-fg shadow-inset-highlight enabled:hover:bg-surface-4",
				ghost:
					"border-transparent bg-transparent text-fg-2 enabled:hover:bg-overlay-press enabled:hover:text-fg",
				danger:
					"border-transparent bg-danger text-on-danger shadow-inset-highlight enabled:hover:bg-danger-hover",
			},
			size: {
				sm: "h-(--control-h-sm) gap-1.5 rounded-sm px-3 text-sm",
				md: "h-(--control-h) gap-2 rounded-md px-4 text-md",
				lg: "h-(--control-h-lg) gap-2 rounded-md px-5 text-base",
			},
		},
		defaultVariants: { variant: "secondary", size: "md" },
	},
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;
