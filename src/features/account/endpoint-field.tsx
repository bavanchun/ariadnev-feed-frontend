import { useId } from "react";
import { Icon } from "#/components/icon/icon";
import { Field } from "#/components/ui/inputs/field";
import { Input } from "#/components/ui/inputs/input";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import { checkEndpoint } from "./ssrf";

const examples = [
	"http://localhost:11434/v1",
	"https://192.168.1.20/v1",
	"https://169.254.169.254/latest/meta-data",
	"https://2130706433/v1",
	"https://[::1]:8080/v1",
	"https://llm.homelab.example.com/v1",
];

/**
 * An address field that judges what is typed as it is typed, saying why a private or internal
 * address is refused, with example addresses to try. The caller owns the value and reads the
 * verdict through `checkEndpoint` when it submits.
 */
export function EndpointField({
	label,
	value,
	onChange,
	error,
	hint,
}: {
	label: string;
	value: string;
	onChange: (value: string) => void;
	error?: string;
	hint?: string;
}) {
	const demo = useId();
	const verdict = value.trim() ? checkEndpoint(value) : null;
	return (
		<div className="acc-stack acc-endpoint acc-gap-2">
			<Field label={label} hint={hint} error={error}>
				<Input
					mono
					type="url"
					autoComplete="off"
					spellCheck={false}
					placeholder="https://llm.example.com/v1"
					value={value}
					onChange={(event) => {
						onChange(event.target.value);
					}}
				/>
			</Field>
			<div
				className={cn(
					"acc-ssrf-state",
					verdict && (verdict.ok ? "is-ok" : "is-bad"),
				)}
				role="status"
			>
				{verdict ? (
					<>
						<Icon name={verdict.ok ? "check-circle" : "ban"} size={16} />
						<span>
							{verdict.ok
								? m.account_ssrf_ok({ host: verdict.host })
								: verdict.message}
							{!verdict.ok && verdict.rewritten
								? ` ${m.account_ssrf_rewritten({ host: verdict.rewritten })}`
								: ""}
						</span>
					</>
				) : null}
			</div>
			<div className="acc-ssrf-demo">
				<span className="t-caption" id={demo}>
					{m.account_ai_try_examples()}
				</span>
				{/* biome-ignore lint/a11y/useSemanticElements: a fieldset would add its own border and legend layout to a row of example buttons named by the visible line above. */}
				<div className="acc-cluster" role="group" aria-labelledby={demo}>
					{examples.map((example) => (
						<button
							key={example}
							type="button"
							className="av-chip av-chip--sm acc-chip-mono"
							onClick={() => {
								onChange(example);
							}}
						>
							{example}
						</button>
					))}
				</div>
			</div>
		</div>
	);
}
