import type { UsersView } from "../../model";
import { sampleKeys, sampleNow, sampleUsers } from "./admin-sample";
import { auditView } from "./overview-fixture";

/** The thirty sample accounts, seen by the second sample admin (the account that is signed in). */
export function usersFixture(): UsersView {
	const audit = auditView();
	return {
		kind: "users",
		now: sampleNow,
		meId: "u-02",
		users: sampleUsers.map((u) => {
			const owned = sampleKeys.filter((k) => k.owner === u.id);
			return {
				id: u.id,
				name: u.name,
				handle: u.handle,
				email: u.email,
				role: u.role,
				provider: u.provider,
				joined: u.joined,
				status: u.status,
				lastSeen: u.lastSeen,
				initials: u.initials,
				keys: {
					total: owned.length,
					active: owned.filter((k) => k.status === "active").length,
				},
				history: audit
					.filter((e) => e.target === u.id || e.actor?.id === u.id)
					.slice(0, 5),
			};
		}),
	};
}
