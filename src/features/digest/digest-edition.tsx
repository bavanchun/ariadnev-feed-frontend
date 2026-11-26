import { useEffect, useRef } from "react";
import { AppLink } from "#/app/app-link";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { m } from "#/i18n/paraglide/messages.js";
import { date, number, signed } from "#/lib/format";
import { changeClass } from "../core-screens/change-class";
import "../core-screens/core.css";
import { RepoName, repoHref } from "../core-screens/repo-name";
import { LanguageBadge, SourceBadge } from "../core-screens/source-badge";
import type { FeedItemView } from "../feed/model";
import "./digest.css";
import type { DigestEditionView, DigestLinkView } from "./model";
import { readingMinutes } from "./reading-time";

/** The address of one edition. */
export const digestHref = (day: string) => `/digest/${day}`;

function Story({ story, lead }: { story: FeedItemView; lead?: boolean }) {
	const domain = new URL(story.originalUrl).hostname;
	return (
		<article className={lead ? "core-story is-lead" : "core-story"}>
			<div className="core-story__meta">
				<SourceBadge name={story.source.name} plain />
				<LanguageBadge language={story.language} />
				{story.topics?.[0] ? (
					<span className="core-topic">{story.topics[0]}</span>
				) : null}
			</div>
			<h3 className="core-story__title" lang={story.language}>
				<AppLink href={`/feed/${encodeURIComponent(story.id)}`}>
					{story.title}
				</AppLink>
			</h3>
			{story.excerpt ? (
				<p className="core-story__excerpt" lang={story.language}>
					{story.excerpt}
				</p>
			) : null}
			<Button
				variant="link"
				iconEnd="external-link"
				className="core-story__read"
				onClick={() =>
					window.open(story.originalUrl, "_blank", "noopener,noreferrer")
				}
			>
				{m.core_digest_read_at({ domain })}
			</Button>
		</article>
	);
}

function EditionLink({
	link,
	direction,
}: {
	link: DigestLinkView | null;
	direction: "older" | "newer";
}) {
	if (!link) return <span className="core-ednav__gap" />;
	return (
		<AppLink
			href={digestHref(link.date)}
			className={`core-ednav__link is-${direction}`}
			rel={direction === "older" ? "prev" : "next"}
		>
			<span className="core-ednav__dir">
				<Icon
					name={direction === "older" ? "arrow-left" : "arrow-right"}
					size={14}
				/>
				{direction === "older" ? m.core_digest_older() : m.core_digest_newer()}
			</span>
			<span className="core-ednav__date">{date(link.date, "day")}</span>
			<span className="core-ednav__headline">{link.headline}</span>
		</AppLink>
	);
}

/** How far down the edition the reader is: position, drawn as a thin bar under the top bar. */
function useReadingProgress(
	edition: React.RefObject<HTMLElement | null>,
	bar: React.RefObject<HTMLElement | null>,
) {
	useEffect(() => {
		const update = () => {
			const article = edition.current;
			const fill = bar.current;
			if (!article || !fill) return;
			const box = article.getBoundingClientRect();
			const total = Math.max(1, box.height - window.innerHeight * 0.6);
			const progress = Math.min(1, Math.max(0, -box.top / total));
			fill.style.transform = `scaleX(${progress.toFixed(4)})`;
		};
		update();
		window.addEventListener("scroll", update, { passive: true });
		return () => window.removeEventListener("scroll", update);
	}, [edition, bar]);
}

/**
 * One day's digest as a page to read: the quick links to the neighbouring editions, the
 * edition (the story to start with, the repositories that gained most, the day's stories and
 * releases) and the list of earlier editions beside it.
 */
