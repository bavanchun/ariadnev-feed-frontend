import { useEffect, useMemo, useState } from "react";
import { Button } from "#/components/ui/actions";
import {
	HomeBoardView,
	HomeEditBar,
	HomeLayoutActions,
	useHomeBoard,
} from "#/features/home/home-board";
import { LiveStreamContext } from "#/features/home/tiles/live-stream";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import { cn } from "#/lib/cn";
import { sampleHomeViews } from "../fixtures/bento-views";
import type { KitSection } from "../registry";

// A stream that never ticks: the dot shows where a live tile's indicator sits.
const idleStream = { subscribe: () => () => undefined };

/** The board itself: the home board's default layout with sample tiles. */
function BentoBoard() {
	const board = useHomeBoard({ persist: true, storageScope: "kit" });
	const locale = getLocale();
	const views = useMemo(() => sampleHomeViews(locale), [locale]);
	return (
		<div
			className={cn("core-home", board.editing && "is-editing")}
			id="kit-bento-board"
		>
			<div className="kit-bento-tools">
				<HomeLayoutActions board={board} />
			</div>
			<HomeEditBar board={board} />
			<LiveStreamContext.Provider value={idleStream}>
				<HomeBoardView board={board} views={views} />
			</LiveStreamContext.Provider>
		</div>
	);
}

/**
 * The bento engine with sample tiles. The board saves its layout on the device under its own key,
 * so it never touches a member's home layout. A tile draws its body only after it has measured
 * its room, so the server HTML holds empty frames and the board's height changes when the bodies
 * fill in; it is drawn when asked for and the kit page keeps the height it has in the server HTML.
 */
function BentoDemo() {
	const [open, setOpen] = useState(false);
	// A comparison with the prototype opens the page with `?bento=open`, since it needs the board there
	// before it looks at the page.
	useEffect(() => {
		if (new URLSearchParams(window.location.search).get("bento") === "open") {
			setOpen(true);
		}
	}, []);
	return (
		<>
			<div className="kit-bento-toggle">
				<Button
					variant="secondary"
					iconStart={open ? "chevron-up" : "chevron-down"}
					aria-expanded={open}
					aria-controls="kit-bento-board"
					onClick={() => setOpen((value) => !value)}
				>
					{open ? m.home_kit_bento_hide() : m.home_kit_bento_show()}
				</Button>
			</div>
			{open ? <BentoBoard /> : null}
		</>
	);
}

export const kitSection: KitSection = {
	id: "bento",
	order: 125,
	titleKey: m.home_kit_bento_title,
	descKey: m.home_kit_bento_desc,
	Section: BentoDemo,
};
