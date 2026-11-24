import type {
	ModerationItemView,
	ModerationReason,
	ModerationView,
} from "../../model";
import { sampleModeration, sampleNow, sampleUsers } from "./admin-sample";
import { minutesAgo } from "./overview-fixture";

// The names of the kinds of source, as the sample shows them.
const originNames: Record<string, string> = {
	hn: "Hacker News",
	rss: "RSS",
	release: "GitHub Releases",
	devto: "dev.to",
	github: "GitHub",
};

// The two feed items a sample duplicate repeats, and when each was published.
const originals: Record<string, ModerationItemView["original"]> = {
	"mod-01": {
		title:
			"Running a 70B model on a single consumer GPU with 2-bit quantisation",
		lang: "en",
		sourceKind: "hn",
		origin: "Hacker News",
		at: minutesAgo(18),
		excerpt:
			"We benchmarked accuracy loss across five tasks and found the drop smaller than expected below 3 bits.",
		href: "/feed?item=n1",
	},
	"mod-10": {
		title:
			"Outbox pattern trong .NET 10: tránh mất sự kiện khi RabbitMQ chập chờn",
		lang: "vi",
		sourceKind: "rss",
		origin: "Viblo",
		at: minutesAgo(42),
		excerpt:
			"Bài viết đi qua cách lưu sự kiện cùng giao dịch, worker gửi lại và cách đảm bảo idempotent ở phía nhận.",
		href: "/feed?item=n2",
	},
};

const duplicateNote = (minutes: number) =>
	`Đăng lại bài đã có trong luồng tin, ${minutes} phút sau bản gốc, từ một địa chỉ khác.`;

/** The ten sample items waiting for a decision. */
export function moderationFixture(): ModerationView {
	return {
		kind: "moderation",
		now: sampleNow,
		items: sampleModeration.map((item): ModerationItemView => {
			const flagger =
				item.flaggedBy === "system"
					? null
					: (sampleUsers.find((u) => u.id === item.flaggedBy)?.name ?? null);
			return {
				id: item.id,
				kind: item.kind,
				state: "open",
				reason: item.reason as ModerationReason,
				hideReason: item.reason as ModerationReason,
				lang: item.lang,
				sourceKind: item.source,
				origin: originNames[item.source] ?? item.source,
				flaggedBy: flagger,
				flaggedAt: item.flaggedAt,
				resolvedAt: null,
				title: item.title,
				excerpt: item.id === "mod-10" ? duplicateNote(17) : item.excerpt,
				original: originals[item.id] ?? null,
			};
		}),
	};
}
