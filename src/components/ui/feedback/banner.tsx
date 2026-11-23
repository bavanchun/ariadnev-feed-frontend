import { type ReactNode, useState } from "react";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { iconActionClass } from "../overlays/icon-action";
import "./feedback.css";

export type BannerTone = "info" | "pos" | "warn" | "neg" | "neutral";

const toneIcon: Record<BannerTone, IconName> = {
	info: "info",
	pos: "check-circle",
	warn: "alert-triangle",
	neg: "alert-circle",
	neutral: "info",
};

export type BannerProps = {
	tone?: BannerTone;
	title?: ReactNode;
	text?: ReactNode;
	icon?: IconName;
	/** Buttons under the text. */
	actions?: ReactNode;
	dismissible?: boolean;
	onDismiss?: () => void;
	/**
	 * A banner is part of the page and not announced. Set this for one that appears in response to
	 * something the person just did: `status` announces politely, `alert` (for `neg`) at once.
	 */
	live?: boolean;
	className?: string;
};

/** An inline message in a tone, with an icon, a title, text and optional actions. */
export function Banner({
	tone = "info",
	title,
	text,
	icon,
	actions,
	dismissible,
	onDismiss,
	live,
	className,
}: BannerProps) {
	const [dismissed, setDismissed] = useState(false);
	if (dismissed) return null;
	return (
		<div
			className={cn("banner", `banner--${tone}`, className)}
			role={live ? (tone === "neg" ? "alert" : "status") : undefined}
		>
			<span className="banner__icon">
				<Icon name={icon ?? toneIcon[tone]} size={18} />
			</span>
			<div className="banner__body">
				{title ? <div className="banner__title">{title}</div> : null}
				{text ? <div className="banner__text">{text}</div> : null}
				{actions ? <div className="banner__actions">{actions}</div> : null}
			</div>
			{dismissible ? (
				<button
					type="button"
					className={iconActionClass("banner__close")}
					aria-label={m.ui_overlays_dismiss()}
					onClick={() => {
						setDismissed(true);
						onDismiss?.();
					}}
				>
					<Icon name="x" size={14} />
				</button>
			) : null}
		</div>
	);
}
