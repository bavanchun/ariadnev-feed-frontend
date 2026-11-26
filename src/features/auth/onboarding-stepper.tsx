import { type ReactNode, useRef, useState } from "react";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions/button";
import { Chip } from "#/components/ui/actions/chip";
import { Badge } from "#/components/ui/display/badge";
import { Banner } from "#/components/ui/feedback/banner";
import { Dialog } from "#/components/ui/overlays/dialog";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { number } from "#/lib/format";
import { consentTerms, outcome } from "./consent-terms";
import { LinkButton } from "./form-parts";
import { type HomePreset, homePresets, tileName } from "./home-presets";
import "./auth.css";
import { withVersion } from "#/features/landing/privacy-section";
import { WayInHeader } from "#/features/landing/way-in-header";

type Option = { id: string; label: string; lang?: "vi" | "en" };

/** What the onboarding screen offers: the choices of each step and the preview of the first. */
export type OnboardingOptions = {
	topics: Option[];
	/** Programming languages. */
	languages: Option[];
	sources: { id: string; name: string; lang: "vi" | "en" }[];
	/** What the picks would show, for the preview of the first step. */
	preview: (picked: { topics: string[]; languages: string[] }) => {
		newsCount: number;
		repoCount: number;
		news: { title: string; lang: "vi" | "en" }[];
		repos: string[];
	};
};

export type OnboardingResult = {
	topics: string[];
	languages: string[];
	sources: string[];
	preset: HomePreset["id"];
	consent: boolean;
	skipped: boolean;
};

const steps = ["interests", "sources", "layout", "consent"] as const;
type Step = (typeof steps)[number];

const stepName: Record<Step, () => string> = {
	interests: m.auth_ob_step_interests,
	sources: m.auth_ob_step_sources,
	layout: m.auth_ob_step_layout,
	consent: m.auth_ob_step_consent,
};
const stepTitle: Record<Step, () => string> = {
	interests: m.auth_ob_interests_h1,
	sources: m.auth_ob_sources_h1,
	layout: m.auth_ob_layout_h1,
	consent: m.auth_ob_consent_h1,
};
const stepSub: Record<Step, () => string> = {
	interests: m.auth_ob_interests_sub,
	sources: m.auth_ob_sources_sub,
	layout: m.auth_ob_layout_sub,
	consent: m.auth_ob_consent_sub,
};

function toggled(set: Set<string>, id: string, on: boolean): Set<string> {
	const next = new Set(set);
	if (on) next.add(id);
	else next.delete(id);
	return next;
}

function ChipGroup({
	id,
	title,
	help,
	items,
	picked,
	tools,
	onChange,
}: {
	id: string;
	title: string;
	help?: string;
	items: Option[];
	picked: Set<string>;
	tools?: ReactNode;
	onChange: (id: string, on: boolean) => void;
}) {
	return (
		// biome-ignore lint/a11y/useSemanticElements: a named group of toggle chips, as the design draws it.
		<div className="ob-group" role="group" aria-labelledby={id}>
			<div className="ob-group__head">
				<h2 className="ob-group__h" id={id}>
					{title}
				</h2>
				{tools}
			</div>
			{help ? <p className="ob-group__help">{help}</p> : null}
			<div className="ob-chips">
				{items.map((item) => (
					<Chip
						key={item.id}
						label={item.label}
						lang={item.lang}
						pressed={picked.has(item.id)}
						onPressedChange={(on) => onChange(item.id, on)}
					/>
				))}
			</div>
		</div>
	);
}

