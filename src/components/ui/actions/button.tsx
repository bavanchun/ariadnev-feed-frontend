import { Button as BaseButton } from "@base-ui/react/button";
import type { ComponentPropsWithRef, ReactElement } from "react";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { cn } from "#/lib/cn";
import { buttonVariants } from "./button-variants";
import { Spinner } from "./spinner";

type Size = "sm" | "md" | "lg";
const iconSize: Record<Size, number> = { sm: 14, md: 16, lg: 18 };

export type ButtonProps = Omit<ComponentPropsWithRef<"button">, "color"> & {
	variant?:
		| "primary"
		| "secondary"
		| "ghost"
		| "danger"
		| "danger-ghost"
		| "link";
	size?: Size;
	iconStart?: IconName;
	iconEnd?: IconName;
	/** Shows a spinner, keeps the width, marks the button busy and blocks clicks. */
	loading?: boolean;
	block?: boolean;
	/** Renders another element, such as a router `Link`, with the button's look. */
	render?: ReactElement;
};

export function Button({
	variant,
	size = "md",
	iconStart,
	iconEnd,
	loading = false,
	block = false,
	render,
	className,
	children,
	onClick,
	...props
}: ButtonProps) {
	const content = (
		<>
			{iconStart ? <Icon name={iconStart} size={iconSize[size]} /> : null}
			{children}
			{iconEnd ? <Icon name={iconEnd} size={iconSize[size]} /> : null}
		</>
	);
	return (
		<BaseButton
			{...props}
			nativeButton={render ? false : undefined}
			render={render}
			aria-busy={loading || undefined}
			data-variant={variant ?? "secondary"}
			onClick={(event) => {
				// A busy button stays focusable and keeps its width, so block the click itself,
				// including the form submit a `type="submit"` button would start.
				if (loading) event.preventDefault();
				else onClick?.(event);
			}}
			tabIndex={loading ? -1 : props.tabIndex}
			className={cn(buttonVariants({ variant, size, block }), className)}
		>
			{loading ? (
				<>
					{content}
					<span className="absolute inset-0 grid place-items-center">
						<Spinner tone="current" />
					</span>
				</>
			) : (
				content
			)}
		</BaseButton>
	);
}
