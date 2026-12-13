import type { SourcesView, TopicKey } from "../../model";
import { sampleSources, sampleUsers } from "./admin-sample";
import { minutesAgo } from "./overview-fixture";

// Sample licence notes and fetch histories for the sample sources (labelled sample data, like
// everything in this folder).
const licences: Record<string, string> = {
	"src-viblo":
		"Điều khoản cho phép trích tiêu đề và đoạn mở đầu, kèm liên kết gốc. Kiểm tra 02/2026.",
	"src-tapchi":
		"Tác giả đồng ý qua email cho trích đoạn ngắn và ảnh xem trước. Kiểm tra 03/2026.",
	"src-devopsvn":
		"Giấy phép CC BY 4.0 trên trang giới thiệu. Kiểm tra 04/2026.",
	"src-gocdotnet":
		"Điều khoản cho phép trích tiêu đề và liên kết. Kiểm tra 05/2026.",
	"src-systems":
		"Terms allow headline and summary syndication with a link back. Checked 06/2026.",
	"src-fenotes":
		"Author permits excerpts up to 300 characters with attribution. Checked 06/2026.",
	"src-cnj": "Published under CC BY 4.0. Checked 07/2026.",
	"src-dataeng":
		"Terms allow titles and links only, no images. Checked 07/2026.",
	"src-secbulletin":
		"Feed licence permits redistribution of summaries. Checked 08/2026.",
};

const failures: Record<
	string,
	{ firstMin: number; lastMin: number; nextMin: number; response: string }
> = {
	"src-gocdotnet": {
		firstMin: 520,
		lastMin: 7,
		nextMin: -23,
		response:
			"HTTP/1.1 503 Service Unavailable\nRetry-After: 1800\nContent-Type: text/html; charset=utf-8\n\n<html><head><title>503 Service Temporarily Unavailable</title></head>",
	},
	"src-dataeng": {
		firstMin: 1780,
		lastMin: 18,
		nextMin: -42,
		response:
			'HTTP/1.1 200 OK\nContent-Type: application/rss+xml\n\nline 214: <title>Kafka & Flink: Q&A with the maintainers</title>\nerror: unescaped "&" in element text',
	},
};

export const restrictedPlatforms = ["Reddit", "Product Hunt", "Lobsters"];

/** The twelve sample RSS sources: eight healthy or pending, two failing, none disabled. */
export function sourcesFixture(): SourcesView {
	return {
		kind: "sources",
		now: "2026-11-23T08:30:00+07:00",
		restricted: restrictedPlatforms,
		sources: sampleSources.map((s) => {
			const f = failures[s.id];
			const proposer =
				s.status === "pending"
					? (sampleUsers.find((u) => u.id === s.addedBy)?.name ?? null)
					: null;
			return {
				id: s.id,
				name: s.name,
				url: s.url,
				lang: s.lang,
				status: s.status,
				topic: s.topic as TopicKey,
				lastAttempt: f ? minutesAgo(f.lastMin) : s.lastFetch,
				lastSuccess: s.lastFetch,
				itemsPerDay: s.itemsPerDay,
				failures: s.failures,
				error: s.lastError ?? null,
				licence: licences[s.id] ?? "",
				proposedBy: proposer,
				failure: f
					? {
							firstFailedAt: minutesAgo(f.firstMin),
							nextRetryAt: minutesAgo(f.nextMin),
							response: f.response,
						}
					: null,
			};
		}),
	};
}
