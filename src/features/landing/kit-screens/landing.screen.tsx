import type { KitScreenEntry } from "#/app/kit-screens/types";
import { m } from "#/i18n/paraglide/messages.js";
import { FeedPreviewList } from "../feed-section";
import { DigestCard, HomePreviewGrid } from "../home-section";
import { LandingLayout } from "../landing-page";
import { RankingBoard } from "../ranking-board";
import { howSample } from "./fixtures/how-sample";
import {
	sampleAgentItems,
	sampleBoard,
	sampleDigest,
	sampleFeed,
	sampleHomeView,
} from "./fixtures/landing-sample";

export const kitScreen: KitScreenEntry = {
	id: "landing",
	area: "landing",
	order: 10,
	titleKey: m.common_route_welcome,
	prototypeHash: "welcome",
	prototypeRole: "guest",
	layout: "bare",
	Screen: () => (
		<LandingLayout
			member={false}
			board={<RankingBoard view={sampleBoard()} />}
			feed={<FeedPreviewList view={sampleFeed} />}
			homeBento={<HomePreviewGrid view={sampleHomeView()} />}
			digest={<DigestCard view={sampleDigest()} />}
			homeCaption={m.landing_home_preview({
				name: m.landing_preset_balanced(),
			})}
			howExample={howSample}
			agentItems={sampleAgentItems}
			agentMarker={m.landing_agents_example()}
		/>
	),
};
