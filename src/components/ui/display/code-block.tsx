import { type ReactNode, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { iconActionClass } from "./icon-action";
import "./display.css";

/**
 * Monospace code that scrolls sideways and can take focus. `wrapToggle` adds a button that
 * wraps long lines; `actions` is the slot where a screen puts its copy button.
 */
export function CodeBlock({
	code,
	label,
	wrapToggle,
	actions,
}: {
	code: string;
	label: string;
	wrapToggle?: boolean;
	actions?: ReactNode;
}) {
	const [wrap, setWrap] = useState(false);
	const hasActions = Boolean(actions) || wrapToggle;
	return (
		// biome-ignore lint/a11y/useSemanticElements: the pre is the scroll container and anchors its actions, so it cannot be wrapped in a section.
		<pre
			className={cn(
				"code-block",
				hasActions && "code-block--copy",
				wrap && "code-block--wrap",
			)}
			// biome-ignore lint/a11y/noNoninteractiveTabindex: scrollable code must be reachable by keyboard.
			tabIndex={0}
			role="region"
			aria-label={label}
		>
			<code>{code}</code>
			{hasActions ? (
				<span className="code-block__actions">
					{wrapToggle ? (
						<button
							type="button"
							className={iconActionClass}
							aria-pressed={wrap}
							aria-label={m.ui_display_code_wrap()}
							onClick={() => setWrap((value) => !value)}
						>
							<Icon name="menu" size={16} />
						</button>
					) : null}
					{actions}
				</span>
			) : null}
		</pre>
	);
}
