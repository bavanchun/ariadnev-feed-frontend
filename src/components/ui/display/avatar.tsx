import { Avatar as BaseAvatar } from "@base-ui/react/avatar";
import type { ReactNode } from "react";
import { cn } from "#/lib/cn";
import "./display.css";

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl";

type AvatarProps = {
	/** The person's name: the accessible name of the avatar. */
	name: string;
	initials?: string;
	src?: string;
	size?: AvatarSize;
	className?: string;
};

/** The letters an avatar shows when it has no picture. */
export function initialsOf(name: string): string {
	return name.trim().slice(0, 2).toUpperCase() || "?";
}

/**
 * A person: the picture when it loads, otherwise their initials. Always neutral (`c-0`),
 * because a hue on a person would add a second colour dimension to a view.
 */
export function Avatar({
	name,
	initials,
	src,
	size = "md",
	className,
}: AvatarProps) {
	return (
		<BaseAvatar.Root
			role="img"
			aria-label={name}
			className={cn(
				"avatar c-0",
				size !== "md" && `avatar--${size}`,
				className,
			)}
		>
			{src ? <BaseAvatar.Image src={src} alt="" /> : null}
			<BaseAvatar.Fallback>{initials ?? initialsOf(name)}</BaseAvatar.Fallback>
		</BaseAvatar.Root>
	);
}

/** Overlapping avatars; `more` is the text of the last circle, such as "+24". */
export function AvatarStack({
	children,
	more,
}: {
	children: ReactNode;
	more?: string;
}) {
	return (
		<span className="avatar-stack">
			{children}
			{more ? (
				<span className="avatar avatar--sm avatar-stack__more">{more}</span>
			) : null}
		</span>
	);
}
