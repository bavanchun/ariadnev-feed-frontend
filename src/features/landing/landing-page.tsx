import type { ReactNode } from "react";
import { AppLink } from "#/app/app-link";
import { Icon } from "#/components/icon/icon";
import { BrandMark } from "#/components/ui/display/brand-mark";
import { m } from "#/i18n/paraglide/messages.js";
import { useSession } from "#/lib/query/session";
import { type AgentExampleItem, AgentsSection } from "./agents-section";
import { ButtonLink } from "./button-link";
import { FeedSection } from "./feed-section";
import { HomeSection } from "./home-section";
import { HowSection } from "./how-section";
import {
	DigestPreview,
	FeedPreview,
	HomePreview,
	RankingPreview,
} from "./landing-previews";
import type { HowExample } from "./model";
import { PrivacySection } from "./privacy-section";
import { scrollToSection } from "./scroll-to-section";
import { WayInHeader } from "./way-in-header";
import "./landing.css";

const sections = [
	["wl-how", m.landing_nav_how],
	["wl-feed", m.landing_nav_feed],
	["wl-agents", m.landing_nav_agents],
	["wl-privacy", m.landing_nav_privacy],
] as const;

function LandingHeader({ member }: { member: boolean }) {
	return (
		<WayInHeader
			sticky
			nav={
				<nav className="wi-head__nav" aria-label={m.landing_nav_label()}>
					{sections.map(([id, label]) => (
						<button
							key={id}
							type="button"
							className="wi-head__link"
							onClick={() => scrollToSection(id)}
						>
							{label()}
						</button>
					))}
				</nav>
			}
			actions={
				member ? (
					<ButtonLink
						variant="primary"
						size="sm"
						iconStart="layout-dashboard"
						href="/home"
					>
						{m.landing_open_home()}
					</ButtonLink>
				) : (
					<>
						<ButtonLink
							variant="ghost"
							size="sm"
							className="wi-head__signin"
							href="/sign-in"
						>
							{m.common_top_sign_in()}
						</ButtonLink>
						<ButtonLink variant="primary" size="sm" href="/sign-up">
							{m.landing_cta_start()}
						</ButtonLink>
					</>
				)
			}
		/>
	);
}

function Hero({ member, board }: { member: boolean; board: ReactNode }) {
	return (
		<section className="wl-hero" aria-labelledby="wl-h1">
			<div className="wl-wrap wl-hero__top">
				<h1 className="wl-h1" id="wl-h1">
					{m.landing_h1()}
				</h1>
				<p className="wl-lead wl-hero__lead">{m.landing_lead()}</p>
				<div className="wl-hero__act">
					<div className="wl-cta">
						{member ? (
							<ButtonLink
								variant="primary"
								size="lg"
								iconStart="layout-dashboard"
								href="/home"
							>
								{m.landing_open_home()}
							</ButtonLink>
						) : (
							<ButtonLink variant="primary" size="lg" href="/sign-up">
								{m.landing_cta_start()}
							</ButtonLink>
						)}
						<ButtonLink variant="secondary" size="lg" href="/rankings">
							{m.landing_cta_rankings()}
						</ButtonLink>
					</div>
					{member ? null : (
						<p className="wl-cta__alt">
							{m.landing_cta_no_account()} {m.landing_cta_have()}{" "}
							<AppLink href="/sign-in">{m.landing_cta_sign_in()}</AppLink>
						</p>
					)}
				</div>
			</div>
			{board}
		</section>
	);
}

function CloseSection({ member }: { member: boolean }) {
	return (
		<section
			className="wl-sec wl-field wl-field--close"
			aria-labelledby="wl-close-h"
		>
			<div className="wl-wrap wl-close">
				<h2 className="wl-close__h" id="wl-close-h">
					{m.landing_close_h2()}
				</h2>
				<p className="wl-field__lead">
					{member ? m.landing_close_member() : m.landing_close_text()}
				</p>
				<div className="wl-close__actions">
					{member ? (
						<AppLink href="/home" className="wl-btn-ink">
							<Icon name="layout-dashboard" size={18} />
							<span>{m.landing_open_home()}</span>
						</AppLink>
					) : (
						<>
							<AppLink href="/sign-up" className="wl-btn-ink">
								<Icon name="user" size={18} />
								<span>{m.landing_cta_start()}</span>
							</AppLink>
							<AppLink href="/sign-in" className="wl-close__link">
								{m.landing_close_sign_in()}
							</AppLink>
						</>
					)}
				</div>
			</div>
		</section>
	);
}

