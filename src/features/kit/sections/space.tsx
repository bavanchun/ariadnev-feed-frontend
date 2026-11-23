import { getRouteApi } from "@tanstack/react-router";
import { type CSSProperties, type PointerEvent, useRef } from "react";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";
import { useMotionReduced } from "../use-token";

const stackGap = (gap: string) => ({ "--gap": gap }) as CSSProperties;

const spacing = [
	[1, 4],
	[2, 8],
	[3, 12],
	[4, 16],
	[5, 20],
	[6, 24],
	[7, 32],
	[8, 40],
	[9, 48],
	[10, 64],
	[11, 80],
	[12, 96],
] as const;

/** Marks that read only at the size they are used for are drawn small. */
const tinyRadii = ["hair", "mark", "xs", "check"] as const;
const radii = [...tinyRadii, "sm", "md", "lg", "xl", "2xl", "full"] as const;

const tiers = [
	{ name: "bg", label: m.kit_space_tier_bg },
	{ name: "surface-1", label: m.kit_space_tier_surface_1 },
	{ name: "surface-2", label: m.kit_space_tier_surface_2 },
	{ name: "surface-3", label: m.kit_space_tier_surface_3 },
	{ name: "surface-4", label: m.kit_space_tier_surface_4 },
];

const shadows = [
	{ level: 1, label: m.kit_space_shadow_1 },
	{ level: 2, label: m.kit_space_shadow_2 },
	{ level: 3, label: m.kit_space_shadow_3 },
	{ level: 4, label: m.kit_space_shadow_4 },
];

const kitRoute = getRouteApi("/_app/kit");

function RadiusValue({ name }: { name: string }) {
	const { radii } = kitRoute.useLoaderData();
	return <span className="t-num t-caption">{radii[name]}</span>;
}

/** The soft light of a hero area: it follows the pointer unless motion is reduced. */
function HeroLightPanel() {
	const reduced = useMotionReduced();
	const frame = useRef(0);
	const onMove = (event: PointerEvent<HTMLDivElement>) => {
		if (reduced || frame.current) return;
		const element = event.currentTarget;
		const { clientX, clientY } = event;
		frame.current = requestAnimationFrame(() => {
			frame.current = 0;
			const box = element.getBoundingClientRect();
			element.style.setProperty(
				"--mx",
				`${(((clientX - box.left) / box.width) * 100).toFixed(1)}%`,
			);
			element.style.setProperty(
				"--my",
				`${(((clientY - box.top) / box.height) * 100).toFixed(1)}%`,
			);
		});
	};
	return (
		<div className={cn("kit-light hero-light")} onPointerMove={onMove}>
			<h3 className="t-h3">{m.kit_space_light_title()}</h3>
			<p className="t-secondary kit-measure">{m.kit_space_light_text()}</p>
		</div>
	);
}

function Space() {
	return (
		<div className="ks-stack" style={stackGap("var(--sp-7)")}>
			<KitSub title={m.kit_space_spacing_title()}>
				<div className="kit-space">
					{spacing.map(([step, px]) => (
						<div key={step} className="kit-space__row">
							<code>{`--sp-${step}`}</code>
							<span className="t-num t-caption">{`${px}px`}</span>
							<span
								className="kit-space__bar"
								style={{ width: `var(--sp-${step})` }}
							/>
						</div>
					))}
				</div>
			</KitSub>
			<KitSub
				title={m.kit_space_radius_title()}
				note={m.kit_space_radius_note()}
			>
				<div className="kit-radii">
					{radii.map((radius) => (
						<div key={radius} className="kit-radius">
							<span
								className={cn(
									"kit-radius__box",
									(tinyRadii as readonly string[]).includes(radius) &&
										"kit-radius__box--tiny",
								)}
								style={{ borderRadius: `var(--r-${radius})` }}
							/>
							<code>{`--r-${radius}`}</code>
							<RadiusValue name={radius} />
						</div>
					))}
				</div>
			</KitSub>
			<KitSub title={m.kit_space_tiers_title()} note={m.kit_space_tiers_note()}>
				<div className="kit-tiers">
					{tiers.map(({ name, label }) => (
						<div
							key={name}
							className="kit-tier"
							style={{ background: `var(--${name})` }}
						>
							<code>{`--${name}`}</code>
							<span className="t-caption">{label()}</span>
						</div>
					))}
				</div>
			</KitSub>
			<KitSub
				title={m.kit_space_shadow_title()}
				note={m.kit_space_shadow_note()}
			>
				<div className="kit-shadows">
					{shadows.map(({ level, label }) => (
						<div
							key={level}
							className="kit-shadow"
							style={{ boxShadow: `var(--shadow-${level})` }}
						>
							<code>{`--shadow-${level}`}</code>
							<span className="t-caption">{label()}</span>
						</div>
					))}
				</div>
			</KitSub>
			<KitSub title={m.kit_space_light_sub()} note={m.kit_space_light_note()}>
				<HeroLightPanel />
			</KitSub>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "space",
	order: 40,
	titleKey: m.kit_space_title,
	descKey: m.kit_space_desc,
	Section: Space,
};
