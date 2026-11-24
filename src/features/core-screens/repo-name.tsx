import "./core.css";

/** A repository name in the mono face: the owner dimmed, the name in full colour. */
export function RepoName({ id }: { id: string }) {
	const [owner = "", name = ""] = id.split("/");
	return (
		<span className="core-rname">
			<span className="core-rname__owner">{owner}/</span>
			<span className="core-rname__repo">{name}</span>
		</span>
	);
}

/** The address of a repository's screen. */
export const repoHref = (id: string) => `/repos/${id}`;