function FooterLink({ href, label }: { href: string; label: string }) {
	return (
		<li>
			<AppLink href={href}>{label}</AppLink>
		</li>
	);
}

function Footer({ member }: { member: boolean }) {
	return (
		<footer className="wl-foot">
			<div className="wl-wrap wl-foot__grid">
				<div className="wl-foot__brand">
					<AppLink href="/" className="brand" aria-label={m.common_app_name()}>
						<BrandMark size={24} className="brand__mark" />
						<span className="brand__word" aria-hidden="true">
							Ariadnev<span>Feed</span>
						</span>
					</AppLink>
					<p className="wl-caption">{m.common_brand_tagline()}</p>
					<p className="wl-caption">{m.landing_foot_family()}</p>
				</div>
				<nav className="wl-foot__col" aria-labelledby="wl-foot-product">
					<h2 className="wl-foot__h" id="wl-foot-product">
						{m.landing_foot_product()}
					</h2>
					<ul>
						<FooterLink href="/rankings" label={m.common_nav_rankings()} />
						<FooterLink href="/feed" label={m.common_nav_feed()} />
						<FooterLink href="/digest" label={m.common_nav_digest()} />
						<FooterLink href="/search" label={m.common_nav_search()} />
					</ul>
				</nav>
				<nav className="wl-foot__col" aria-labelledby="wl-foot-account">
					<h2 className="wl-foot__h" id="wl-foot-account">
						{m.landing_foot_account()}
					</h2>
					<ul>
						{member ? (
							<>
								<FooterLink href="/home" label={m.common_nav_home()} />
								<FooterLink href="/account" label={m.common_nav_account()} />
								<FooterLink
									href="/account/privacy"
									label={m.common_nav_privacy()}
								/>
							</>
						) : (
							<>
								<FooterLink href="/sign-in" label={m.common_top_sign_in()} />
								<FooterLink href="/sign-up" label={m.common_route_sign_up()} />
							</>
						)}
					</ul>
				</nav>
				<nav className="wl-foot__col" aria-labelledby="wl-foot-proto">
					<h2 className="wl-foot__h" id="wl-foot-proto">
						{m.landing_proto_title()}
					</h2>
					<ul>
						<FooterLink href="/kit" label={m.common_nav_kit()} />
					</ul>
				</nav>
			</div>
			<div className="wl-wrap wl-foot__base">
				<p className="wl-caption">© 2026 Ariadnev</p>
			</div>
		</footer>
	);
}

/**
 * The landing page: the sticky header, the hero with its ranking board, then the sections in
 * order, the closing call to action and the footer. The four previews are passed in, so the
 * product page fills them from the API (or shows their illustration) and the kit fills them
 * from labelled fixtures.
 */
export function LandingLayout({
	member,
	board,
	feed,
	homeBento,
	digest,
	homeCaption,
	howExample,
	agentItems,
	agentMarker,
}: {
	member: boolean;
	board: ReactNode;
	feed: ReactNode;
	homeBento: ReactNode;
	digest: ReactNode;
	homeCaption?: string;
	howExample?: HowExample;
	agentItems?: AgentExampleItem[];
	agentMarker?: string;
}) {
	return (
		<div className="wl">
			<LandingHeader member={member} />
			<div className="wl-main">
				<Hero member={member} board={board} />
				<HowSection example={howExample} />
				<FeedSection preview={feed} />
				<HomeSection bento={homeBento} digest={digest} caption={homeCaption} />
				<AgentsSection items={agentItems} marker={agentMarker} />
				<PrivacySection />
				<CloseSection member={member} />
			</div>
			<Footer member={member} />
		</div>
	);
}

/** The product's landing page. */
export function LandingPage() {
	const member = useSession() !== null;
	return (
		<LandingLayout
			member={member}
			board={<RankingPreview />}
			feed={<FeedPreview />}
			homeBento={<HomePreview />}
			digest={<DigestPreview />}
		/>
	);
}
