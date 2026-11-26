import * as motion from "motion/react-m";
import { useEffect, useRef, useState } from "react";
import { Button, IconButton } from "#/components/ui/actions";
import { Delta } from "#/components/ui/display/delta";
import { useToast } from "#/components/ui/feedback/toast";
import { Menu, type MenuEntry } from "#/components/ui/overlays/menu";
import { m } from "#/i18n/paraglide/messages.js";
import { number } from "#/lib/format";
import { duration, ease } from "#/lib/motion";
import { AccPanel } from "./acc-panel";
import type { RepoSummary } from "./model";
import { LangBadge, RepoLink, Stars } from "./repo-parts";

/** The write handlers of the repository list; an absent handler leaves its control disabled. */
export type OrderHandlers = {
	onReorder?: (ids: string[]) => void;
	onRemove?: (id: string, index: number) => void;
	onUndoRemove?: (id: string, index: number) => void;
	onAdd?: () => void;
};

const move = (ids: string[], from: number, to: number) => {
	const next = [...ids];
	const [item] = next.splice(from, 1);
	if (item !== undefined) next.splice(to, 0, item);
	return next;
};

/**
 * The collection's repositories in the member's order. A handle drags a row (pointer) or moves it
 * with the arrow keys, Home and End; a menu does the same and removes the repository. The order
 * is what viewers of a share link see, so every change goes to the caller at once.
 */