function InterestsStep({
	options,
	topics,
	languages,
	onTopic,
	onLanguage,
}: {
	options: OnboardingOptions;
	topics: Set<string>;
	languages: Set<string>;
	onTopic: (id: string, on: boolean) => void;
	onLanguage: (id: string, on: boolean) => void;
}) {
	const none = topics.size === 0 && languages.size === 0;
	const preview = none
		? null
		: options.preview({ topics: [...topics], languages: [...languages] });
	return (
		<div className="ob-grid">
			<div className="ob-stack">
				<ChipGroup
					id="ob-topics-h"
					title={m.auth_ob_topics_h()}
					help={m.auth_ob_topics_help()}
					items={options.topics}
					picked={topics}
					onChange={onTopic}
				/>
				<ChipGroup
					id="ob-langs-h"
					title={m.auth_ob_langs_h()}
					help={m.auth_ob_langs_help()}
					items={options.languages}
					picked={languages}
					onChange={onLanguage}
				/>
			</div>
			<div className="ob-preview" aria-live="polite">
				<h2 className="ob-preview__h">{m.auth_ob_preview_h()}</h2>
				{preview ? (
					<>
						<p className="ob-preview__count">
							{m.auth_ob_preview_count({
								news: number(preview.newsCount),
								repos: number(preview.repoCount),
							})}
						</p>
						{preview.news.length ? (
							<ul className="ob-preview__list">
								{preview.news.map((item) => (
									<li key={item.title} lang={item.lang}>
										{item.title}
									</li>
								))}
							</ul>
						) : null}
						{preview.repos.length ? (
							<ul className="ob-preview__repos">
								{preview.repos.map((repo) => (
									<li key={repo} className="t-repo">
										{repo}
									</li>
								))}
							</ul>
						) : null}
						<p className="ob-preview__note">{m.landing_sample()}</p>
					</>
				) : (
					<p className="ob-preview__empty">{m.auth_ob_preview_none()}</p>
				)}
			</div>
		</div>
	);
}

function SourcesStep({
	options,
	picked,
	onChange,
	onMany,
}: {
	options: OnboardingOptions;
	picked: Set<string>;
	onChange: (id: string, on: boolean) => void;
	onMany: (ids: string[], on: boolean) => void;
}) {
	const groups = (["vi", "en"] as const).map((lang) => ({
		lang,
		title: lang === "vi" ? m.auth_ob_sources_vi() : m.auth_ob_sources_en(),
		items: options.sources.filter((source) => source.lang === lang),
	}));
	const turnedOff = groups
		.flatMap((group) => group.items)
		.filter((source) => !picked.has(source.id))
		.map((source) => source.name);
	return (
		<div className="ob-stack">
			{groups.map((group) => {
				const ids = group.items.map((source) => source.id);
				const all = ids.every((id) => picked.has(id));
				return (
					<ChipGroup
						key={group.lang}
						id={`ob-src-${group.lang}`}
						title={group.title}
						picked={picked}
						onChange={onChange}
						items={group.items.map((source) => ({
							id: source.id,
							label: source.name,
						}))}
						tools={
							<LinkButton onClick={() => onMany(ids, !all)}>
								{all ? m.auth_ob_sources_none() : m.auth_ob_sources_all()}
							</LinkButton>
						}
					/>
				);
			})}
			<div className="ob-sel" aria-live="polite">
				{picked.size === 0 ? (
					<Banner tone="warn" text={m.auth_ob_sources_empty()} />
				) : (
					<>
						<p className="ob-note">
							{m.auth_ob_sources_count({
								n: number(picked.size),
								total: number(options.sources.length),
							})}
						</p>
						{turnedOff.length ? (
							<p className="ob-note ob-sel__off">
								{m.auth_ob_sources_off({ names: turnedOff.join(", ") })}
							</p>
						) : null}
					</>
				)}
			</div>
		</div>
	);
}

function PresetMini({ preset }: { preset: HomePreset }) {
	return (
		<span className="ob-mini" aria-hidden="true">
			{preset.tiles.map((tile) => (
				<span
					key={tile.id}
					className="ob-mini__tile"
					style={
						{ "--tw": tile.width, "--th": tile.height } as React.CSSProperties
					}
				>
					<span className="ob-mini__name">{tileName[tile.id]()}</span>
				</span>
			))}
		</span>
	);
}

function LayoutStep({
	preset,
	onChange,
}: {
	preset: HomePreset["id"];
	onChange: (id: HomePreset["id"]) => void;
}) {
	return (
		<div className="ob-stack">
			<div className="ob-presets" role="radiogroup" aria-labelledby="ob-h1">
				{homePresets.map((item) => (
					<label
						key={item.id}
						className={cn(
							"ob-preset ob-choice",
							preset === item.id && "is-checked",
						)}
					>
						<input
							type="radio"
							name="ob-preset"
							value={item.id}
							className="ob-choice__input"
							checked={preset === item.id}
							onChange={() => onChange(item.id)}
						/>
						<PresetMini preset={item} />
						<span className="ob-choice__text">
							<span className="ob-choice__name">{item.name()}</span>
							<span className="ob-choice__desc">{item.text()}</span>
						</span>
						<span className="ob-choice__mark" aria-hidden="true">
							<Icon name="check" size={14} />
						</span>
					</label>
				))}
			</div>
			<p className="ob-note">{m.auth_ob_layout_note()}</p>
		</div>
	);
}

