import type { ComponentProps, ReactNode } from "react";
import { AppLink } from "#/app/app-link";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import { cn } from "#/lib/cn";

type Variant =
	| "primary"
	| "secondary"
	| "ghost"
	| "danger"
	| "danger-ghost"
	| "link";
type Size = "sm" | "md" | "lg";
const iconSize: Record<Size, number> = { sm: 14, md: 16, lg: 18 };

/**
 * A link that looks like a button. It stays a link for assistive technology: a button that
 * renders an anchor takes the button role, and a link that goes to another page is a link.
 */
export function ButtonLink({
	variant,
	size = "md",
	iconStart,
	iconEnd,
	block = false,
	className,
	children,
	...props
}: Omit<ComponentProps<typeof AppLink>, "className" | "children"> & {
	children: ReactNode;
	variant?: Variant;
	size?: Size;
	iconStart?: IconName;
	iconEnd?: IconName;
	block?: boolean;
	className?: string;
}) {
	return (
		<AppLink
			{...props}
			data-variant={variant ?? "secondary"}
			className={cn(buttonVariants({ variant, size, block }), className)}
		>
			{iconStart ? <Icon name={iconStart} size={iconSize[size]} /> : null}
			{children}
			{iconEnd ? <Icon name={iconEnd} size={iconSize[size]} /> : null}
		</AppLink>
	);
}