export function CollectionOrder({
	name,
	repos,
	onReorder,
	onRemove,
	onUndoRemove,
	onAdd,
}: { name: string; repos: RepoSummary[] } & OrderHandlers) {
	const toast = useToast();
	const [order, setOrder] = useState(() => repos.map((repo) => repo.id));
	const [dragging, setDragging] = useState<string | null>(null);
	const [announce, setAnnounce] = useState("");
	const list = useRef<HTMLOListElement>(null);
	const start = useRef<string[]>([]);
	const byId = new Map(repos.map((repo) => [repo.id, repo]));
	const signature = repos.map((repo) => repo.id).join("|");

	// A new list from the caller (added or removed repositories) replaces the local order.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only the identity of the list matters.
	useEffect(() => {
		setOrder(repos.map((repo) => repo.id));
	}, [signature]);

	const commit = (next: string[], moved?: string) => {
		setOrder(next);
		onReorder?.(next);
		if (moved) {
			setAnnounce(
				m.account_order_moved({
					repo: moved,
					pos: number(next.indexOf(moved) + 1),
					total: number(next.length),
				}),
			);
		}
	};
	const moveTo = (id: string, target: number) => {
		const from = order.indexOf(id);
		const to = Math.max(0, Math.min(order.length - 1, target));
		if (from < 0 || from === to) return;
		commit(move(order, from, to), id);
	};

	const beginDrag = (
		event: React.PointerEvent<HTMLButtonElement>,
		id: string,
	) => {
		if (!onReorder || (event.pointerType === "mouse" && event.button !== 0)) {
			return;
		}
		event.preventDefault();
		const handle = event.currentTarget;
		handle.setPointerCapture(event.pointerId);
		start.current = order;
		setDragging(id);
		let current = order;
		const onMove = (moveEvent: PointerEvent) => {
			const rows = [...(list.current?.children ?? [])] as HTMLElement[];
			const index = current.indexOf(id);
			const row = rows[index];
			if (!row) return;
			const prev = rows[index - 1];
			const next = rows[index + 1];
			const y = moveEvent.clientY;
			const mid = (el: HTMLElement) =>
				el.getBoundingClientRect().top + el.offsetHeight / 2;
			if (prev && y < mid(prev)) current = move(current, index, index - 1);
			else if (next && y > mid(next)) current = move(current, index, index + 1);
			else return;
			setOrder(current);
		};
		const finish = (keep: boolean) => {
			handle.removeEventListener("pointermove", onMove);
			handle.removeEventListener("pointerup", onUp);
			handle.removeEventListener("pointercancel", onCancel);
			document.removeEventListener("keydown", onKey, true);
			setDragging(null);
			if (!keep) {
				setOrder(start.current);
				return;
			}
			if (current.join("|") !== start.current.join("|")) commit(current, id);
		};
		const onUp = () => finish(true);
		const onCancel = () => finish(false);
		const onKey = (keyEvent: KeyboardEvent) => {
			if (keyEvent.key !== "Escape") return;
			keyEvent.preventDefault();
			keyEvent.stopPropagation();
			finish(false);
		};
		handle.addEventListener("pointermove", onMove);
		handle.addEventListener("pointerup", onUp);
		handle.addEventListener("pointercancel", onCancel);
		document.addEventListener("keydown", onKey, true);
	};

	const remove = (id: string) => {
		const index = order.indexOf(id);
		onRemove?.(id, index);
		toast(m.account_order_removed({ repo: id, name }), {
			action: {
				label: m.ui_overlays_undo(),
				run: () => {
					onUndoRemove?.(id, index);
					toast(m.account_order_restored({ repo: id }), { tone: "pos" });
				},
			},
		});
	};
	const rowMenu = (id: string, index: number): MenuEntry[] => [
		{
			label: m.account_order_top(),
			icon: "chevrons-up-down",
			disabled: index === 0 || !onReorder,
			onSelect: () => moveTo(id, 0),
		},
		{
			label: m.account_order_up(),
			icon: "arrow-up",
			disabled: index === 0 || !onReorder,
			onSelect: () => moveTo(id, index - 1),
		},
		{
			label: m.account_order_down(),
			icon: "arrow-down",
			disabled: index === order.length - 1 || !onReorder,
			onSelect: () => moveTo(id, index + 1),
		},
		{ kind: "separator" },
		{
			label: m.account_saved_open_repo(),
			icon: "arrow-up-right",
			href: `/repos/${id}`,
		},
		{
			label: m.account_order_remove(),
			icon: "x",
			tone: "danger",
			disabled: !onRemove,
			onSelect: () => remove(id),
		},
	];
	const hint = "acc-order-hint";
	return (
		<AccPanel
			id="repos"
			title={m.account_order_title()}
			desc={m.account_order_desc()}
			actions={
				<Button size="sm" iconStart="plus" disabled={!onAdd} onClick={onAdd}>
					{m.account_coll_add_repos()}
				</Button>
			}
		>
			<div className="acc-stack acc-gap-3">
				<p className="t-caption" id={hint}>
					{m.account_order_hint()}
				</p>
				<ol ref={list} className={`acc-order${dragging ? " is-sorting" : ""}`}>
					{order.map((id, index) => {
						const repo = byId.get(id);
						if (!repo) return null;
						const label = m.account_order_row_menu({ repo: id });
						return (
							<motion.li
								key={id}
								layout="position"
								transition={{
									duration: duration[2] / 1000,
									ease: [...ease.out],
								}}
								className={`acc-order__item${dragging === id ? " is-dragging" : ""}`}
								data-id={id}
							>
								<IconButton
									icon="drag"
									size="sm"
									className="acc-handle acc-touch"
									label={m.account_order_handle({ repo: id })}
									aria-describedby={hint}
									aria-pressed={dragging === id}
									onPointerDown={(event) => beginDrag(event, id)}
									onKeyDown={(event) => {
										if (!onReorder) return;
										const target =
											event.key === "ArrowUp"
												? index - 1
												: event.key === "ArrowDown"
													? index + 1
													: event.key === "Home"
														? 0
														: event.key === "End"
															? order.length - 1
															: null;
										if (target === null) return;
										event.preventDefault();
										moveTo(id, target);
									}}
								/>
								<span className="acc-order__pos t-num" aria-hidden="true">
									{number(index + 1)}
								</span>
								<div className="acc-order__main">
									<RepoLink id={id} className="t-truncate" />
									<span className="acc-desc t-sm t-muted acc-clamp1">
										{repo.description}
									</span>
								</div>
								<div className="acc-order__stats">
									<LangBadge language={repo.language} />
									<Stars count={repo.stars} />
									<Delta value={repo.weekGain} />
								</div>
								<Menu
									label={label}
									items={rowMenu(id, index)}
									align="end"
									trigger={
										<IconButton
											icon="more"
											size="sm"
											className="acc-touch"
											label={label}
										/>
									}
								/>
							</motion.li>
						);
					})}
				</ol>
				<p className="sr-only" role="status" aria-live="polite">
					{announce}
				</p>
			</div>
		</AccPanel>
	);
}
