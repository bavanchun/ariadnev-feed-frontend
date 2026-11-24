import { type KeyboardEvent, useId, useRef, useState } from "react";
import { CodeBlock } from "#/components/ui/display/code-block";
import { CopyButton } from "#/components/ui/feedback/copy";
import { m } from "#/i18n/paraglide/messages.js";
import "./landing.css";

type Tab = "rest" | "mcp" | "llms";
const tabs: { id: Tab; label: string; note: () => string }[] = [
	{ id: "rest", label: "REST API", note: m.landing_agents_rest_note },
	{ id: "mcp", label: "MCP", note: m.landing_agents_mcp_note },
	{ id: "llms", label: "llms.txt", note: m.landing_agents_llms_note },
];

export type AgentExampleItem = { repo: string; netStars: number };

/** Names and values that show the shape of a ranking item; they are not a real repository. */
export const planned: AgentExampleItem[] = [
	{ repo: "owner/name", netStars: 0 },
	{ repo: "owner/name", netStars: 0 },
	{ repo: "owner/name", netStars: 0 },
];

/** The three interface samples. `items` are the ranking rows the REST example lists. */
export function agentSnippets(items: AgentExampleItem[]): Record<Tab, string> {
	const rows = items
		.map(
			(item, index) =>
				`    { "rank": ${index + 1}, "repo": "${item.repo}", "netStars": ${item.netStars} }`,
		)
		.join(",\n");
	return {
		rest: `curl "https://feed.ariadnev.com/v1/rankings?period=day&limit=3" \\\n  -H "Authorization: Bearer $AVF_API_KEY"\n\n{\n  "period": "day",\n  "snapshotAt": "2026-11-23T06:00:00+07:00",\n  "updatedAt": "2026-11-23T08:30:00+07:00",\n  "items": [\n${rows}\n  ],\n  "_links": { "self": { "href": "/v1/rankings?period=day&limit=3" } }\n}`,
		mcp: `{\n  "mcpServers": {\n    "ariadnevfeed": {\n      "url": "https://feed.ariadnev.com/mcp",\n      "headers": { "Authorization": "Bearer $AVF_API_KEY" }\n    }\n  }\n}`,
		llms: `# AriadnevFeed\n\n> Repository growth rankings from daily star snapshots\n> (unstars included) and a Vietnamese and English tech feed.\n\n## Rankings\n- [Today](https://feed.ariadnev.com/rankings.md?period=day)\n- [This week](https://feed.ariadnev.com/rankings.md?period=week)\n\n## Digest\n- [Latest](https://feed.ariadnev.com/digest/latest.md)`,
	};
}

/**
 * The "for agents" section: the REST, MCP and llms.txt samples in tabs. The samples document
 * interfaces that are planned; `marker` says so beside the example.
 */
export function AgentsSection({
	items = planned,
	marker = m.landing_agents_planned(),
}: {
	items?: AgentExampleItem[];
	marker?: string;
}) {
	const id = useId();
	const [current, setCurrent] = useState<Tab>("rest");
	const refs = useRef<Record<Tab, HTMLButtonElement | null>>({
		rest: null,
		mcp: null,
		llms: null,
	});
	const snippets = agentSnippets(items);
	const active = tabs.find((tab) => tab.id === current) ?? tabs[0];

	const choose = (next: Tab, focus: boolean) => {
		setCurrent(next);
		if (focus) refs.current[next]?.focus();
	};
	const onKeyDown = (event: KeyboardEvent) => {
		const index = tabs.findIndex((tab) => tab.id === current);
		let target = index;
		if (event.key === "ArrowRight") target = (index + 1) % tabs.length;
		else if (event.key === "ArrowLeft")
			target = (index - 1 + tabs.length) % tabs.length;
		else if (event.key === "Home") target = 0;
		else if (event.key === "End") target = tabs.length - 1;
		else return;
		event.preventDefault();
		choose(tabs[target].id, true);
	};

	return (
		<section
			className="wl-sec wl-agents-sec"
			id="wl-agents"
			aria-labelledby="wl-agents-h"
		>
			<div className="wl-wrap wl-agents">
				<div className="wl-agents__text">
					<h2 className="wl-h2" id="wl-agents-h">
						{m.landing_agents_h2()}
					</h2>
					<p className="wl-lead">{m.landing_agents_text()}</p>
					<div
						className="wl-agents__tabs"
						role="tablist"
						aria-label={m.landing_agents_tabs()}
						tabIndex={-1}
						onKeyDown={onKeyDown}
					>
						{tabs.map((tab) => (
							<button
								key={tab.id}
								ref={(node) => {
									refs.current[tab.id] = node;
								}}
								type="button"
								role="tab"
								className="wl-pill"
								id={`${id}-tab-${tab.id}`}
								aria-controls={`${id}-panel`}
								aria-selected={current === tab.id}
								tabIndex={current === tab.id ? 0 : -1}
								onClick={() => choose(tab.id, false)}
							>
								{tab.label}
							</button>
						))}
					</div>
				</div>
				<div
					className="wl-agents__panel"
					role="tabpanel"
					id={`${id}-panel`}
					tabIndex={-1}
					aria-labelledby={`${id}-tab-${current}`}
				>
					<p className="wl-agents__note">
						{active.note()} <span className="wl-agents__sample">{marker}</span>
					</p>
					<div className="wl-code">
						<div className="wl-code__head">
							<span className="wl-code__label">{active.label}</span>
							<CopyButton
								text={snippets[current]}
								label={m.landing_a11y_copy()}
							/>
						</div>
						<CodeBlock code={snippets[current]} label={active.label} />
					</div>
				</div>
			</div>
		</section>
	);
}