function List({
	items,
	detail,
}: {
	items: { id: string; label: () => string; detail?: () => string }[];
	detail?: boolean;
}) {
	return (
		<ul className="au-doc__list">
			{items.map((item) => (
				<li key={item.id}>
					{item.label()}
					{detail && item.detail ? (
						<span className="au-doc__detail">{item.detail()}</span>
					) : null}
				</li>
			))}
		</ul>
	);
}

/** The five answers the consent step and its terms dialog give: kept, recorded, used for, withdrawing, unaffected. */
function ConsentParts() {
	const terms = consentTerms;
	return (
		<>
			<Part title={m.auth_ob_consent_kept_h()}>
				<List items={terms.choicesKept} />
				<p className="au-doc__para">{terms.choicesNote()}</p>
			</Part>
			<Part title={m.auth_ob_consent_what()}>
				<List items={terms.dataCollected} />
			</Part>
			<Part title={m.auth_ob_consent_why()}>
				<List items={terms.purposes} detail />
			</Part>
			<Part title={m.auth_ob_consent_withdraw_h()}>
				<p>{terms.withdraw()}</p>
			</Part>
			<Part title={m.auth_ob_consent_unaffected_h()}>
				<List items={terms.notAffected} />
			</Part>
		</>
	);
}

function Part({ title, children }: { title: string; children: ReactNode }) {
	return (
		<div>
			<dt>{title}</dt>
			<dd>{children}</dd>
		</div>
	);
}

function ConsentStep({
	consent,
	onChange,
}: {
	consent: boolean;
	onChange: (on: boolean) => void;
}) {
	const [open, setOpen] = useState(false);
	const terms = consentTerms;
	const choices = [
		{
			on: false,
			name: m.auth_ob_consent_off(),
			text: `${outcome(terms.withoutConsent()).body} ${m.auth_ob_consent_off_tail()}`,
		},
		{
			on: true,
			name: m.auth_ob_consent_on(),
			text: outcome(terms.withConsent()).body,
		},
	];
	const sides = [terms.withoutConsent(), terms.withConsent()].map(outcome);
	return (
		<div className="ob-grid ob-grid--consent">
			<div className="ob-stack">
				<div className="ob-consent" role="radiogroup" aria-labelledby="ob-h1">
					{choices.map((choice) => (
						<label
							key={choice.name}
							className={cn(
								"ob-choice ob-choice--row",
								consent === choice.on && "is-checked",
							)}
						>
							<input
								type="radio"
								name="ob-consent"
								value={choice.on ? "on" : "off"}
								className="ob-choice__input"
								checked={consent === choice.on}
								onChange={() => onChange(choice.on)}
							/>
							<span className="ob-choice__radio" aria-hidden="true" />
							<span className="ob-choice__text">
								<span className="ob-choice__name">{choice.name}</span>
								<span className="ob-choice__desc">{choice.text}</span>
							</span>
						</label>
					))}
				</div>
				<p className="ob-note">
					<span>
						{withVersion(
							m.auth_ob_consent_version({ version: terms.version }),
							terms.version,
						)}
					</span>{" "}
					<LinkButton onClick={() => setOpen(true)}>
						{m.auth_ob_consent_read()}
					</LinkButton>
				</p>
			</div>
			<section className="ob-preview" aria-labelledby="ob-details-h">
				<h2 className="ob-preview__h" id="ob-details-h">
					{m.auth_ob_consent_details_h()}
				</h2>
				<dl className="ob-details">
					<ConsentParts />
				</dl>
			</section>
			<Dialog
				open={open}
				onOpenChange={setOpen}
				size="md"
				title={withVersion(
					m.auth_ob_consent_terms_title({ version: terms.version }),
					terms.version,
				)}
				actions={
					<Button variant="secondary" onClick={() => setOpen(false)}>
						{m.auth_close()}
					</Button>
				}
			>
				<div className="au-doc">
					<p className="au-doc__note">
						<Badge tone="warn">{m.landing_proto_title()}</Badge>
						<span>{m.auth_doc_sample()}</span>
					</p>
					<dl className="au-doc__sides">
						{sides.map((side) => (
							<div key={side.lead ?? side.body}>
								<dt>{side.lead ?? ""}</dt>
								<dd>{side.body}</dd>
							</div>
						))}
					</dl>
					<dl className="ob-details">
						<ConsentParts />
					</dl>
				</div>
			</Dialog>
		</div>
	);
}

