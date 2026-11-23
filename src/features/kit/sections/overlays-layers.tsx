import { type CSSProperties, useEffect } from "react";
import { Icon } from "#/components/icon/icon";
import { buttonVariants } from "#/components/ui/actions/button-variants";
import { useToast } from "#/components/ui/feedback/toast";
import { Field, Input } from "#/components/ui/inputs";
import { useConfirm } from "#/components/ui/overlays/confirm";
import { Dialog, DialogClose } from "#/components/ui/overlays/dialog";
import { Menu, MenuKbd } from "#/components/ui/overlays/menu";
import { OverlayProvider } from "#/components/ui/overlays/overlay-provider";
import { Popover } from "#/components/ui/overlays/popover";
import { Sheet, SheetClose } from "#/components/ui/overlays/sheet";
import { Tooltip } from "#/components/ui/overlays/tooltip";
import { m } from "#/i18n/paraglide/messages.js";
import { cn } from "#/lib/cn";
import {
	sampleCollectionName,
	sampleTopics,
} from "../fixtures/overlays-layers";
import { useOpenInPlace } from "../fixtures/overlays-open";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";
import { Chip } from "../specimens/specimens";
import "./overlays.css";

const topicLabels = {
	ai: m.ui_overlays_kit_topic_ai,
	dotnet: m.ui_overlays_kit_topic_dotnet,
	frontend: m.ui_overlays_kit_topic_frontend,
	database: m.ui_overlays_kit_topic_database,
	tooling: m.ui_overlays_kit_topic_tooling,
	infra: m.ui_overlays_kit_topic_infra,
	security: m.ui_overlays_kit_topic_security,
};

const stackGap = (gap: string) => ({ "--gap": gap }) as CSSProperties;

const small = buttonVariants({ size: "sm" });

const dangerGhost = cn(
	buttonVariants({ variant: "ghost" }),
	"text-neg-text enabled:hover:bg-neg-soft enabled:hover:text-neg-text",
);

function ToastButtons() {
	const toast = useToast();
	const open = useOpenInPlace();
	// A toast shown on arrival, for a screenshot or an accessibility check of the stack.
	// biome-ignore lint/correctness/useExhaustiveDependencies: runs once when the flag is read
	useEffect(() => {
		if (open !== "toast") return;
		toast(m.ui_overlays_kit_toast_neutral_text());
		toast(m.ui_overlays_kit_toast_pos_text(), { tone: "pos" });
		toast(m.ui_overlays_kit_toast_warn_text(), { tone: "warn" });
		toast(m.ui_overlays_kit_toast_neg_text(), { tone: "neg" });
		toast(m.ui_overlays_kit_toast_undo_text(), {
			action: { label: m.ui_overlays_undo(), run: () => undefined },
		});
	}, [open]);
	return (
		<div className="kit-row">
			<button
				type="button"
				className={small}
				onClick={() => toast(m.ui_overlays_kit_toast_neutral_text())}
			>
				{m.ui_overlays_kit_toast_neutral()}
			</button>
			<button
				type="button"
				className={small}
				onClick={() =>
					toast(m.ui_overlays_kit_toast_pos_text(), { tone: "pos" })
				}
			>
				{m.ui_overlays_kit_toast_pos()}
			</button>
			<button
				type="button"
				className={small}
				onClick={() =>
					toast(m.ui_overlays_kit_toast_warn_text(), { tone: "warn" })
				}
			>
				{m.ui_overlays_kit_toast_warn()}
			</button>
			<button
				type="button"
				className={small}
				onClick={() =>
					toast(m.ui_overlays_kit_toast_neg_text(), { tone: "neg" })
				}
			>
				{m.ui_overlays_kit_toast_neg()}
			</button>
			<button
				type="button"
				className={small}
				onClick={() =>
					toast(m.ui_overlays_kit_toast_undo_text(), {
						action: {
							label: m.ui_overlays_undo(),
							run: () =>
								toast(m.ui_overlays_kit_layer_restored(), { tone: "pos" }),
						},
					})
				}
			>
				{m.ui_overlays_kit_toast_undo()}
			</button>
		</div>
	);
}

