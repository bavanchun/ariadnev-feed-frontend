import { useState } from "react";
import { AppLink } from "#/app/app-link";
import { Page, PageHeader } from "#/app/shell/page-header";
import { Icon } from "#/components/icon/icon";
import { Button, buttonVariants, IconButton } from "#/components/ui/actions";
import { Table, Td, Th } from "#/components/ui/display/table";
import { Banner } from "#/components/ui/feedback/banner";
import { Field, Input, Segmented, Textarea } from "#/components/ui/inputs";
import { Menu } from "#/components/ui/overlays/menu";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import { cn } from "#/lib/cn";
import { date, number } from "#/lib/format";
import {
	AdminPanel,
	count,
	EmptyCard,
	LangBadge,
	StatusBadge,
	type StatusKind,
} from "./admin-parts";
import type { DigestStoryView, DigestsView } from "./model";

/** The editor's note is capped at this many characters, per language. */
const noteMax = 600;
/** An issue can be scheduled only this long after now. */
const leadMinutes = 10;
const minStories = 5;

/** What the screen asks for; each is a no-op in the kit. */
export type DigestsHandlers = {
	onReorder?: (ids: string[]) => void;
	onAddStory?: (id: string) => void;
	onRemoveStory?: (id: string) => void;
	onNote?: (lang: "vi" | "en", text: string) => void;
	onSchedule?: (at: string) => void;
	onUnschedule?: () => void;
	onPublish?: () => void;
};

const statusKind: Record<"draft" | "scheduled" | "published", StatusKind> = {
	draft: "off",
	scheduled: "pending",
	published: "ok",
};
const statusLabel = {
	draft: m.admin_digest_status_draft,
	scheduled: m.admin_digest_status_scheduled,
	published: m.admin_digest_status_published,
};

const publishAt = (day: string, time: string) =>
	new Date(`${day}T${time}:00+07:00`);
const issueDate = (day: string) => new Date(`${day}T12:00:00+07:00`);

const preview = {
	vi: {
		issue: (d: string) => m.admin_dg_pv_issue_vi({ date: d }),
		noStories: () => m.admin_dg_pv_no_stories_vi(),
		noNote: () => m.admin_dg_pv_no_note_vi(),
		count: (n: number) => m.admin_dg_pv_count_vi({ n: number(n) }),
	},
	en: {
		issue: (d: string) => m.admin_dg_pv_issue_en({ date: d }),
		noStories: () => m.admin_dg_pv_no_stories_en(),
		noNote: () => m.admin_dg_pv_no_note_en(),
		count: (n: number) => m.admin_dg_pv_count_en({ n: number(n) }),
	},
};

