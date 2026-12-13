import { AppLink } from "#/app/app-link";
import { Icon } from "#/components/icon/icon";
import { Badge } from "#/components/ui/display/badge";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { compact } from "#/lib/format";

/** The address of a repository's page. */
export const repoHref = (id: string) => `/repos/${id}`;

/** The repository's name as a link to its page. */
export function RepoLink({
	id,
	className,
}: {
	id: string;
	className?: string;
}) {
	return (
		<AppLink
			href={repoHref(id)}
			className={cn("acc-repo-link t-repo", className)}
			title={id}
		>
			{id}
		</AppLink>
	);
}

/** A repository's language: a neutral badge, since colour is kept for change. */
export function LangBadge({ language }: { language: string }) {
	return (
		<Badge tone={0} dot>
			{language}
		</Badge>
	);
}

/** A repository's star count, compact, with the word for screen readers. */
export function Stars({ count }: { count: number }) {
	return (
		<span className="acc-stars t-num">
			<Icon name="star" size={13} />
			{compact(count)}
			<span className="sr-only"> {m.account_stars_word()}</span>
		</span>
	);
}
