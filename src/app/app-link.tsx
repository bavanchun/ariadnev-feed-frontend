import { Link } from "@tanstack/react-router";
import type { ComponentPropsWithoutRef } from "react";

type LinkProps = ComponentPropsWithoutRef<typeof Link>;

export type AppLinkProps = Omit<
	LinkProps,
	"to" | "search" | "hash" | "params" | "href"
> & {
	/** A path with an optional query and hash, such as `/sign-in?return=%2Fhome`. */
	href: string;
};

/**
 * A router link that takes a plain path. The route tree only knows the routes that exist today,
 * while the manifest lists every product path; this keeps one link component for both, and a
 * path whose screen has not been built yet shows the 404 screen like any unknown address.
 *
 * The router marks a link active, with `aria-current="page"`, only on its exact address. Its
 * default also lights a link up on every address below it, so `/account` would stay current on
 * `/account/ai` beside the real tab. Callers decide which item is current from the manifest.
 */
export function AppLink({ href, ...props }: AppLinkProps) {
	const parsed = new URL(href, "https://link.invalid");
	const search = Object.fromEntries(parsed.searchParams);
	return (
		<Link
			activeOptions={{ exact: true }}
			{...props}
			to={parsed.pathname as "/"}
			search={(Object.keys(search).length ? search : undefined) as never}
			hash={parsed.hash ? parsed.hash.slice(1) : undefined}
		/>
	);
}
