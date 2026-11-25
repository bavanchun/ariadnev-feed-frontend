import type { ApiView } from "../../model";
import { sampleEndpoints, sampleKeys, sampleNow } from "./admin-sample";
import { actorOf } from "./overview-fixture";

/** Seven sample keys, three over 90% of their daily limit, and the five busiest endpoints. */
export function apiFixture(): ApiView {
	return {
		kind: "api",
		now: sampleNow,
		keys: sampleKeys.map((k) => ({
			id: k.id,
			name: k.name,
			masked: k.masked,
			owner: actorOf(k.owner),
			status: k.status,
			limitPerDay: k.limitPerDay,
			used24h: k.used24h,
			usage30d: k.usage30d,
		})),
		endpoints: sampleEndpoints,
	};
}