function Stories({
	stories,
	locked,
	available,
	onMove,
	onRemove,
	onAdd,
}: {
	stories: DigestStoryView[];
	locked: boolean;
	available: DigestStoryView[];
	onMove: (id: string, delta: number) => void;
	onRemove: (id: string) => void;
	onAdd: (id: string) => void;
}) {
	const add = (
		<Menu
			label={m.admin_dg_add_heading()}
			trigger={
				<Button size="sm" iconStart="plus">
					{m.admin_dg_add()}
				</Button>
			}
			items={[
				{ kind: "heading", label: m.admin_dg_add_heading() },
				...available.map((story) => ({
					label: story.title,
					onSelect: () => onAdd(story.id),
				})),
			]}
		/>
	);
	if (!stories.length) {
		return (
			<EmptyCard
				icon="book-open"
				title={m.admin_dg_stories_empty_title()}
				text={m.admin_dg_stories_empty_text()}
			/>
		);
	}
	return (
		<>
			<ol className="adm-stories" aria-describedby="adm-story-help">
				{stories.map((story, i) => (
					<li key={story.id} className="adm-story" data-id={story.id}>
						<button
							type="button"
							className="adm-story__handle"
							aria-label={m.admin_dg_handle({
								title: story.title,
								pos: i + 1,
								n: stories.length,
							})}
							aria-describedby="adm-story-help"
							disabled={locked}
							onKeyDown={(event) => {
								const delta = {
									ArrowUp: -1,
									ArrowDown: 1,
									Home: -999,
									End: 999,
								}[event.key];
								if (delta === undefined) return;
								event.preventDefault();
								onMove(story.id, delta);
							}}
						>
							<Icon name="drag" size={18} />
						</button>
						<span className="adm-story__pos t-num" aria-hidden="true">
							{i + 1}
						</span>
						<div className="adm-story__main">
							<span className="adm-story__title" lang={story.lang}>
								{story.title}
							</span>
							<span className="adm-story__meta">
								<span>{story.origin}</span>
								<LangBadge lang={story.lang} />
								{story.pinned ? (
									<span className="badge badge--outline adm-status">
										<Icon name="pin" size={12} />
										{m.admin_dg_pinned()}
									</span>
								) : null}
							</span>
						</div>
						{locked ? null : (
							<div className="adm-story__btns">
								<IconButton
									icon="arrow-up"
									size="sm"
									label={m.admin_dg_up({ title: story.title })}
									disabled={i === 0}
									onClick={() => onMove(story.id, -1)}
								/>
								<IconButton
									icon="arrow-down"
									size="sm"
									label={m.admin_dg_down({ title: story.title })}
									disabled={i === stories.length - 1}
									onClick={() => onMove(story.id, 1)}
								/>
								<IconButton
									icon="x"
									size="sm"
									label={m.admin_dg_remove({ title: story.title })}
									onClick={() => onRemove(story.id)}
								/>
							</div>
						)}
					</li>
				))}
			</ol>
			<p className="t-caption" id="adm-story-help">
				{locked ? m.admin_dg_locked_help() : m.admin_dg_reorder_help()}
			</p>
			<div className="adm-stories__foot">
				{locked ? null : add}
				<span className="t-caption">{m.admin_dg_repos_auto()}</span>
			</div>
		</>
	);
}

