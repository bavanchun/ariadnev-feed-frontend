import type { HomeTileId } from "../catalogue";
import type { HomeTileViews } from "../model";

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null;
const list = (value: unknown) => Array.isArray(value);

/** What each tile needs of its view model, checked at run time because a source hands back `unknown`. */
const guards: Record<HomeTileId, (view: Record<string, unknown>) => boolean> = {
	pulse: (view) => typeof view.starsGained === "number",
	"top-repos": (view) => list(view.day) && list(view.week) && list(view.month),
	rising: (view) => list(view.repos),
	"latest-news": (view) => list(view.items),
	releases: (view) =>
		list(view.items) &&
		(view.items as unknown[]).every(
			(item) => isRecord(item) && typeof item.version === "string",
		),
	languages: (view) => list(view.rows),
	digest: (view) => typeof view.headline === "string",
	vietnamese: (view) => list(view.items) && list(view.feeds),
	saved: (view) => list(view.repos),
	live: (view) => list(view.session) && list(view.movers),
};

/** True when `view` has what the tile draws; a source that returns something else is not shown. */
export function isTileView<Id extends HomeTileId>(
	id: Id,
	view: unknown,
): view is HomeTileViews[Id] {
	return isRecord(view) && guards[id](view);
}
