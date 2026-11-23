import { useEffect, useRef, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { IconButton } from "#/components/ui/actions";
import { BrandMark } from "#/components/ui/display/brand-mark";
import { KbdCombo } from "#/components/ui/display/kbd";
import { m } from "#/i18n/paraglide/messages.js";
import { useSession } from "#/lib/query/session";
import { AppLink } from "../app-link";
import { paletteControl } from "../palette-control";
import { useSingleKey } from "../shortcuts/single-key";
import { LocaleSwitch } from "./locale-switch";
import { SessionArea } from "./session-area";
import { ThemeToggle } from "./theme-toggle";

/**
 * Adds `data-scrolled` while content sits under the bar. It watches a one-pixel sentinel at the
 * very top of the page instead of listening to scroll, so scrolling costs nothing.
 */
function useScrolledUnder(): [React.RefObject<HTMLDivElement | null>, boolean] {
	const sentinel = useRef<HTMLDivElement>(null);
	const [scrolled, setScrolled] = useState(false);
	useEffect(() => {
		const node = sentinel.current;
		if (!node) return;
		const observer = new IntersectionObserver(([entry]) =>
			setScrolled(entry ? !entry.isIntersecting : false),
		);
		observer.observe(node);
		return () => observer.disconnect();
	}, []);
	return [sentinel, scrolled];
}

/** The glass bar: brand, palette trigger, language, theme and the session area. */
export function TopBar({ onSignOut }: { onSignOut?: () => void }) {
	const [sentinel, scrolled] = useScrolledUnder();
	const session = useSession();
	const singleKey = useSingleKey();
	return (
		<>
			<div ref={sentinel} className="topbar-sentinel" aria-hidden="true" />
			<header className="topbar" data-scrolled={scrolled ? "" : undefined}>
				<div className="topbar__start">
					<AppLink
						href={session ? "/home" : "/"}
						className="brand"
						aria-label={m.common_app_name()}
					>
						<BrandMark size={28} className="brand__mark" />
						<span className="brand__word hide-sm" aria-hidden="true">
							Ariadnev<span>Feed</span>
						</span>
					</AppLink>
				</div>
				<div className="topbar__search hide-sm">
					<button
						type="button"
						className="search-trigger"
						aria-keyshortcuts={
							singleKey ? "Control+K Meta+K /" : "Control+K Meta+K"
						}
						onClick={() => paletteControl.open()}
					>
						<Icon name="search" size={16} />
						<span className="search-trigger__text">
							{m.common_top_search()}
						</span>
						<KbdCombo keys={["mod", "K"]} />
					</button>
				</div>
				<div className="topbar__end">
					<IconButton
						icon="search"
						label={m.common_top_search_label()}
						className="topbar-icon only-sm"
						onClick={() => paletteControl.open()}
					/>
					<LocaleSwitch />
					<ThemeToggle className="topbar-icon" />
					<SessionArea onSignOut={onSignOut} />
				</div>
			</header>
		</>
	);
}
