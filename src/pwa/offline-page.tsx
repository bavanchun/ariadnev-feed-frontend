import { useEffect, useState } from "react";
import { AppLink } from "#/app/app-link";
import { SystemPage, useHomeHref } from "#/app/system-screens/system-page";
import { Icon } from "#/components/icon/icon";
import { Button } from "#/components/ui/actions";
import { m } from "#/i18n/paraglide/messages.js";
import { parseTheme, setTheme, THEME_COOKIE } from "#/lib/theme";
import { retryTarget } from "./cache-rules";
import { type CachedDigest, readCachedDigests } from "./cached-digests";

function cookieValue(name: string): string | null {
	for (const part of document.cookie.split("; ")) {
		const [key, value] = part.split("=");
		if (key === name) return value ?? null;
	}
	return null;
}

/**
 * What a visitor sees when a page cannot be reached: the message, Retry, and the digest pages this
 * browser has saved. The page is stored once for everybody without cookies, so after it loads it
 * adopts this visitor's theme.
 */
export function OfflinePage({ to }: { to?: string }) {
	const home = useHomeHref();
	const [saved, setSaved] = useState<CachedDigest[]>([]);
	const target = retryTarget(to);

	useEffect(() => {
		setTheme(parseTheme(cookieValue(THEME_COOKIE)));
		void readCachedDigests().then(setSaved);
	}, []);

	return (
		<SystemPage
			kind="err"
			title={m.pwa_offline_h1()}
			text={m.pwa_offline_text()}
			actions={
				<>
					<Button
						variant="primary"
						iconStart="refresh"
						onClick={() => window.location.assign(target ?? home)}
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
				</>
			}
			extra={
				saved.length ? (
					<nav className="sx-suggest" aria-labelledby="pwa-saved-h">
						<h2 className="sx-suggest__h" id="pwa-saved-h">
							{m.pwa_offline_saved()}
						</h2>
						<ul>
							{saved.map((page) => (
								<li key={page.path}>
									<AppLink href={page.path}>
										<Icon name="arrow-right" size={16} />
										<span>{page.title}</span>
										<span className="sx-suggest__route">{page.path}</span>
									</AppLink>
								</li>
							))}
						</ul>
					</nav>
				) : null
			}
			art={
				<figure
					className="sx-figure sx-broken"
					role="img"
					aria-label={m.pwa_offline_status()}
				>
					<figcaption className="sx-figure__head" aria-hidden="true">
						<span className="sx-broken__status">
							<Icon name="x-circle" size={14} />
							{m.pwa_offline_status()}
						</span>
					</figcaption>
					<div className="sx-broken__frame" aria-hidden="true">
						<span className="sx-broken__line" />
						<span className="sx-broken__line" />
						<span className="sx-broken__line sx-broken__line--short" />
					</div>
				</figure>
			}
		/>
	);
}