function LayerDemos() {
	const toast = useToast();
	const confirm = useConfirm();
	const open = useOpenInPlace();
	const picked = (tone?: "pos") => () =>
		toast(m.ui_overlays_kit_layer_picked(), tone ? { tone } : undefined);

	return (
		<div className="kit-grid-2">
			<div className="ks-stack" style={stackGap("var(--sp-4)")}>
				<div className="kit-row">
					<Menu
						key={`menu-${open}`}
						defaultOpen={open === "menu"}
						label={m.ui_overlays_kit_layer_menu()}
						trigger={
							<button type="button" className={buttonVariants()}>
								{m.ui_overlays_kit_layer_menu()}
								<Icon name="chevron-down" size={16} />
							</button>
						}
						items={[
							{
								kind: "heading",
								label: m.ui_overlays_kit_layer_menu_heading(),
							},
							{
								label: m.ui_overlays_kit_layer_open_repo(),
								icon: "external-link",
								kbd: ["enter"],
								onSelect: picked(),
							},
							{
								label: m.ui_overlays_kit_layer_save(),
								icon: "bookmark",
								kbd: ["S"],
								onSelect: picked("pos"),
							},
							{
								label: m.ui_overlays_kit_layer_add_collection(),
								icon: "folder",
							},
							{
								label: m.ui_overlays_kit_layer_watch(),
								icon: "bell",
								checked: true,
							},
							{
								label: m.ui_overlays_kit_layer_disabled(),
								icon: "lock",
								disabled: true,
							},
							{ kind: "separator" },
							{
								label: m.ui_overlays_kit_layer_hide(),
								icon: "eye-off",
								tone: "danger",
							},
						]}
					/>
					<Popover
						key={`popover-${open}`}
						defaultOpen={open === "popover"}
						label={m.ui_overlays_kit_layer_pop_title()}
						trigger={
							<button type="button" className={buttonVariants()}>
								{m.ui_overlays_kit_layer_popover()}
								<Icon name="chevron-down" size={16} />
							</button>
						}
					>
						<div
							className="ks-stack"
							style={{ padding: "var(--sp-4)", ...stackGap("var(--sp-3)") }}
						>
							<span className="font-semibold">
								{m.ui_overlays_kit_layer_pop_title()}
							</span>
							<p className="t-sm text-fg-2">
								{m.ui_overlays_kit_layer_pop_text()}
							</p>
						</div>
					</Popover>
					<Tooltip
						key={`tooltip-${open}`}
						defaultOpen={open === "tooltip"}
						text={m.ui_overlays_kit_layer_tooltip_text()}
					>
						<button
							type="button"
							className={cn(buttonVariants(), "w-(--control-h) px-0")}
							aria-label={m.ui_overlays_kit_layer_tooltip_text()}
						>
							<Icon name="info" size={16} />
						</button>
					</Tooltip>
					<Tooltip text={m.ui_overlays_kit_layer_tooltip_text()}>
						<span className="t-sm text-fg-2">
							{m.ui_overlays_kit_layer_tooltip_target()}
						</span>
					</Tooltip>
				</div>
				<div className="kit-row">
					<Dialog
						key={`dialog-${open}`}
						defaultOpen={open === "dialog"}
						title={m.ui_overlays_kit_layer_dialog_title()}
						trigger={
							<button type="button" className={buttonVariants()}>
								{m.ui_overlays_kit_layer_dialog()}
							</button>
						}
						actions={
							<>
								<DialogClose
									className={buttonVariants({ variant: "secondary" })}
								>
									{m.ui_overlays_cancel()}
								</DialogClose>
								<DialogClose
									className={buttonVariants({ variant: "primary" })}
									onClick={() =>
										toast(m.ui_overlays_kit_layer_saved(), { tone: "pos" })
									}
								>
									{m.ui_overlays_kit_btn_save()}
								</DialogClose>
							</>
						}
					>
						<div className="ks-stack">
							<p>{m.ui_overlays_kit_layer_dialog_text()}</p>
							<Field label={m.ui_overlays_kit_form_collection_name()}>
								<Input type="text" defaultValue={sampleCollectionName} />
							</Field>
						</div>
					</Dialog>
					<button
						type="button"
						className={dangerGhost}
						onClick={async () => {
							const ok = await confirm({
								title: m.ui_overlays_kit_layer_confirm_title(),
								message: m.ui_overlays_kit_layer_confirm_text(),
								confirmLabel: m.ui_overlays_kit_layer_confirm_action(),
								tone: "danger",
							});
							if (ok) {
								toast(m.ui_overlays_kit_layer_revoked(), {
									tone: "neg",
									action: {
										label: m.ui_overlays_undo(),
										run: () =>
											toast(m.ui_overlays_kit_layer_restored(), {
												tone: "pos",
											}),
									},
								});
							}
						}}
					>
						<Icon name="trash" size={16} />
						{m.ui_overlays_kit_layer_confirm()}
					</button>
					<Sheet
						key={`sheet-${open}`}
						defaultOpen={open === "sheet"}
						title={m.ui_overlays_kit_layer_sheet_title()}
						trigger={
							<button type="button" className={buttonVariants()}>
								<Icon name="panel-left" size={16} />
								{m.ui_overlays_kit_layer_sheet()}
							</button>
						}
						actions={
							<>
								<SheetClose className={buttonVariants({ variant: "ghost" })}>
									{m.ui_overlays_kit_layer_clear()}
								</SheetClose>
								<SheetClose className={buttonVariants({ variant: "primary" })}>
									{m.ui_overlays_kit_layer_apply()}
								</SheetClose>
							</>
						}
					>
						<div className="ks-stack">
							<p>{m.ui_overlays_kit_layer_sheet_text()}</p>
							<div className="ks-cluster">
								{sampleTopics.map((topic) => (
									<Chip
										key={topic.id}
										label={topicLabels[topic.id]()}
										hue={topic.hue}
										pressed={false}
									/>
								))}
							</div>
						</div>
					</Sheet>
				</div>
				<ToastButtons />
			</div>
			<div className="menu layer-glass kit-static-menu" role="presentation">
				<div className="menu-heading">
					{m.ui_overlays_kit_layer_menu_heading()}
				</div>
				<div className="menu-item" data-highlighted="">
					<Icon name="external-link" size={16} />
					<span className="menu-item__label">
						{m.ui_overlays_kit_layer_open_repo()}
					</span>
					<span className="menu-item__end">
						<MenuKbd keys={["enter"]} />
					</span>
				</div>
				<div className="menu-item">
					<Icon name="bookmark" size={16} />
					<span className="menu-item__label">
						{m.ui_overlays_kit_layer_save()}
					</span>
				</div>
				<div className="menu-item" data-checked="">
					<Icon name="bell" size={16} />
					<span className="menu-item__label">
						{m.ui_overlays_kit_layer_watch()}
					</span>
					<span className="menu-item__end">
						<span className="menu-item__check">
							<Icon name="check" size={14} />
						</span>
					</span>
				</div>
				<div className="menu-sep" />
				<div className="menu-item menu-item--danger">
					<Icon name="eye-off" size={16} />
					<span className="menu-item__label">
						{m.ui_overlays_kit_layer_hide()}
					</span>
				</div>
			</div>
		</div>
	);
}

function Layers() {
	return (
		<OverlayProvider>
			<KitSub
				title={m.ui_overlays_kit_comp_layers()}
				note={m.ui_overlays_kit_comp_layers_note()}
			>
				<div className="kit-demo">
					<LayerDemos />
				</div>
			</KitSub>
		</OverlayProvider>
	);
}

export const kitSection: KitSection = {
	id: "overlays-layers",
	order: 110,
	titleKey: m.ui_overlays_kit_title_layers,
	Section: Layers,
};
