import { type CSSProperties, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import { Card } from "#/components/ui/display/card";
import { LiveIndicator } from "#/components/ui/display/live-indicator";
import { Progress } from "#/components/ui/display/progress";
import { Skeleton, SkeletonSwap } from "#/components/ui/display/skeleton";
import { EmptyState } from "#/components/ui/states/empty-state";
import { ErrorState } from "#/components/ui/states/error-state";
import { LoadingState } from "#/components/ui/states/loading-state";
import {
	UnavailableState,
	unavailableFeatures,
} from "#/components/ui/states/unavailable-state";
import { m } from "#/i18n/paraglide/messages.js";
import {
	pausedSampleStream,
	sampleProblems,
	sampleProgress,
	sampleStream,
} from "../fixtures/display-status";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";
import "./display-sections.css";

const stackGap = (gap: string) => ({ "--gap": gap }) as CSSProperties;

const Demo = ({ children }: { children: React.ReactNode }) => (
	<div className="kit-demo">{children}</div>
);

function Labelled({
	label,
	children,
}: {
	label: string;
	children: React.ReactNode;
}) {
	return (
		<div className="kit-state">
			{children}
			<span className="kit-state__label">{label}</span>
		</div>
	);
}

function Feedback() {
	return (
		<div className="ks-stack">
			<Demo>
				<div className="kit-grid-2">
					<div className="card">
						<EmptyState
							icon="bookmark"
							title={m.ui_display_kit_empty_title()}
							text={m.ui_display_kit_empty_text()}
							actions={
								<>
									<button
										type="button"
										className={buttonVariants({ variant: "primary" })}
									>
										<Icon name="trending-up" size={16} />
										<span>{m.ui_display_kit_empty_action()}</span>
									</button>
									<button
										type="button"
										className={buttonVariants({ variant: "ghost" })}
									>
										{m.ui_display_kit_empty_secondary()}
									</button>
								</>
							}
						/>
					</div>
					<div className="ks-stack">
						<div className="kit-grid-2">
							<Card pad>
								<Skeleton preset="lines:3" />
							</Card>
							<Card pad>
								<Skeleton preset="tile" />
							</Card>
						</div>
						<Card pad>
							<Skeleton preset="list:3" />
						</Card>
						<Card pad>
							<Skeleton preset="chart" />
						</Card>
					</div>
				</div>
			</Demo>
			<Demo>
				<div className="kit-grid-2">
					<div className="ks-stack" style={stackGap("var(--sp-4)")}>
						<Labelled label="25%">
							<Progress
								value={sampleProgress.quarter}
								label={m.ui_display_kit_progress_label()}
							/>
						</Labelled>
						<Labelled label="68%">
							<Progress
								value={sampleProgress.most}
								tone="pos"
								label={m.ui_display_kit_progress_label()}
							/>
						</Labelled>
						<Labelled label={m.ui_display_kit_progress_indeterminate()}>
							<Progress
								value={null}
								label={m.ui_display_kit_progress_label()}
							/>
						</Labelled>
					</div>
				</div>
			</Demo>
		</div>
	);
}

function SwapDemo() {
	const [ready, setReady] = useState(false);
	return (
		<Demo>
			<div className="ks-stack kit-display-measure">
				<SkeletonSwap
					ready={ready}
					className="kit-display-swap"
					skeleton={
						<Card pad>
							<Skeleton preset="lines:3" />
						</Card>
					}
				>
					<Card className="kit-display-swap-card">
						<span className="card__title">
							{m.ui_display_kit_swap_done_title()}
						</span>
						<span className="t-sm t-secondary">
							{m.ui_display_kit_swap_done_text()}
						</span>
					</Card>
				</SkeletonSwap>
				<div>
					<button
						type="button"
						className={buttonVariants({ variant: "secondary", size: "sm" })}
						onClick={() => setReady((value) => !value)}
					>
						<Icon name="refresh" size={16} />
						<span>{m.ui_display_kit_swap_replay()}</span>
					</button>
				</div>
			</div>
		</Demo>
	);
}

function Unavailable() {
	return (
		<div className="ks-stack">
			<Demo>
				<div className="kit-grid-2">
					<Labelled label={m.ui_display_kit_unavailable_page()}>
						<div className="card kit-display-unavailable-page">
							<UnavailableState feature="collections" />
						</div>
					</Labelled>
					<Labelled label={m.ui_display_kit_unavailable_tile()}>
						<div className="card">
							<UnavailableState feature="saved" size="tile" />
						</div>
					</Labelled>
				</div>
				<p className="t-sm t-muted kit-measure">
					{m.ui_display_kit_unavailable_sample()}
				</p>
			</Demo>
			<Demo>
				<div className="kit-grid-2">
					{unavailableFeatures.map((feature) => (
						<div key={feature} className="card">
							<UnavailableState feature={feature} size="tile" />
						</div>
					))}
				</div>
			</Demo>
		</div>
	);
}

function Errors() {
	return (
		<Demo>
			<div className="kit-grid-2">
				<div className="card">
					<ErrorState
						problem={sampleProblems.server}
						onRetry={() => undefined}
						size="tile"
					/>
				</div>
				<div className="card">
					<ErrorState unreachable onRetry={() => undefined} size="tile" />
				</div>
				<div className="card">
					<ErrorState problem={sampleProblems.forbidden} size="tile" />
				</div>
				<div className="card">
					<ErrorState problem={sampleProblems.missing} size="tile" />
				</div>
			</div>
		</Demo>
	);
}

function Loading() {
	return (
		<Demo>
			<div className="kit-grid-2">
				<Card pad>
					<LoadingState kind="table" />
				</Card>
				<Card pad>
					<LoadingState kind="detail" />
				</Card>
			</div>
		</Demo>
	);
}

function Live() {
	return (
		<Demo>
			<div className="kit-row">
				<LiveIndicator stream={sampleStream} />
				<LiveIndicator stream={pausedSampleStream} />
			</div>
		</Demo>
	);
}

function DisplayStatus() {
	return (
		<div className="ks-stack" style={stackGap("var(--sp-9)")}>
			<KitSub title={m.ui_display_kit_feedback()}>
				<Feedback />
			</KitSub>
			<KitSub
				title={m.ui_display_kit_swap_title()}
				note={m.ui_display_kit_swap_note()}
			>
				<SwapDemo />
			</KitSub>
			<KitSub
				title={m.ui_display_kit_states_title()}
				note={m.ui_display_kit_states_note()}
			>
				<Unavailable />
			</KitSub>
			<KitSub title={m.ui_display_kit_error_title()}>
				<Errors />
			</KitSub>
			<KitSub title={m.ui_display_kit_loading_title()}>
				<Loading />
			</KitSub>
			<KitSub title={m.ui_display_kit_live_stream()}>
				<Live />
			</KitSub>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "display-status",
	order: 85,
	titleKey: m.ui_display_kit_status_title,
	descKey: m.ui_display_kit_status_desc,
	Section: DisplayStatus,
};
