import { KbdCombo, type KbdKey } from "#/components/ui/display/kbd";
import "./core.css";

/** One line of single-key hints, shown where a keyboard is likely (not on touch screens). */
export function KeyHint({
	hints,
}: {
	hints: { keys: KbdKey[]; label: string }[];
}) {
	return (
		<p className="core-keys t-caption">
			{hints.map((hint) => (
				<span key={hint.label} className="core-keys__item">
					<KbdCombo keys={hint.keys} />
					<span>{hint.label}</span>
				</span>
			))}
		</p>
	);
}
