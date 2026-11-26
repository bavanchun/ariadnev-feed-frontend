import { cva, type VariantProps } from "class-variance-authority";

/**
 * The one style recipe for buttons. `Button` is built on it, and so are the buttons inside
 * dialogs and menus, so no second button style can exist. Every value is a token.
 *
 * Pressing scales the button to 0.97 over the shortest duration; hover only changes colour.
 * A disabled button neither hovers nor presses. `hov` is hover that the kit can also force
 * with an `is-hover` class.
 */
export const buttonVariants = cva(
	[
		"relative inline-flex items-center justify-center border font-sans font-semibold leading-none whitespace-nowrap select-none cursor-pointer no-underline",
		"transition-control duration-1 ease-out",
		"enabled:active:scale-97",
		"disabled:opacity-45 disabled:cursor-not-allowed",
		"aria-busy:pointer-events-none aria-busy:text-transparent",
		// Touch: the box grows to the minimum hit size.
		"pointer-coarse:min-h-(--hit-min)",
	],
	{
		variants: {
			variant: {
				primary:
					"border-transparent bg-brand text-on-brand shadow-inset-highlight enabled:hov:bg-brand-hover enabled:active:bg-brand-active",
				secondary:
					"border-line-2 bg-surface-3 text-fg shadow-inset-highlight enabled:hov:bg-surface-4",
				ghost:
					"border-transparent bg-transparent text-fg-2 enabled:hov:bg-overlay-press enabled:hov:text-fg",
				danger:
					"border-transparent bg-danger text-on-danger shadow-inset-highlight enabled:hov:bg-danger-hover",
				"danger-ghost":
					"border-transparent bg-transparent text-neg-text enabled:hov:bg-neg-soft",
				link: "h-auto! border-transparent bg-transparent p-0! text-brand-text underline underline-offset-link decoration-brand-text/40",
			},
			size: {
				sm: "h-(--control-h-sm) gap-1.5 rounded-sm px-3 text-sm",
				md: "h-(--control-h) gap-2 rounded-md px-4 text-md",
				lg: "h-(--control-h-lg) gap-2 rounded-md px-5 text-base",
			},
			/** A square button that holds one icon. */
			square: { true: "px-0 pointer-coarse:min-w-(--hit-min)", false: "" },
			block: { true: "w-full", false: "" },
		},
		compoundVariants: [
			{ square: true, size: "sm", className: "w-(--control-h-sm)" },
			{ square: true, size: "md", className: "w-(--control-h)" },
			{ square: true, size: "lg", className: "w-(--control-h-lg)" },
		],
		defaultVariants: { variant: "secondary", size: "md" },
	},
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;
