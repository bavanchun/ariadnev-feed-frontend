import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import * as m from "motion/react-m";
import type { ReactNode } from "react";
import { useId, useState } from "react";
import { number } from "#/lib/format";
import { duration, ease } from "#/lib/motion";
import "./inputs.css";

export type TabItem = {
	value: string;
	label: string;
	count?: number;
	/** The panel shown while this tab is selected; leave out when the page owns the content. */
	panel?: ReactNode;
};

export type TabsProps = {
	items: TabItem[];
	value?: string;
	defaultValue?: string;
	onValueChange?: (value: string) => void;
	/** Names the tab list for assistive technology. */
	"aria-label": string;
	className?: string;
};

/**
 * Tabs with the selected underline as a shared layout element: it slides to the new tab in
 * `--dur-2`. Arrow keys, Home and End move between tabs.
 */
export function Tabs({
	items,
	value,
	defaultValue,
	onValueChange,
	className,
	...props
}: TabsProps) {
	const id = useId();
	const [inner, setInner] = useState(defaultValue ?? items[0]?.value);
	const current = value ?? inner;
	return (
		<BaseTabs.Root
			value={current}
			onValueChange={(next) => {
				setInner(String(next));
				onValueChange?.(String(next));
			}}
			className={className}
		>
			<BaseTabs.List
				activateOnFocus
				className="av-tabs"
				aria-label={props["aria-label"]}
			>
				{items.map((item) => (
					<BaseTabs.Tab key={item.value} value={item.value} className="av-tab">
						<span>{item.label}</span>
						{item.count !== undefined ? (
							<span className="av-tab__count">{number(item.count)}</span>
						) : null}
						{current === item.value ? (
							<m.span
								layoutId={`${id}-bar`}
								className="av-tab__bar"
								aria-hidden="true"
								transition={{ duration: duration[2] / 1000, ease: ease.out }}
							/>
						) : null}
					</BaseTabs.Tab>
				))}
			</BaseTabs.List>
			{items.map((item) =>
				item.panel !== undefined ? (
					<BaseTabs.Panel key={item.value} value={item.value}>
						{item.panel}
					</BaseTabs.Panel>
				) : null,
			)}
		</BaseTabs.Root>
	);
}
