import { Select, type SelectProps } from "#/components/ui/inputs/select";

/**
 * A select as wide as its longest option, like a native one, so the toolbar does not shift when
 * the choice changes. Hidden copies of every label set the width; the real control fills it.
 */
export function SizedSelect(props: SelectProps) {
	return (
		<span className="acc-sized">
			<span className="acc-sized__sizers" aria-hidden="true">
				{props.options.map((option) => (
					<span key={option.value} className="av-select acc-sized__sizer">
						{option.label}
					</span>
				))}
			</span>
			<Select {...props} />
		</span>
	);
}
