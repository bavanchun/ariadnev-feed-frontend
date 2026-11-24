import { useMemo } from "react";
import type { KitScreenEntry } from "#/app/kit-screens/types";
import {
	LiveIndicator,
	type LiveStream,
} from "#/components/ui/display/live-indicator";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import { date } from "#/lib/format";
import { HomeScreen } from "../home-screen";
import { sampleHomeViews } from "./fixtures/home-sample";

// The live dot sits where it does on the real screen, without ever ticking.
const idleStream: LiveStream = { subscribe: () => () => undefined };

/** The sample member the prototype signs in, and the 08:30 moment its figures are written for. */
const sampleMember = "Nguyễn Minh Anh";

/** Where the figures come from: when they were loaded and the daily snapshot they count from. */
function FreshLine({ since, snapshot }: { since: string; snapshot: string }) {
	return (
		<p className="core-fresh">
			<LiveIndicator stream={idleStream} />
			<span className="core-fresh__text">
				{m.home_fresh_updated({
					time: date(since, "time"),
					snap: date(snapshot, "time"),
				})}
			</span>
		</p>
	);
}

function HomeKitScreen() {
	const locale = getLocale();
	const views = useMemo(() => sampleHomeViews(locale), [locale]);
	return (
		<HomeScreen
			userName={sampleMember}
			views={views}
			persist={false}
			dateNote={m.home_sample()}
			liveStream={idleStream}
			meta={
				<FreshLine
					since={views.live.since}
					snapshot={views.digest.snapshotAt}
				/>
			}
		/>
	);
}

export const kitScreen: KitScreenEntry = {
	id: "home",
	area: "home",
	order: 10,
	titleKey: m.home_kit_screen_title,
	dataStage: m.home_kit_screen_stage,
	prototypeHash: "home",
	prototypeRole: "member",
	layout: "app",
	Screen: HomeKitScreen,
};
