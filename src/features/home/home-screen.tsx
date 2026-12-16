import type { ReactNode } from "react";
import { useNow } from "#/app/clock";
import { Page } from "#/app/shell/page-header";
import type { LiveStream } from "#/components/ui/display/live-indicator";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { date } from "#/lib/format";
import {
	HomeBoardView,
	HomeEditBar,
	HomeLayoutActions,
	useHomeBoard,
} from "./home-board";
import type { HomeTileViews } from "./model";
import { LiveStreamContext } from "./tiles/live-stream";
import "./home.css";

/** The greeting follows the hour in Vietnam: before 11, before 14, before 18, then evening. */
function greeting(now: Date, name: string): string {
	const hour = Number.parseInt(date(now, "time").slice(0, 2), 10);
	if (hour < 11) return m.home_morning({ name });
	if (hour < 14) return m.home_noon({ name });
	if (hour < 18) return m.home_afternoon({ name });
	return m.home_evening({ name });
}

export type HomeScreenProps = {
	/** Who is greeted; the page title is used when nobody is signed in. */
	userName?: string;
	/** Tells one person's saved layout from another's on a shared device (their GitHub login). */
	storageScope?: string;
	/** A kit screen passes the tiles' data here and draws populated bodies from it. */
	views?: HomeTileViews;
	/** False for a kit screen: edits stay on the page and never reach the device. */
	persist?: boolean;
	/** Extra lines under the date, such as where the numbers come from. */
	meta?: ReactNode;
	/** Text after the date, such as "Sample data" on a kit screen. */
	dateNote?: string;
	/** The stream the live tiles show a dot for; a kit screen passes one that never ticks. */
	liveStream?: LiveStream;
};

/**
 * The home screen: the greeting, the layout tools and the bento board. The layout lives in
 * `useHomeBoard`; the grid draws and edits it, and every edit is saved on the device and can be
 * undone.
 */
export function HomeScreen({
	userName,
	storageScope,
	views,
	persist = true,
	meta,
	dateNote,
	liveStream,
}: HomeScreenProps) {
	const now = useNow();
	const board = useHomeBoard({ persist, storageScope });
	const title = userName ? greeting(now, userName) : m.common_route_home();
	return (
		<Page
			width="wide"
			className={cn("core-home", board.editing && "is-editing")}
		>
			{/* The prototype's header holds the date and its note directly under the title, so the
			    header is drawn here with the shared header's own classes. */}
			<header className="page-header">
				<div className="page-header__text">
					<h1 className="t-h1" tabIndex={-1}>
						<span suppressHydrationWarning>{title}</span>
					</h1>
					<div className="core-home__meta">
						<p className="t-secondary core-home__date" suppressHydrationWarning>
							{date(now, "long")}
							{dateNote ? ` · ${dateNote}` : ""}
						</p>
						{meta}
					</div>
				</div>
				<div className="page-header__actions">
					<HomeLayoutActions board={board} />
				</div>
			</header>
			<HomeEditBar board={board} />
			{liveStream ? (
				<LiveStreamContext.Provider value={liveStream}>
					<HomeBoardView board={board} views={views} />
				</LiveStreamContext.Provider>
			) : (
				<HomeBoardView board={board} views={views} />
			)}
		</Page>
	);
}
