import type { AuditView } from "../../model";
import { sampleAudit, sampleNow } from "./admin-sample";
import { actorOf } from "./overview-fixture";

// The sample events carry no stored before and after, so each action gets the pair that action
// would leave behind.
const diffs: Record<
	string,
	[Record<string, unknown>, Record<string, unknown>]
> = {
	"source.approve": [{ status: "pending" }, { status: "approved" }],
	"source.reject": [{ status: "pending" }, { status: "rejected" }],
	"source.pause": [{ status: "approved" }, { status: "disabled" }],
	"source.retry": [
		{ status: "failing" },
		{ status: "failing", retryQueued: true },
	],
	"item.hide": [{ state: "open" }, { state: "hidden" }],
	"item.restore": [{ state: "hidden" }, { state: "open" }],
	"digest.publish": [{ status: "scheduled" }, { status: "published" }],
	"digest.edit": [{ stories: 11 }, { stories: 12 }],
	"user.suspend": [{ status: "active" }, { status: "suspended" }],
	"user.unsuspend": [{ status: "suspended" }, { status: "active" }],
	"role.grant": [{ role: "member" }, { role: "admin" }],
	"role.revoke": [{ role: "admin" }, { role: "member" }],
	"key.revoke": [{ status: "active" }, { status: "revoked" }],
	"repo.flag": [{ flagged: false }, { flagged: true }],
};

/** The twenty-five sample events, newest first. */
export function auditFixture(target: string | null = null): AuditView {
	return {
		kind: "audit",
		now: sampleNow,
		target,
		entries: sampleAudit.map((e) => {
			const pair =
				e.action === "settings.update"
					? e.target === "ranking.minStars"
						? ([{ value: 50 }, { value: 100 }] as const)
						: ([{ value: ["en"] }, { value: ["vi", "en"] }] as const)
					: diffs[e.action];
			return {
				id: e.id,
				at: e.at,
				actor: actorOf(e.actorId),
				action: e.action,
				target: e.target,
				result: e.result,
				ip: e.ip,
				reason: null,
				before: pair ? { ...pair[0] } : null,
				after: pair ? { ...pair[1] } : null,
			};
		}),
	};
}
