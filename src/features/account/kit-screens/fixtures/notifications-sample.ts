/**
 * Documentation for /kit: the eight notifications the approved design shows its member,
 * reproduced so the screen can be compared with it. Product code never imports this file.
 */
import { kitAnchorTime } from "#/app/clock";
import type { NotificationsView } from "../../model";

const minutesAgo = (minutes: number) =>
	new Date(kitAnchorTime.getTime() - minutes * 60_000).toISOString();

export const sampleNotifications: NotificationsView = {
	items: [
		{
			id: "nt-1",
			type: "rank",
			read: false,
			at: minutesAgo(9),
			href: "/repos/ollama/ollama",
			title: "ollama/ollama vào top 3 tuần này",
			body: "+903 star trong 24 giờ qua.",
		},
		{
			id: "nt-2",
			type: "release",
			read: false,
			at: minutesAgo(65),
			href: "/repos/astral-sh/uv",
			title: "astral-sh/uv phát hành 0.9.0",
			body: "Repo này nằm trong danh sách đã lưu của bạn.",
		},
		{
			id: "nt-3",
			type: "digest",
			read: false,
			at: minutesAgo(90),
			href: "/digest",
			title: "Bản tin ngày 23/11 đã sẵn sàng",
			body: "12 tin, 5 repo nổi bật, 3 bản phát hành.",
		},
		{
			id: "nt-4",
			type: "key",
			read: false,
			at: minutesAgo(60 * 5),
			href: "/account/api-keys",
			title: "Khoá “Homelab dashboard” dùng 92% hạn mức ngày",
			body: "Hạn mức đặt lại lúc 07:00.",
		},
		{
			id: "nt-5",
			type: "rank",
			read: true,
			at: minutesAgo(60 * 20),
			href: "/repos/zed-industries/zed",
			title: "zed-industries/zed tăng 4 hạng",
			body: "Hiện đứng thứ 5 theo star trong tuần.",
		},
		{
			id: "nt-6",
			type: "security",
			read: true,
			at: minutesAgo(60 * 26),
			href: "/account/ai",
			title: "Khoá OpenAI của bạn bị từ chối",
			body: "Nhà cung cấp trả về 401. Hãy cập nhật khoá.",
		},
		{
			id: "nt-7",
			type: "release",
			read: true,
			at: minutesAgo(60 * 30),
			href: "/repos/dotnet/aspire",
			title: "dotnet/aspire phát hành 13.1.0",
			body: "Có tích hợp Valkey và dashboard Grafana.",
		},
		{
			id: "nt-8",
			type: "system",
			read: true,
			at: minutesAgo(60 * 24 * 3),
			href: "/account/privacy",
			title: "Điều khoản cá nhân hoá phiên bản 2026-09",
			body: "Bạn đã đồng ý phiên bản mới. Có thể rút lại bất cứ lúc nào.",
		},
	],
};