/** The next issue: its stories, notes, schedule and a preview, then the issues already out. */
export function DigestsScreen({
	view,
	...handlers
}: { view: DigestsView } & DigestsHandlers) {
	const { issue, now } = view;
	const [stories, setStories] = useState(issue.stories);
	const [notes, setNotes] = useState(issue.note);
	const [day, setDay] = useState(issue.day);
	const [time, setTime] = useState(issue.time);
	const [previewLang, setPreviewLang] = useState<"vi" | "en">(
		getLocale() === "vi" ? "vi" : "en",
	);
	const locked = issue.status === "published";
	const draft = issue.status === "draft";

	function move(id: string, delta: number) {
		const i = stories.findIndex((s) => s.id === id);
		const j = Math.max(0, Math.min(stories.length - 1, i + delta));
		if (i < 0 || i === j) return;
		const next = [...stories];
		const [story] = next.splice(i, 1);
		next.splice(j, 0, story as DigestStoryView);
		setStories(next);
		handlers.onReorder?.(next.map((s) => s.id));
	}

	const at = publishAt(day, time);
	const minAt = new Date(new Date(now).getTime() + leadMinutes * 60000);
	const checks = [
		{
			key: "stories",
			ok: stories.length >= minStories,
			text: m.admin_dg_check_stories({ n: number(stories.length) }),
		},
		{
			key: "vi",
			ok: notes.vi.trim().length >= 20,
			text: m.admin_dg_check_note_vi(),
		},
		{
			key: "en",
			ok: notes.en.trim().length >= 20,
			text: m.admin_dg_check_note_en(),
		},
		{
			key: "time",
			ok: !Number.isNaN(at.getTime()) && at > minAt,
			text: m.admin_dg_check_time(),
		},
	];
	const bad = checks.filter((c) => !c.ok);
	const blockedExceptTime = bad.some((c) => c.key !== "time");
	const timeBad = bad.some((c) => c.key === "time");

	const noteField = (lang: "vi" | "en") => (
		<Field
			label={lang === "vi" ? m.admin_dg_note_vi() : m.admin_dg_note_en()}
			hint={m.admin_dg_note_count({
				n: number(notes[lang].length),
				max: number(noteMax),
			})}
		>
			<Textarea
				className="adm-note"
				rows={4}
				maxLength={noteMax}
				lang={lang}
				readOnly={locked}
				value={notes[lang]}
				onChange={(event) => {
					setNotes((current) => ({ ...current, [lang]: event.target.value }));
					handlers.onNote?.(lang, event.target.value);
				}}
			/>
		</Field>
	);

	const issueText = (lang: "vi" | "en") =>
		new Intl.DateTimeFormat(lang === "vi" ? "vi-VN" : "en-US", {
			timeZone: "Asia/Ho_Chi_Minh",
			weekday: "long",
			day: "numeric",
			month: "long",
		}).format(issueDate(day));
	const pv = preview[previewLang];
	const note = notes[previewLang].trim();

	return (
		<Page width="wide" className="adm">
			<PageHeader
				title={m.common_route_admin_digests()}
				description={
					<span className="adm-lead-row">
						<span>
							{m.admin_dg_lead({ date: date(issueDate(day), "long") })}
						</span>
						<StatusBadge kind={statusKind[issue.status]}>
							{statusLabel[issue.status]()}
						</StatusBadge>
					</span>
				}
			/>
			<div className="adm-host">
				{view.publishedToday ? (
					<p className="adm-note-line t-sm t-secondary">
						<Icon name="check-circle" size={16} />
						<span>
							{m.admin_dg_today_published({
								date: date(`${view.publishedToday.day}T12:00:00+07:00`, "day"),
								time: date(view.publishedToday.at, "time"),
							})}{" "}
						</span>
						<AppLink href="/digest">{m.admin_dg_today_open()}</AppLink>
					</p>
				) : null}
				<div className="adm-digest">
					<AdminPanel
						id="stories"
						title={m.admin_dg_stories_title()}
						subtitle={m.admin_dg_stories_sub()}
					>
						<Stories
							stories={stories}
							locked={locked}
							available={view.available.filter(
								(a) => !stories.some((s) => s.id === a.id),
							)}
							onMove={move}
							onRemove={(id) => {
								setStories((current) => current.filter((s) => s.id !== id));
								handlers.onRemoveStory?.(id);
							}}
							onAdd={(id) => {
								const story = view.available.find((a) => a.id === id);
								if (story) setStories((current) => [...current, story]);
								handlers.onAddStory?.(id);
							}}
						/>
					</AdminPanel>
					<AdminPanel
						id="publish"
						title={m.admin_dg_publish_panel()}
						className="adm-digest__publish"
					>
						<div className="stack adm-publish-stack">
							{locked ? (
								<Banner
									tone="pos"
									title={m.admin_dg_published({
										time: date(issue.publishedAt ?? now, "datetime"),
									})}
									text={m.admin_dg_published_text()}
									actions={
										<AppLink
											className={buttonVariants({ size: "sm" })}
											href="/digest"
										>
											{m.admin_dg_open_digest()}
											<Icon name="arrow-right" size={14} />
										</AppLink>
									}
								/>
							) : issue.status === "scheduled" ? (
								<div className="adm-when-line">
									<Icon name="clock" size={16} />
									<span>
										{m.admin_dg_scheduled_for({
											when: date(issue.scheduledAt ?? now, "datetime"),
										})}
									</span>
								</div>
							) : (
								<p className="t-sm t-secondary">
									{bad.length
										? count(
												bad.length,
												m.admin_dg_blocked_one,
												m.admin_dg_blocked_other,
											)
										: m.admin_dg_ready({
												when: Number.isNaN(at.getTime())
													? ""
													: date(at, "datetime"),
											})}
								</p>
							)}
							<div className="form-grid adm-when">
								<Field label={m.admin_dg_date()}>
									<Input
										type="date"
										min={now.slice(0, 10)}
										value={day}
										disabled={!draft}
										onChange={(event) => setDay(event.target.value || day)}
									/>
								</Field>
								<Field
									label={m.admin_dg_time()}
									hint={
										issue.status === "scheduled"
											? m.admin_dg_unschedule_to_edit()
											: m.admin_dg_tz()
									}
									error={draft && timeBad ? m.admin_dg_err_time() : undefined}
								>
									<Input
										type="time"
										step={300}
										mono
										value={time}
										disabled={!draft}
										onChange={(event) => setTime(event.target.value || time)}
									/>
								</Field>
							</div>
							<div className="stack adm-publish-checks">
								{locked ? null : (
									<ul className="adm-checks" aria-label={m.admin_dg_checks()}>
										{checks.map((c) => (
											<li key={c.key} className={c.ok ? "is-ok" : "is-bad"}>
												<Icon
													name={c.ok ? "check-circle" : "alert-circle"}
													size={16}
												/>
												<span>{c.text}</span>
											</li>
										))}
									</ul>
								)}
								{issue.status === "scheduled" ? (
									<div className="adm-publish-btns">
										<Button variant="ghost" onClick={handlers.onUnschedule}>
											{m.admin_dg_unschedule()}
										</Button>
										<Button
											iconStart="upload"
											disabled={blockedExceptTime}
											onClick={handlers.onPublish}
										>
											{m.admin_dg_publish_now()}
										</Button>
									</div>
								) : draft ? (
									<div className="adm-publish-btns">
										<Button
											iconStart="upload"
											disabled={blockedExceptTime}
											onClick={handlers.onPublish}
										>
											{m.admin_dg_publish_now()}
										</Button>
										<Button
											variant="primary"
											iconStart="calendar"
											disabled={bad.length > 0}
											onClick={() => handlers.onSchedule?.(at.toISOString())}
										>
											{m.admin_dg_schedule()}
										</Button>
									</div>
								) : null}
							</div>
						</div>
					</AdminPanel>
				</div>
				<div className="adm-digest adm-digest--compose">
					<AdminPanel
						id="note"
						title={m.admin_dg_note_title()}
						subtitle={m.admin_dg_note_sub()}
					>
						<div className="stack adm-note-stack">
							{noteField("vi")}
							{noteField("en")}
						</div>
					</AdminPanel>
					<AdminPanel
						id="preview"
						title={m.admin_dg_preview_title()}
						end={
							<Segmented
								size="sm"
								aria-label={m.admin_dg_preview_lang()}
								value={previewLang}
								onValueChange={(next) => setPreviewLang(next as "vi" | "en")}
								options={[
									{ value: "vi", label: m.core_lang_vi() },
									{ value: "en", label: m.core_lang_en() },
								]}
							/>
						}
					>
						<article
							className="adm-pv"
							lang={previewLang}
							aria-label={m.admin_dg_preview_label({
								lang:
									previewLang === "vi" ? m.core_lang_vi() : m.core_lang_en(),
							})}
						>
							<h3 className="adm-pv__title">
								{pv.issue(issueText(previewLang))}
							</h3>
							{note ? (
								<p className="adm-pv__note">{note}</p>
							) : (
								<p className="adm-pv__missing">
									<Icon name="alert-triangle" size={16} />
									<span>{pv.noNote()}</span>
								</p>
							)}
							{stories.length ? (
								<ol className="adm-pv__list">
									{stories.slice(0, 4).map((story) => (
										<li key={story.id}>
											<span className="adm-pv__story" lang={story.lang}>
												{story.title}
											</span>
											<span className="adm-pv__src">{story.origin}</span>
										</li>
									))}
								</ol>
							) : (
								<p className="adm-pv__missing">
									<Icon name="alert-triangle" size={16} />
									<span>{pv.noStories()}</span>
								</p>
							)}
							<p className="adm-pv__foot">{pv.count(stories.length)}</p>
						</article>
					</AdminPanel>
				</div>
				<section className="adm-section" aria-labelledby="adm-s-past">
					<div className="adm-section__head">
						<div className="adm-section__titles">
							<h2 className="t-h4" id="adm-s-past">
								{m.admin_dg_past_title()}
							</h2>
							<p className="t-sm t-muted">{m.admin_dg_past_sub()}</p>
						</div>
					</div>
					{view.past.length ? (
						<>
							<div className="adm-wide-only">
								<Table
									caption={m.admin_dg_past_title()}
									className="adm-tbl adm-past-wrap"
								>
									<thead>
										<tr>
											<Th>{m.admin_dg_past_date()}</Th>
											<Th>{m.admin_dg_past_headline()}</Th>
											<Th numeric>{m.admin_dg_past_stories()}</Th>
											<Th numeric>{m.admin_dg_past_repos()}</Th>
											<Th numeric>{m.admin_dg_past_releases()}</Th>
											<Th>{m.admin_col_status()}</Th>
											<Th shrink>
												<span className="sr-only">{m.admin_col_actions()}</span>
											</Th>
										</tr>
									</thead>
									<tbody>
										{view.past.map((past) => (
											<tr key={past.date}>
												<Td className="adm-nowrap">
													<time dateTime={past.date}>
														{date(`${past.date}T12:00:00+07:00`, "medium")}
													</time>
												</Td>
												<Td className="adm-headline-cell">
													<span lang={past.headlineLang ?? undefined}>
														{past.headline}
													</span>
												</Td>
												<Td numeric>{number(past.stories)}</Td>
												<Td numeric>{number(past.repos)}</Td>
												<Td numeric>{number(past.releases)}</Td>
												<Td>
													<StatusBadge kind="ok">
														{m.admin_digest_status_published()}
													</StatusBadge>
												</Td>
												<Td shrink>
													<AppLink
														className={buttonVariants({
															variant: "ghost",
															size: "sm",
														})}
														href={`/digest/${past.date}`}
														aria-label={m.admin_dg_past_open_label({
															date: date(
																`${past.date}T12:00:00+07:00`,
																"medium",
															),
														})}
													>
														{m.admin_dg_past_open()}
														<Icon name="arrow-right" size={14} />
													</AppLink>
												</Td>
											</tr>
										))}
									</tbody>
								</Table>
							</div>
							<ul
								className="adm-cards adm-narrow-only"
								aria-label={m.admin_dg_past_title()}
							>
								{view.past.map((past) => (
									<li key={past.date} className={cn("adm-card")}>
										<div className="adm-card__head">
											<div className="adm-card__title">
												<div className="adm-card__lines">
													<span className="t-strong">
														<time dateTime={past.date}>
															{date(`${past.date}T12:00:00+07:00`, "medium")}
														</time>
													</span>
													<span lang={past.headlineLang ?? undefined}>
														{past.headline}
													</span>
												</div>
											</div>
											<div className="adm-card__state">
												<StatusBadge kind="ok">
													{m.admin_digest_status_published()}
												</StatusBadge>
												<div className="adm-card__action">
													<AppLink
														className={buttonVariants({
															variant: "ghost",
															size: "sm",
														})}
														href={`/digest/${past.date}`}
													>
														{m.admin_dg_past_open()}
														<Icon name="arrow-right" size={14} />
													</AppLink>
												</div>
											</div>
										</div>
										<dl className="adm-card__facts">
											<div>
												<dt>{m.admin_dg_past_stories()}</dt>
												<dd>
													<span className="t-num">{number(past.stories)}</span>
												</dd>
											</div>
											<div>
												<dt>{m.admin_dg_past_repos()}</dt>
												<dd>
													<span className="t-num">{number(past.repos)}</span>
												</dd>
											</div>
											<div>
												<dt>{m.admin_dg_past_releases()}</dt>
												<dd>
													<span className="t-num">{number(past.releases)}</span>
												</dd>
											</div>
										</dl>
									</li>
								))}
							</ul>
						</>
					) : (
						<div className="card">
							<EmptyCard
								icon="calendar"
								title={m.admin_dg_past_empty_title()}
								text={m.admin_dg_past_empty_text()}
							/>
						</div>
					)}
				</section>
			</div>
		</Page>
	);
}
