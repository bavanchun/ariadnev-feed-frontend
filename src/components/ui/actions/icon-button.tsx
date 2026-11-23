import { Button as BaseButton } from "@base-ui/react/button";
import type { ComponentPropsWithRef } from "react";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { cn } from "#/lib/cn";
import type { ButtonProps } from "./button";
import { buttonVariants } from "./button-variants";

const iconSize = { sm: 14, md: 16, lg: 18 } as const;

export type IconButtonProps = Omit<
	ComponentPropsWithRef<"button">,
	"color" | "children" | "aria-label"
> & {
	icon: IconName;
	/** The accessible name; an icon alone never names a control. */
	label: string;
	variant?: ButtonProps["variant"];
	size?: ButtonProps["size"];
};

/** A square button holding one icon. */
export function IconButton({
	icon,
	label,
	variant = "ghost",
	size = "md",
	className,
	...props
}: IconButtonProps) {
	return (
		<BaseButton
			{...props}
			aria-label={label}
			className={cn(buttonVariants({ variant, size, square: true }), className)}
		>
			<Icon name={icon} size={iconSize[size]} />
		</BaseButton>
	);
}
