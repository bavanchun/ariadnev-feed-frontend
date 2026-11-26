import { useRef } from "react";
import { Icon } from "#/components/icon/icon";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import { m } from "#/i18n/paraglide/messages.js";
import type { KitSection } from "../registry";
import { Banner } from "../specimens/specimens";
import { durationMs, useMotionReduced } from "../use-token";

type Row = {
	duration: "--dur-1" | "--dur-2" | "--dur-3" | "--dur-4";
	ease: "--ease-out" | "--ease-in-out" | "--ease-spring";
	ms: number;
	note: (inputs: { ms: number }) => string;
};

const rows: Row[] = [
	{ duration: "--dur-1", ease: "--ease-out", ms: 120, note: m.kit_motion_d1 },
	{ duration: "--dur-2", ease: "--ease-out", ms: 200, note: m.kit_motion_d2 },
	{ duration: "--dur-3", ease: "--ease-out", ms: 320, note: m.kit_motion_d3 },
	{ duration: "--dur-4", ease: "--ease-out", ms: 520, note: m.kit_motion_d4 },
	{
		duration: "--dur-4",
		ease: "--ease-in-out",
		ms: 520,
		note: m.kit_motion_in_out,
	},
	{
		duration: "--dur-4",
		ease: "--ease-spring",
		ms: 520,
		note: m.kit_motion_spring,
	},
];

const token = (name: string) =>
	getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function Motion() {
	const reduced = useMotionReduced();
	const dots = useRef<(HTMLSpanElement | null)[]>([]);

	// Each dot runs the length of its track with the row's duration and easing; with reduced
	// motion it jumps to the end instead.
	const replay = () => {
		rows.forEach((row, index) => {
			const dot = dots.current[index];
			const track = dot?.parentElement;
			if (!dot || !track) return;
			const distance = Math.max(0, track.clientWidth - dot.offsetWidth);
			for (const animation of dot.getAnimations()) animation.cancel();
			if (reduced) {
				dot.style.transform = `translateX(${distance}px)`;
				return;
			}
			dot.style.transform = "";
			dot.animate(
				[
					{ transform: "translateX(0)" },
					{ transform: `translateX(${distance}px)` },
				],
				{
					duration: durationMs(token(row.duration)),
					easing: token(row.ease),
					fill: "forwards",
				},
			);
		});
	};

	return (
		<div className="ks-stack">
			<div className="ks-cluster">
				<button
					type="button"
					className={buttonVariants({ variant: "secondary" })}
					onClick={replay}
				>
					<Icon name="play" size={16} />
					<span>{m.kit_motion_replay()}</span>
				</button>
				<span className="t-sm text-fg-3">{m.kit_motion_rule()}</span>
			</div>
			<div>
				{reduced ? (
					<Banner
						tone="info"
						icon="info"
						title={m.kit_motion_reduced_title()}
						text={m.kit_motion_reduced_text()}
					/>
				) : null}
			</div>
			<div className="kit-motion">
				{rows.map((row, index) => (
					<div key={`${row.duration}${row.ease}`} className="kit-motion__row">
						<div className="kit-motion__meta">
							<code>{`${row.duration} · ${row.ease}`}</code>
							<span className="t-caption">{row.note({ ms: row.ms })}</span>
						</div>
						<div className="kit-motion__track">
							<span
								className="kit-motion__dot"
								ref={(element) => {
									dots.current[index] = element;
								}}
							/>
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "motion",
	order: 50,
	titleKey: m.kit_motion_title,
	descKey: m.kit_motion_desc,
	Section: Motion,
};