/**
 * The four-step setup: interests, sources, starting layout and the separate personalisation
 * consent. Each step names itself in the progress row and takes focus on its heading when it
 * opens. Nothing is saved here: `onFinish` receives the picks, so the screen that mounts it
 * decides where they go.
 */
export function OnboardingStepper({
	options,
	onFinish,
}: {
	options: OnboardingOptions;
	onFinish: (result: OnboardingResult) => void;
}) {
	const [step, setStep] = useState(0);
	const [topics, setTopics] = useState(new Set<string>());
	const [languages, setLanguages] = useState(new Set<string>());
	const [sources, setSources] = useState(
		() => new Set(options.sources.map((source) => source.id)),
	);
	const [preset, setPreset] = useState<HomePreset["id"]>("balanced");
	const [consent, setConsent] = useState(false);
	const moved = useRef(false);
	const name = steps[step] as Step;
	const last = step === steps.length - 1;

	const go = (next: number) => {
		moved.current = true;
		window.scrollTo(0, 0);
		setStep(Math.max(0, Math.min(steps.length - 1, next)));
	};
	const finish = (skipped: boolean) =>
		onFinish({
			topics: [...topics],
			languages: [...languages],
			sources: [...sources],
			preset,
			consent,
			skipped,
		});

	return (
		<div className="ob">
			<WayInHeader
				actions={
					<Button variant="ghost" size="sm" onClick={() => finish(true)}>
						{m.auth_ob_skip_all()}
					</Button>
				}
			/>
			<nav className="ob-progress" aria-label={m.auth_ob_progress()}>
				<ol className="ob-steps">
					{steps.map((item, index) => (
						<li
							key={item}
							className={cn(
								"ob-step",
								index < step && "is-done",
								index === step && "is-current",
							)}
							aria-current={index === step ? "step" : undefined}
						>
							<span className="ob-step__bar" aria-hidden="true" />
							<span className="ob-step__label">
								{index < step ? (
									<span className="sr-only">{`${m.auth_ob_done()}: `}</span>
								) : null}
								{stepName[item]()}
							</span>
						</li>
					))}
				</ol>
			</nav>
			<div className="ob-main">
				<div className="ob-head">
					<p className="ob-count">
						{m.auth_ob_step_of({
							n: number(step + 1),
							total: number(steps.length),
						})}
					</p>
					{/* A step opens with focus on its heading; the first one leaves focus where the page put it. */}
					<h1
						key={name}
						className="ob-h1"
						id="ob-h1"
						tabIndex={-1}
						ref={(node) => {
							if (node && moved.current) node.focus({ preventScroll: true });
						}}
					>
						{stepTitle[name]()}
					</h1>
					<p className="ob-sub">{stepSub[name]()}</p>
				</div>
				{name === "interests" ? (
					<InterestsStep
						options={options}
						topics={topics}
						languages={languages}
						onTopic={(id, on) => setTopics((set) => toggled(set, id, on))}
						onLanguage={(id, on) => setLanguages((set) => toggled(set, id, on))}
					/>
				) : name === "sources" ? (
					<SourcesStep
						options={options}
						picked={sources}
						onChange={(id, on) => setSources((set) => toggled(set, id, on))}
						onMany={(ids, on) =>
							setSources((set) => {
								const next = new Set(set);
								for (const id of ids) {
									if (on) next.add(id);
									else next.delete(id);
								}
								return next;
							})
						}
					/>
				) : name === "layout" ? (
					<LayoutStep preset={preset} onChange={setPreset} />
				) : (
					<ConsentStep consent={consent} onChange={setConsent} />
				)}
				<div className="ob-actions">
					{step > 0 ? (
						<Button
							variant="ghost"
							size="lg"
							iconStart="arrow-left"
							className="ob-back"
							onClick={() => go(step - 1)}
						>
							<span>{m.auth_ob_back()}</span>
						</Button>
					) : null}
					<span className="ob-actions__spacer" />
					{last ? null : (
						<Button
							variant="ghost"
							size="lg"
							className="ob-skip"
							onClick={() => go(step + 1)}
						>
							{m.auth_ob_skip_step()}
						</Button>
					)}
					<Button
						variant="primary"
						size="lg"
						iconEnd={last ? "check" : "arrow-right"}
						className="ob-next"
						onClick={() => (last ? finish(false) : go(step + 1))}
					>
						{last
							? consent
								? m.auth_ob_finish_on()
								: m.auth_ob_finish_off()
							: m.auth_ob_next()}
					</Button>
				</div>
			</div>
		</div>
	);
}