export function DigestEdition({ edition }: { edition: DigestEditionView }) {
	const article = useRef<HTMLElement>(null);
	const bar = useRef<HTMLSpanElement>(null);
	useReadingProgress(article, bar);
	const day = date(edition.date, "day");
	return (
		<div className="page core-page core-digest">
			<div className="core-digest__layout">
				<div className="core-digest__main">
					<nav
						className="core-ednav core-ednav--top"
						aria-label={m.core_digest_nav_top()}
					>
						{edition.older ? (
							<Button
								variant="ghost"
								size="sm"
								iconStart="arrow-left"
								render={
									<AppLink href={digestHref(edition.older.date)} rel="prev" />
								}
							>
								<span>{m.core_digest_older()}</span>
							</Button>
						) : (
							<span />
						)}
						{edition.newer ? (
							<Button
								variant="ghost"
								size="sm"
								iconEnd="arrow-right"
								render={
									<AppLink href={digestHref(edition.newer.date)} rel="next" />
								}
							>
								<span>{m.core_digest_newer()}</span>
							</Button>
						) : (
							<span />
						)}
					</nav>
					<div>
						<article
							className="core-edition"
							aria-labelledby="core-ed-title"
							ref={article}
						>
							<div className="core-progress" aria-hidden="true">
								<span className="core-progress__bar" ref={bar} />
							</div>
							<header className="core-edition__head">
								<h1
									className="core-edition__title"
									id="core-ed-title"
									tabIndex={-1}
								>
									{m.core_digest_title({ date: date(edition.date, "long") })}
								</h1>
								<p className="core-edition__headline">{edition.headline}</p>
								<p className="core-edition__meta t-sm core-muted">
									{m.core_digest_counts({
										stories: number(edition.counts.stories),
										repos: number(edition.counts.repos),
										releases: number(edition.counts.releases),
									})}
									{" · "}
									{m.core_digest_read_time({ n: readingMinutes(edition) })}
								</p>
							</header>
							{edition.lead ? (
								<section
									className="core-edition__section"
									aria-labelledby="core-ed-lead"
								>
									<h2 className="core-edition__h2" id="core-ed-lead">
										{m.core_digest_lead()}
									</h2>
									<Story story={edition.lead} lead />
								</section>
							) : null}
							<section
								className="core-edition__section"
								aria-labelledby="core-ed-repos"
							>
								<h2 className="core-edition__h2" id="core-ed-repos">
									{m.core_digest_repos()}
								</h2>
								<p className="t-sm core-muted core-edition__snap">
									{m.core_digest_snap_note({
										snap: date(edition.snapshotAt, "time"),
										date: day,
									})}{" "}
									<AppLink href="/rankings?period=week">
										{m.core_digest_live_link()}
									</AppLink>
								</p>
								<ol className="core-edrepos">
									{edition.repos.map((repo) => (
										<li key={repo.id}>
											<AppLink
												href={repoHref(repo.id)}
												className="core-edrepos__name"
											>
												<RepoName id={repo.id} />
											</AppLink>
											<span className="core-edrepos__gain">
												<span className={`t-num ${changeClass(repo.weekGain)}`}>
													{signed(repo.weekGain)}
												</span>{" "}
												{m.core_digest_repo_gain_unit()}
											</span>
											<p className="core-edrepos__desc">{repo.description}</p>
										</li>
									))}
								</ol>
							</section>
							{edition.stories.length ? (
								<section
									className="core-edition__section"
									aria-labelledby="core-ed-stories"
								>
									<h2 className="core-edition__h2" id="core-ed-stories">
										{m.core_digest_stories()}
									</h2>
									{edition.stories.map((story) => (
										<Story key={story.id} story={story} />
									))}
								</section>
							) : null}
							{edition.releases.length ? (
								<section
									className="core-edition__section"
									aria-labelledby="core-ed-rel"
								>
									<h2 className="core-edition__h2" id="core-ed-rel">
										{m.core_w_releases()}
									</h2>
									<ul className="core-edrel">
										{edition.releases.map((release) => (
											<li key={`${release.repoId}-${release.version}`}>
												<AppLink
													href={repoHref(release.repoId)}
													className="t-repo"
												>
													{release.repoId}
												</AppLink>
												<span className="badge badge--outline core-version">
													{release.version}
												</span>
												<span
													className="core-edrel__title"
													lang={release.language}
												>
													{release.title}
												</span>
											</li>
										))}
									</ul>
								</section>
							) : null}
							<footer className="core-edition__foot">
								<nav className="core-ednav" aria-label={m.core_digest_nav()}>
									<EditionLink link={edition.older} direction="older" />
									<EditionLink link={edition.newer} direction="newer" />
								</nav>
							</footer>
						</article>
					</div>
				</div>
				<aside className="core-digest__archive" aria-labelledby="core-arch-h">
					<h2 className="t-h4" id="core-arch-h">
						{m.core_digest_archive()}
					</h2>
					<ol className="core-arch">
						{edition.archive.map((link) => (
							<li key={link.date}>
								<AppLink
									href={digestHref(link.date)}
									className="core-arch__item"
									aria-current={link.date === edition.date ? "page" : undefined}
								>
									<span className="core-arch__date">
										{date(link.date, "weekday")} {date(link.date, "day")}
									</span>
									<span className="core-arch__headline">{link.headline}</span>
								</AppLink>
							</li>
						))}
					</ol>
				</aside>
			</div>
		</div>
	);
}
