import { Menu as BaseMenu } from "@base-ui/react/menu";
import { Fragment, type ReactElement, useEffect, useState } from "react";
import { Icon } from "#/components/icon/icon";
import type { IconName } from "#/components/icon/icon-names";
import { cn } from "#/lib/cn";
import { useFocusReturn } from "./focus-return";
import { layerCollision } from "./layer-collision";
import { useLayerContainer } from "./layer-host";
import "./layers.css";

/** A key on a menu item's hint: a letter, or one of the named keys the design draws as an icon. */
export type MenuKey = "enter" | "up" | "down" | "mod" | (string & {});

export type MenuItemEntry = {
	kind?: "item";
	label: string;
	icon?: IconName;
	kbd?: MenuKey[];
	tone?: "danger";
	disabled?: boolean;
	/** Present means a checkable item; the caller owns the state. */
	checked?: boolean;
	onCheckedChange?: (checked: boolean) => void;
	href?: string;
	onSelect?: () => void;
};
export type MenuEntry =
	| MenuItemEntry
	| { kind: "separator" }
	| { kind: "heading"; label: string };

const keyIcons: Partial<Record<MenuKey, IconName>> = {
	up: "arrow-up",
	down: "arrow-down",
	enter: "corner-down-left",
};

export function MenuKbd({ keys }: { keys: MenuKey[] }) {
	// The modifier key reads differently per platform, known only in the browser.
	const [modifier, setModifier] = useState("Ctrl");
	useEffect(() => {
		if (/Mac|iPhone|iPad/.test(navigator.userAgent)) setModifier("⌘");
	}, []);
	return (
		<span className="menu-kbd">
			{keys.map((key) => {
				const iconName = keyIcons[key];
				return (
					<kbd key={key}>
						{iconName ? <Icon name={iconName} size={11} /> : null}
						{key === "mod" ? modifier : iconName ? null : key}
					</kbd>
				);
			})}
		</span>
	);
}

function MenuItemBody({ entry }: { entry: MenuItemEntry }) {
	const checkable = entry.checked !== undefined;
	return (
		<>
			{entry.icon ? <Icon name={entry.icon} size={16} /> : null}
			<span className="menu-item__label">{entry.label}</span>
			{entry.kbd || checkable ? (
				<span className="menu-item__end">
					{entry.kbd ? <MenuKbd keys={entry.kbd} /> : null}
					{checkable ? (
						<span className="menu-item__check">
							<Icon name="check" size={14} />
						</span>
					) : null}
				</span>
			) : null}
		</>
	);
}

function MenuRow({ entry }: { entry: MenuEntry }) {
	if (entry.kind === "separator") {
		return <BaseMenu.Separator className="menu-sep" />;
	}
	if (entry.kind === "heading") {
		return (
			<div className="menu-heading" role="presentation">
				{entry.label}
			</div>
		);
	}
	const className = cn(
		"menu-item",
		entry.tone === "danger" && "menu-item--danger",
	);
	if (entry.checked !== undefined) {
		return (
			<BaseMenu.CheckboxItem
				className={className}
				label={entry.label}
				checked={entry.checked}
				disabled={entry.disabled}
				closeOnClick
				onCheckedChange={entry.onCheckedChange}
				onClick={entry.onSelect}
			>
				<MenuItemBody entry={entry} />
			</BaseMenu.CheckboxItem>
		);
	}
	if (entry.href) {
		return (
			<BaseMenu.LinkItem
				className={className}
				label={entry.label}
				href={entry.href}
				closeOnClick
			>
				<MenuItemBody entry={entry} />
			</BaseMenu.LinkItem>
		);
	}
	return (
		<BaseMenu.Item
			className={className}
			label={entry.label}
			disabled={entry.disabled}
			onClick={entry.onSelect}
		>
			<MenuItemBody entry={entry} />
		</BaseMenu.Item>
	);
}

export type MenuProps = {
	/** The element that opens the menu; Base UI renders it as the trigger. */
	trigger: ReactElement;
	items: MenuEntry[];
	/** The menu's accessible name. */
	label: string;
	side?: "top" | "bottom" | "left" | "right";
	align?: "start" | "center" | "end";
	open?: boolean;
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;
};

/**
 * A menu of actions on a glass panel: icon, key hint, danger tone, disabled and checked items,
 * link items, separators and headings. Arrow keys, Home, End and typing a letter move through
 * the items. It opens with a short rise from the anchor and closes faster; focus returns to the
 * trigger, or to the screen heading when the trigger is gone.
 */
export function Menu({
	trigger,
	items,
	label,
	side = "bottom",
	align = "start",
	open,
	defaultOpen,
	onOpenChange,
}: MenuProps) {
	const container = useLayerContainer();
	const { capture, finalFocus } = useFocusReturn();
	return (
		<BaseMenu.Root
			open={open}
			defaultOpen={defaultOpen}
			onOpenChange={(next, details) => {
				if (next) capture(details.trigger);
				onOpenChange?.(next);
			}}
		>
			<BaseMenu.Trigger render={trigger} />
			<BaseMenu.Portal container={container}>
				<BaseMenu.Positioner
					className="layer-positioner"
					side={side}
					align={align}
					sideOffset={6}
					collisionPadding={8}
					collisionAvoidance={layerCollision}
				>
					<BaseMenu.Popup
						className="menu layer-glass layer-pop"
						aria-label={label}
						finalFocus={finalFocus}
					>
						{items.map((entry, index) => (
							<Fragment
								key={
									"label" in entry
										? `${entry.kind}:${entry.label}`
										: `sep:${index}`
								}
							>
								<MenuRow entry={entry} />
							</Fragment>
						))}
					</BaseMenu.Popup>
				</BaseMenu.Positioner>
			</BaseMenu.Portal>
		</BaseMenu.Root>
	);
}
