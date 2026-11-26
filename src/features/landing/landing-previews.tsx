import { FeatureScreen } from "#/app/feature-screen";
import { FeedPreviewIllustration, FeedPreviewList } from "./feed-section";
import {
	DigestCard,
	DigestIllustration,
	HomePreviewGrid,
	HomePreviewIllustration,
} from "./home-section";
import {
	isDigestPreviewView,
	isFeedPreviewView,
	isHomePreviewView,
	isRankingBoardView,
} from "./model";
import { RankingBoard, RankingBoardIllustration } from "./ranking-board";

// Each preview shows its real rows once the API offers the feature and a source exists; until
// then it shows the labelled illustration, never the unavailable message and never invented
// data. A view that does not have the preview's shape also falls back to the illustration.

export function RankingPreview({ compact = false }: { compact?: boolean }) {
	const illustration = <RankingBoardIllustration compact={compact} />;
	return (
		<FeatureScreen
			feature="rankings"
			unavailable={illustration}
			render={(view) =>
				isRankingBoardView(view) ? (
					<RankingBoard view={view} compact={compact} />
				) : (
					illustration
				)
			}
		/>
	);
}

export function FeedPreview() {
	return (
		<FeatureScreen
			feature="feed"
			params={{ projection: "landing-preview" }}
			unavailable={<FeedPreviewIllustration />}
			render={(view) =>
				isFeedPreviewView(view) ? (
					<FeedPreviewList view={view} />
				) : (
					<FeedPreviewIllustration />
				)
			}
		/>
	);
}

export function HomePreview() {
	return (
		<FeatureScreen
			feature="rankings"
			unavailable={<HomePreviewIllustration />}
			render={(view) =>
				isHomePreviewView(view) ? (
					<HomePreviewGrid view={view} />
				) : (
					<HomePreviewIllustration />
				)
			}
		/>
	);
}

export function DigestPreview() {
	return (
		<FeatureScreen
			feature="digests"
			unavailable={<DigestIllustration />}
			render={(view) =>
				isDigestPreviewView(view) ? (
					<DigestCard view={view} />
				) : (
					<DigestIllustration />
				)
			}
		/>
	);
}
