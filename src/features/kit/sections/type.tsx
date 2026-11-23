import type { CSSProperties } from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { getLocale } from "#/i18n/paraglide/runtime.js";
import type { KitSection } from "../registry";

const stackGap = (gap: string) => ({ "--gap": gap }) as CSSProperties;

/** Each role as a class the type utilities provide, with the size and leading it resolves to. */
const roles: {
	role: string;
	size: string;
	px: number;
	leading: string;
	vi: () => string;
	en: () => string;
}[] = [
	{
		role: "t-display",
		size: "--fs-5xl",
		px: 48,
		leading: "1.2",
		vi: m.kit_type_vi_short,
		en: m.kit_type_en_short,
	},
	{
		role: "t-h1",
		size: "--fs-3xl",
		px: 30,
		leading: "1.3",
		vi: m.kit_type_vi_h1,
		en: m.kit_type_en_h1,
	},
	{
		role: "t-h2",
		size: "--fs-2xl",
		px: 24,
		leading: "1.3",
		vi: m.kit_type_vi_h2,
		en: m.kit_type_en_h2,
	},
	{
		role: "t-h3",
		size: "--fs-xl",
		px: 20,
		leading: "1.3",
		vi: m.kit_type_vi_h3,
		en: m.kit_type_en_h3,
	},
	{
		role: "t-h4",
		size: "--fs-lg",
		px: 17,
		leading: "1.4",
		vi: m.kit_type_vi_h3,
		en: m.kit_type_en_h3,
	},
	{
		role: "t-lead",
		size: "--fs-lg",
		px: 17,
		leading: "1.6",
		vi: m.kit_type_vi_long,
		en: m.kit_type_en_long,
	},
	{
		role: "t-body",
		size: "--fs-base",
		px: 15,
		leading: "1.6",
		vi: m.kit_type_vi_long,
		en: m.kit_type_en_long,
	},
	{
		role: "t-ui",
		size: "--fs-md",
		px: 14,
		leading: "1.45",
		vi: m.kit_type_vi_long,
		en: m.kit_type_en_long,
	},
	{
		role: "t-sm",
		size: "--fs-sm",
		px: 13,
		leading: "1.45",
		vi: m.kit_type_vi_long,
		en: m.kit_type_en_long,
	},
	{
		role: "t-caption",
		size: "--fs-xs",
		px: 12,
		leading: "1.4",
		vi: m.kit_type_vi_long,
		en: m.kit_type_en_long,
	},
	{
		role: "t-num",
		size: "--fs-md",
		px: 14,
		leading: "1.45",
		vi: () => "38.412 repo · +903 · 2,35%",
		en: () => "38,412 repos · +903 · 2.35%",
	},
	{
		role: "t-repo",
		size: "--fs-md",
		px: 14,
		leading: "1.45",
		vi: () => "astral-sh/uv · dotnet/aspire",
		en: () => "astral-sh/uv · dotnet/aspire",
	},
];

function Type() {
	return (
		<div className="ks-stack" style={stackGap("var(--sp-6)")}>
			<div className="kit-families">
				<div
					className="ks-card ks-card--pad ks-stack"
					style={stackGap("var(--sp-2)")}
				>
					<span className="t-caption">--font-sans</span>
					<span className="kit-family-sample">Plus Jakarta Sans</span>
					<span className="t-secondary" lang="vi">
						Ắ Ặ Ẩ Ễ Ộ Ở Ữ Ỹ đ ơ ư · 400 500 600 700 800
					</span>
				</div>
				<div
					className="ks-card ks-card--pad ks-stack"
					style={stackGap("var(--sp-2)")}
				>
					<span className="t-caption">--font-mono</span>
					<span className="kit-family-sample t-repo">JetBrains Mono</span>
					<span className="t-secondary t-num">0123456789 +−% · avf_3kQ9</span>
				</div>
				<div
					className="ks-card ks-card--pad ks-stack"
					style={stackGap("var(--sp-2)")}
				>
					<span className="t-caption">--font-display</span>
					<span className="kit-family-sample kit-family-sample--display">
						Big Shoulders
					</span>
					<span className="kit-display-sample" lang={getLocale()}>
						{m.kit_type_display_sample()}
					</span>
					<span className="t-sm t-secondary">{m.kit_type_display_use()}</span>
				</div>
			</div>
			<div className="kit-type">
				{roles.map(({ role, size, px, leading, vi, en }) => (
					<div key={role} className="kit-type__row">
						<div className="kit-type__meta">
							<code>{`.${role}`}</code>
							<span className="t-caption t-num">{`${size} · ${px}px / ${leading}`}</span>
						</div>
						<p className={`${role} kit-type__sample`} lang="vi">
							{vi()}
						</p>
						<p className={`${role} kit-type__sample`} lang="en">
							{en()}
						</p>
					</div>
				))}
			</div>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "type",
	order: 30,
	titleKey: m.kit_type_title,
	descKey: m.kit_type_desc,
	Section: Type,
};
