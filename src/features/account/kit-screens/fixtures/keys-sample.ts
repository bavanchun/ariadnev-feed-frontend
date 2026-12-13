/**
 * Documentation for /kit: the four API keys the approved design shows its member (one revoked),
 * reproduced so the screen can be compared with it. The secret is a placeholder for the one-time
 * reveal. Product code never imports this file.
 */
import type { ApiKey, ApiKeysView } from "../../model";

const keys: ApiKey[] = [
	{
		id: "key-01",
		name: "Raycast extension",
		masked:
			"avf_3kQ9\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20227Xa2",
		scopes: ["read:rankings", "read:repos"],
		status: "active",
		createdAt: "2026-09-14T08:30:00+07:00",
		lastUsedAt: "2026-11-23T08:26:00+07:00",
		expiresAt: null,
		revokedAt: null,
		limitPerDay: 5000,
		used24h: 1284,
		usage30d: [
			989, 964, 1217, 1174, 1283, 1102, 1305, 1140, 1348, 1293, 1363, 1579,
			1469, 1225, 1006, 1059, 897, 1083, 1110, 965, 880, 828, 622, 623, 821,
			1029, 1043, 834, 710, 706,
		],
	},
	{
		id: "key-02",
		name: "Morning digest script",
		masked:
			"avf_P0lm\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022c81e",
		scopes: ["read:digests", "read:news"],
		status: "active",
		createdAt: "2026-10-16T08:30:00+07:00",
		lastUsedAt: "2026-11-23T01:30:00+07:00",
		expiresAt: null,
		revokedAt: null,
		limitPerDay: 1000,
		used24h: 37,
		usage30d: [
			36, 38, 31, 24, 14, 17, 15, 20, 15, 9, 8, 0, 9, 2, 0, 3, 6, 4, 8, 13, 6,
			0, 6, 11, 15, 16, 7, 8, 0, 7,
		],
	},
	{
		id: "key-03",
		name: "Homelab dashboard",
		masked:
			"avf_Zz4c\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u20220b9d",
		scopes: ["read:rankings", "read:collections"],
		status: "active",
		createdAt: "2026-11-11T08:30:00+07:00",
		lastUsedAt: "2026-11-22T06:30:00+07:00",
		expiresAt: null,
		revokedAt: null,
		limitPerDay: 5000,
		used24h: 4620,
		usage30d: [
			2528, 2824, 2691, 3097, 2998, 2768, 3231, 3052, 3246, 3746, 3604, 3426,
			3578, 3446, 3226, 3504, 3216, 3652, 4031, 3946, 4388, 4069, 4112, 4599,
			4735, 4466, 4597, 4240, 4605, 4376,
		],
	},
	{
		id: "key-04",
		name: "Old laptop",
		masked:
			"avf_9QaL\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022e2f7",
		scopes: ["read:rankings"],
		status: "revoked",
		createdAt: "2026-06-16T08:30:00+07:00",
		lastUsedAt: "2026-09-26T08:30:00+07:00",
		expiresAt: null,
		revokedAt: "2026-09-26T08:30:00+07:00",
		limitPerDay: 5000,
		used24h: 0,
		usage30d: [
			0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
			0, 0, 0, 0, 0,
		],
	},
];

export const sampleKeys: ApiKeysView = {
	keys,
	scopes: [
		"read:rankings",
		"read:repos",
		"read:news",
		"read:digests",
		"read:collections",
	],
};

/** A placeholder for the key text a real request would return once. */
export const sampleSecret = "avf_SAMPLE0000000000000000000000000000";
