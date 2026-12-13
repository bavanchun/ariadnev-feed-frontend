/**
 * Documentation for /kit: the sample member the approved design signs in, with the ways they sign
 * in and the devices they use, reproduced so the screen can be compared with it. Product code
 * never imports this file.
 */
import { kitAnchorTime } from "#/app/clock";
import type { AccountView } from "../../model";

const minutesAgo = (minutes: number) =>
	new Date(kitAnchorTime.getTime() - minutes * 60_000).toISOString();

/** The unread count the design shows on the notifications tab of every account screen. */
export const sampleUnread = 4;

export const sampleAccount: AccountView = {
	displayName: "Nguyễn Minh Anh",
	handle: "minhanh",
	email: "minhanh@example.vn",
	methods: [
		{ provider: "github", account: "@minhanh", since: "2026-03-14" },
		{ provider: "google" },
		{ provider: "email", account: "minhanh@example.vn", since: "2026-03-14" },
	],
	sessions: [
		{
			id: "s-1",
			browser: "Chrome",
			os: "macOS",
			device: "monitor",
			city: "TP. Hồ Chí Minh",
			ip: "203.0.113.24",
			lastSeenAt: minutesAgo(0),
			current: true,
		},
		{
			id: "s-2",
			browser: "Safari",
			os: "iOS",
			device: "smartphone",
			city: "TP. Hồ Chí Minh",
			ip: "203.0.113.57",
			lastSeenAt: minutesAgo(130),
			current: false,
		},
		{
			id: "s-3",
			browser: "Firefox",
			os: "Ubuntu",
			device: "monitor",
			city: "Đà Nẵng",
			ip: "203.0.113.91",
			lastSeenAt: minutesAgo(60 * 24 * 3),
			current: false,
		},
		{
			id: "s-4",
			browser: "AriadnevFeed PWA",
			os: "Android",
			device: "smartphone",
			city: "Hà Nội",
			ip: "203.0.113.130",
			lastSeenAt: minutesAgo(60 * 24 * 12),
			current: false,
		},
	],
};
