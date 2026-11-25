import type { DigestStoryView, DigestsView } from "../../model";
import { sampleDigests, sampleNews, sampleNow } from "./admin-sample";
import { loc, minutesAgo } from "./overview-fixture";

const originNames: Record<string, string> = {
	hn: "Hacker News",
	rss: "RSS",
	release: "GitHub Releases",
	devto: "dev.to",
};

const story = (id: string): DigestStoryView | null => {
	const n = sampleNews.find((x) => x.id === id);
	return n
		? {
				id: n.id,
				title: n.title,
				lang: n.lang,
				origin: n.feed ?? originNames[n.source] ?? n.source,
				pinned: false,
			}
		: null;
};

const picked = ["n1", "n3", "n5", "n8", "n2", "n11", "n7", "n6"];

/** The draft of the 24 November issue with eight stories, and the seven issues already out. */
export function digestsFixture(): DigestsView {
	const stories = picked.map(story).filter((s): s is DigestStoryView => !!s);
	return {
		kind: "digests",
		now: sampleNow,
		publishedToday: { day: "2026-11-23", at: minutesAgo(27) },
		issue: {
			day: "2026-11-24",
			status: "draft",
			time: "07:00",
			scheduledAt: null,
			publishedAt: null,
			stories,
			note: {
				vi: "Sáng nay có hai tin đáng đọc kỹ: mô hình 70B chạy trên một GPU phổ thông, và uv 0.9 chia sẻ lockfile giữa các nền tảng. Cuối bản tin là vụ tấn công chuỗi cung ứng ẩn trong test fixture suốt tám tháng.",
				en: "",
			},
		},
		available: sampleNews
			.filter((n) => !picked.includes(n.id))
			.map((n) => story(n.id))
			.filter((s): s is DigestStoryView => !!s),
		past: sampleDigests.map((d) => ({
			date: d.date,
			headline: loc(d.headline),
			headlineLang: null,
			stories: d.stories,
			repos: d.repos,
			releases: d.releases,
		})),
	};
}
