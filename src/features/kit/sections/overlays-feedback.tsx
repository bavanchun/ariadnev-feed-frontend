import { buttonVariants } from "#/components/ui/actions/button-variants";
import { Banner } from "#/components/ui/feedback/banner";
import { CopyButton } from "#/components/ui/feedback/copy";
import { OverlayProvider } from "#/components/ui/overlays/overlay-provider";
import { m } from "#/i18n/paraglide/messages.js";
import { sampleKey } from "../fixtures/overlays-layers";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";

const small = buttonVariants({ size: "sm" });

function Feedback() {
	return (
		<OverlayProvider>
			<div
				className="ks-stack"
				style={{ "--gap": "var(--sp-9)" } as React.CSSProperties}
			>
				<KitSub title={m.ui_overlays_kit_comp_feedback()}>
					<div className="kit-demo">
						<div
							className="ks-stack"
							style={{ "--gap": "var(--sp-3)" } as React.CSSProperties}
						>
							<Banner
								tone="info"
								title={m.ui_overlays_kit_banner_info_title()}
								text={m.ui_overlays_kit_banner_info_text()}
								actions={
									<button type="button" className={small}>
										{m.ui_overlays_kit_banner_info_action()}
									</button>
								}
							/>
							<Banner
								tone="pos"
								title={m.ui_overlays_kit_banner_pos_title()}
								text={m.ui_overlays_kit_banner_pos_text()}
								dismissible
							/>
							<Banner
								tone="warn"
								title={m.ui_overlays_kit_banner_warn_title()}
								text={m.ui_overlays_kit_banner_warn_text()}
								actions={
									<>
										<button
											type="button"
											className={buttonVariants({
												size: "sm",
												variant: "primary",
											})}
										>
											{m.ui_overlays_kit_banner_warn_action()}
										</button>
										<button
											type="button"
											className={buttonVariants({
												size: "sm",
												variant: "ghost",
											})}
										>
											{m.ui_overlays_kit_banner_later()}
										</button>
									</>
								}
							/>
							<Banner
								tone="neg"
								title={m.ui_overlays_kit_banner_neg_title()}
								text={m.ui_overlays_kit_banner_neg_text()}
							/>
							<Banner
								tone="neutral"
								text={m.ui_overlays_kit_banner_neutral_text()}
							/>
						</div>
					</div>
				</KitSub>
				<KitSub title={m.ui_overlays_kit_toast_neutral()}>
					<div className="kit-demo">
						<div
							className="ks-stack"
							style={{ "--gap": "var(--sp-4)" } as React.CSSProperties}
						>
							<div className="kit-row">
								<code>{sampleKey}</code>
								<CopyButton text={sampleKey} />
							</div>
						</div>
					</div>
				</KitSub>
			</div>
		</OverlayProvider>
	);
}

export const kitSection: KitSection = {
	id: "overlays-feedback",
	order: 111,
	titleKey: m.ui_overlays_kit_title_feedback,
	Section: Feedback,
};
