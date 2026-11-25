/**
 * Documentation for /kit: the feed filters, the digest settings and the notification channels
 * the approved design shows its member, reproduced so the screen can be compared with it. The
 * sentence about the next digest is given in both languages, as the backend would write it in
 * the member's. Product code never imports this file.
 */
import { getLocale } from "#/i18n/paraglide/runtime.js";
import type { PreferencesExtrasView } from "../../model";

const nextDigest = {
	vi: "Thứ Ba, 24 tháng 11, 07:00",
	en: "Tuesday, November 24 at 07:00",
} as const;

export function samplePreferences(): PreferencesExtrasView {
	return {
		feed: {
			topics: ["ai", "dotnet", "frontend"],
			languages: ["vi", "en"],
			sources: ["hn", "rss", "release"],
		},
		digest: {
			enabled: true,
			email: "minhanh@example.vn",
			time: "07:00",
			zone: "Asia/Saigon",
			times: [
				"05:00",
				"05:30",
				"06:00",
				"06:30",
				"07:00",
				"07:30",
				"08:00",
				"08:30",
				"09:00",
				"10:00",
				"12:00",
				"17:00",
				"20:00",
			],
			zones: [
				{ id: "Asia/Saigon", offset: "UTC+7" },
				{ id: "Asia/Bangkok", offset: "UTC+7" },
				{ id: "Asia/Singapore", offset: "UTC+8" },
				{ id: "Asia/Tokyo", offset: "UTC+9" },
				{ id: "Europe/Berlin", offset: "UTC+1" },
				{ id: "Europe/London", offset: "UTC" },
				{ id: "America/New_York", offset: "UTC-5" },
				{ id: "America/Los_Angeles", offset: "UTC-8" },
				{ id: "UTC", offset: "UTC" },
			],
			next: nextDigest[getLocale() === "en" ? "en" : "vi"],
		},
		categories: {
			rank: { app: true, email: false },
			release: { app: true, email: true },
			digest: { app: true, email: true },
			key: { app: true, email: true },
			security: { app: true, email: true },
			system: { app: true, email: false },
		},
	};
}
