/**
 * Documentation for /kit: the personalisation terms, the consent history and the account figures
 * the approved design shows its member, reproduced so the screen can be compared with it. The
 * terms are given in both languages, as the backend would send them in the member's. Product code
 * never imports this file.
 */
import { getLocale } from "#/i18n/paraglide/runtime.js";
import type { ConsentTerms, PrivacyView } from "../../model";

const terms: Record<"vi" | "en", ConsentTerms> = {
	vi: {
		version: "2026-09",
		purposes: [
			{
				id: "home-order",
				label: "Sắp xếp các ô trên trang chủ của bạn",
				detail:
					"Ô bạn mở nhiều được đưa lên trước. Chỉ áp dụng cho trang chủ của riêng bạn.",
			},
			{
				id: "digest-selection",
				label: "Chọn tin cho bản tin hằng ngày của bạn",
				detail:
					"Bản tin gửi cho bạn ưu tiên chủ đề bạn hay đọc. Bản tin công khai không đổi.",
			},
		],
		dataCollected: [
			{
				id: "opened-items",
				label: "Tin và repo bạn mở, kèm thời điểm mở",
			},
		],
		notAffected: [
			{
				id: "public-rankings",
				label: "Bảng xếp hạng công khai luôn theo điểm",
			},
			{
				id: "default-feed",
				label: "Thứ tự mặc định của feed tin",
			},
			{
				id: "public-digest",
				label: "Bản tin công khai",
			},
		],
		choicesKept: [
			{
				id: "topic-preferences",
				label: "Chủ đề, ngôn ngữ và nguồn bạn chọn",
			},
			{
				id: "saved-repos",
				label: "Repo bạn lưu và bộ sưu tập",
			},
		],
		choicesNote:
			"Những lựa chọn này luôn được lưu và luôn có tác dụng, dù bạn đồng ý hay không. Chúng không bao giờ được dùng để học hành vi.",
		withoutConsent:
			"Không đồng ý: trang chủ và bản tin chỉ theo những gì bạn tự chọn. Không ghi lại bạn mở gì.",
		withConsent:
			"Đồng ý: ghi thêm tin và repo bạn mở để sắp xếp trang chủ và chọn tin cho bản tin của bạn.",
		withdraw:
			"Rút lại bất cứ lúc nào trong Tài khoản > Quyền riêng tư. Các lượt mở tin và repo đã ghi bị xoá ngay khi rút; lựa chọn của bạn vẫn giữ nguyên.",
	},
	en: {
		version: "2026-09",
		purposes: [
			{
				id: "home-order",
				label: "Order the tiles on your home",
				detail: "Tiles you open most move up. Applies only to your own home.",
			},
			{
				id: "digest-selection",
				label: "Pick stories for your daily digest",
				detail:
					"The digest sent to you favours topics you read. The public digest does not change.",
			},
		],
		dataCollected: [
			{
				id: "opened-items",
				label: "Stories and repositories you open, with the time",
			},
		],
		notAffected: [
			{
				id: "public-rankings",
				label: "Public rankings are always ranked by score",
			},
			{
				id: "default-feed",
				label: "The default feed order",
			},
			{
				id: "public-digest",
				label: "The public digest",
			},
		],
		choicesKept: [
			{
				id: "topic-preferences",
				label: "Topics, languages and sources you choose",
			},
			{
				id: "saved-repos",
				label: "Repositories you save and your collections",
			},
		],
		choicesNote:
			"These choices are always stored and always applied, whether or not you agree. They are never used to learn behaviour.",
		withoutConsent:
			"Without consent: your home and digest follow only what you chose yourself. Nothing you open is recorded.",
		withConsent:
			"With consent: we also record the stories and repositories you open to order your home and pick your digest stories.",
		withdraw:
			"Withdraw any time in Account > Privacy. The recorded opens of stories and repositories are deleted as soon as you withdraw; your own choices stay as they are.",
	},
};

const archivedPurposes: Record<"vi" | "en", string[]> = {
	vi: [
		"Sắp xếp repo trên trang chủ theo mức quan tâm của bạn",
		"Chọn tin cho bản tin gửi bạn",
	],
	en: [
		"Order repositories on your home by your interests",
		"Pick stories for the digest sent to you",
	],
};

/** The privacy screen's sample, in the language the page is drawn in. */
export function samplePrivacy(): PrivacyView {
	const locale = getLocale() === "en" ? "en" : "vi";
	const current = terms[locale];
	const all = current.purposes.map((item) => item.label);
	return {
		handle: "minhanh",
		terms: current,
		consent: {
			granted: true,
			version: "2026-09",
			at: "2026-09-18T08:30:00+07:00",
		},
		history: [
			{
				action: "granted",
				version: "2026-04",
				at: "2026-03-18T08:30:00+07:00",
				purposes: archivedPurposes[locale],
				receipt: null,
			},
			{
				action: "withdrawn",
				version: "2026-04",
				at: "2026-07-26T08:30:00+07:00",
				purposes: archivedPurposes[locale],
				receipt: {
					id: "DR-20260726-K7Q2",
					at: "2026-07-26T08:30:00+07:00",
					version: "2026-04",
					opened: 846,
					purposes: archivedPurposes[locale],
					kept: current.choicesKept.map((item) => item.label),
				},
			},
			{
				action: "granted",
				version: "2026-09",
				at: "2026-09-18T08:30:00+07:00",
				purposes: all,
				receipt: null,
			},
		],
		openedRecorded: 1284,
		choiceSummaries: {
			"topic-preferences":
				locale === "en"
					? "3 topics, 2 languages, 3 sources"
					: "3 chủ đề, 2 ngôn ngữ, 3 nguồn",
			"saved-repos":
				locale === "en"
					? "7 saved repositories, 4 collections"
					: "7 repo đã lưu, 4 bộ sưu tập",
		},
		holdings: { saved: 7, collections: 4, activeKeys: 3, aiKeys: 3 },
	};
}
