import { useLocation, useRouter } from "@tanstack/react-router";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { CodeBlock } from "#/components/ui/display/code-block";
import { Banner } from "#/components/ui/feedback/banner";
import { useCopy } from "#/components/ui/feedback/copy";
import { m } from "#/i18n/paraglide/messages.js";
import { date, number } from "#/lib/format";
import { AppLink } from "../app-link";
import { useNow } from "../clock";
import { SystemPage, useHomeHref } from "./system-page";

/** A short code the visitor can quote to support, when the error carries one. */
export function supportCode(error: unknown): string | null {
	if (typeof error !== "object" || error === null) return null;
	const { code, digest } = error as { code?: unknown; digest?: unknown };
	for (const candidate of [code, digest]) {
		if (typeof candidate === "string" && candidate) return candidate;
	}
	return null;
}

function messageOf(error: unknown): string {
	if (error instanceof Error) return error.message || m.common_sx_err_unknown();
	return typeof error === "string" && error ? error : m.common_sx_err_unknown();
}

function detailsOf(error: unknown): string {
	if (error instanceof Error) return error.stack ?? error.message;
	return typeof error === "string" ? error : "";
}

// How many times Try again was pressed for each address, so a repeat failure says so.
const retries = new Map<string, number>();

/** The content of the error page. */
export function ErrorContent({
	error,
	pathname,
	reset,
	embedded = false,
}: {
	error?: unknown;
	pathname: string;
	reset?: () => void;
	embedded?: boolean;
}) {
	const router = useRouter();
	const home = useHomeHref();
	const copy = useCopy();
	const now = useNow();
	const message = messageOf(error);
	const detail = detailsOf(error);
	const code = supportCode(error);
	const tries = retries.get(pathname) ?? 0;
	const snap = m.common_sx_err_snap({
		route: pathname,
		time: date(now, "time"),
	});

	return (
		<SystemPage
			kind="err"
			embedded={embedded}
			title={m.common_sx_err_h1()}
			text={m.common_sx_err_text({ route: pathname })}
			actions={
				<>
					<Button
						variant="primary"
						iconStart="refresh"
						onClick={() => {
							retries.set(pathname, tries + 1);
							reset?.();
							void router.invalidate();
						}}
					>
						{m.common_sys_retry()}
					</Button>
					<Button
						variant="secondary"
						iconStart="home"
						render={<AppLink href={home} />}
					>
						{m.common_sys_go_home()}
					</Button>
					{detail ? (
						<Button
							variant="ghost"
							iconStart="copy"
							onClick={() => void copy(detail)}
						>
							{m.common_sx_err_copy()}
						</Button>
					) : null}
				</>
			}
			extra={
				<>
					{code ? (
						<p className="t-caption">{m.common_sx_err_support({ code })}</p>
					) : null}
					{tries ? (
						<Banner
							tone="warn"
							text={m.common_sx_err_again({ n: number(tries + 1) })}
						/>
					) : null}
					{detail ? (
						<details className="sx-details">
							<summary>
								<Icon name="chevron-right" size={16} />
								<span>{m.common_sx_err_details()}</span>
							</summary>
							<CodeBlock code={detail} label={m.common_sx_err_details()} />
						</details>
					) : null}
				</>
			}
			art={
				<figure
					className="sx-figure sx-broken"
					role="img"
					aria-label={`${snap}. ${message}`}
				>
					<figcaption className="sx-figure__head" aria-hidden="true">
						{/* The time is the browser's own, so it can differ from the server's by the time the page hydrates; React then keeps the served text instead of rebuilding the page. */}
						<span suppressHydrationWarning>{snap}</span>
						<span className="sx-broken__status">
							<Icon name="x-circle" size={14} />
							{m.common_sx_err_status()}
						</span>
					</figcaption>
					<div className="sx-broken__frame" aria-hidden="true">
						<span className="sx-broken__line" />
						<span className="sx-broken__line" />
						<span className="sx-broken__line sx-broken__line--short" />
						<code className="sx-broken__msg">{message}</code>
					</div>
				</figure>
			}
		/>
	);
}

/** The error page: a screen failed to render or load. Try again loads the route again. */
export function ErrorScreen(props: { error?: unknown; reset?: () => void }) {
	const location = useLocation();
	return <ErrorContent {...props} pathname={location.pathname} />;
}
