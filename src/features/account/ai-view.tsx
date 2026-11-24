import { useState } from "react";
import { useNow } from "#/app/clock";
import { Icon } from "#/components/icon/icon";
import { Button, IconButton } from "#/components/ui/actions";
import { Badge } from "#/components/ui/display/badge";
import { Banner } from "#/components/ui/feedback/banner";
import { useToast } from "#/components/ui/feedback/toast";
import { Select } from "#/components/ui/inputs/select";
import { useConfirm } from "#/components/ui/overlays/confirm";
import { Menu } from "#/components/ui/overlays/menu";
import { m } from "#/i18n/paraglide/messages.js";
import { relative } from "#/lib/format";
import { AccPanel } from "./acc-panel";
import { AccRow } from "./acc-row";
import { AccountPage } from "./account-page";
import { AiKeyDialog, type AiKeyDraft, providerName } from "./ai-key-dialog";
import { WithConfirm } from "./collection-delete";
import { EndpointField } from "./endpoint-field";
import type { AiFeatureId, AiProvider, AiView } from "./model";

const featureIds: AiFeatureId[] = ["summaries", "explain", "digestqa"];
const featureName: Record<AiFeatureId, () => string> = {
	summaries: m.account_feat_summaries,
	explain: m.account_feat_explain,
	digestqa: m.account_feat_digestqa,
};
const featureHelp: Record<AiFeatureId, () => string> = {
	summaries: m.account_feat_summaries_help,
	explain: m.account_feat_explain_help,
	digestqa: m.account_feat_digestqa_help,
};

/** The result of asking a provider to answer with the stored key. */
export type AiTestResult = { ok: boolean; text: string };

/** The write handlers of the AI screen; an absent handler leaves its control disabled. */
export type AiHandlers = {
	onSaveKey?: (id: string, draft: AiKeyDraft) => void;
	onTest?: (id: string) => Promise<AiTestResult>;
	onMakeDefault?: (id: string) => void;
	onRemove?: (id: string) => void;
	onFeature?: (feature: AiFeatureId, value: string) => void;
};

function StatusBadge({ provider }: { provider: AiProvider }) {
	// A verified key is a state, so it is neutral; a rejected one needs action and keeps the danger tone.
	if (provider.status === "verified") {
		return <Badge icon="check">{m.account_ai_status_verified()}</Badge>;
	}
	if (provider.status === "invalid") {
		return (
			<Badge tone="neg" icon="alert-circle">
				{m.account_ai_status_invalid()}
			</Badge>
		);
	}
	if (provider.status === "checking") {
		return <Badge tone="info">{m.account_ai_status_checking()}</Badge>;
	}
	return <Badge>{m.account_ai_status_not_set()}</Badge>;
}

function ProviderRow({
	provider,
	now,
	test,
	testing,
	handlers,
	onEdit,
	onTest,
	onRemove,
}: {
	provider: AiProvider;
	now: Date;
	test?: AiTestResult;
	testing: boolean;
	handlers: AiHandlers;
	onEdit: () => void;
	onTest: () => void;
	onRemove: () => void;
}) {
	const name = providerName(provider);
	const menuLabel = m.account_ai_menu({ name });
	return (
		<li className="acc-ai__item" data-provider={provider.id}>
			<div className="list-row acc-ai__row">
				<span className="acc-mono-mark" aria-hidden="true">
					{name.slice(0, 1)}
				</span>
				<div className="list-row__main">
					<span className="acc-ai__title">
						<span className="list-row__title">{name}</span>
						<StatusBadge provider={provider} />
						{provider.isDefault ? (
							<Badge tone="brand">{m.account_ai_default()}</Badge>
						) : null}
					</span>
					<span className="acc-ai__meta t-sm t-muted">
						{provider.configured ? (
							<>
								{provider.keyMasked ? (
									<code className="acc-key__mask">{provider.keyMasked}</code>
								) : (
									<span>{m.account_ai_no_key()}</span>
								)}
								{provider.model ? <span>{provider.model}</span> : null}
								{provider.baseUrl ? (
									<span className="t-mono acc-break">{provider.baseUrl}</span>
								) : null}
								{provider.lastVerifiedAt ? (
									<span suppressHydrationWarning>
										{m.account_ai_verified_ago({
											when: relative(provider.lastVerifiedAt, { now }),
										})}
									</span>
								) : null}
							</>
						) : (
							<span>
								{provider.id === "openai-compatible"
									? m.account_ai_not_set_help_compat()
									: m.account_ai_not_set_help_std()}
							</span>
						)}
					</span>
				</div>
				<span className="list-row__end acc-ai__actions">
					{provider.configured ? (
						<>
							<Button
								size="sm"
								iconStart="zap"
								disabled={
									provider.status === "checking" || testing || !handlers.onTest
								}
								onClick={onTest}
							>
								{m.account_ai_test()}
							</Button>
							<Menu
								label={menuLabel}
								align="end"
								items={[
									{
										label: m.account_ai_replace(),
										icon: "edit",
										disabled: !handlers.onSaveKey,
										onSelect: onEdit,
									},
									{
										label: m.account_ai_make_default(),
										icon: "check",
										disabled: provider.isDefault || !handlers.onMakeDefault,
										onSelect: () => handlers.onMakeDefault?.(provider.id),
									},
									{ kind: "separator" },
									{
										label: m.account_ai_remove(),
										icon: "trash",
										tone: "danger",
										disabled: !handlers.onRemove,
										onSelect: onRemove,
									},
								]}
								trigger={
									<IconButton
										icon="more"
										size="sm"
										className="acc-touch"
										label={menuLabel}
									/>
								}
							/>
						</>
					) : (
						<Button
							size="sm"
							iconStart="plus"
							disabled={!handlers.onSaveKey}
							onClick={onEdit}
						>
							{m.account_ai_add()}
						</Button>
					)}
				</span>
			</div>
			{test ? (
				<div
					className={`acc-test acc-test--${test.ok ? "pos" : "neg"}`}
					role="status"
				>
					<Icon name={test.ok ? "check-circle" : "alert-circle"} size={16} />
					<div>
						<span>{test.text}</span>
					</div>
				</div>
			) : provider.status === "invalid" ? (
				<div className="acc-test acc-test--neg">
					<Icon name="alert-circle" size={16} />
					<span>
						{m.account_ai_invalid_hint({
							error: provider.lastError ?? "401 Unauthorized",
						})}
					</span>
				</div>
			) : null}
		</li>
	);
}

function AiBody({
	view,
	unread,
	...handlers
}: { view: AiView; unread?: number } & AiHandlers) {
	const now = useNow();
	const toast = useToast();
	const confirm = useConfirm();
	const [editing, setEditing] = useState<AiProvider | null>(null);
	const [tests, setTests] = useState<Record<string, AiTestResult>>({});
	const [testing, setTesting] = useState<string | null>(null);
	const [endpoint, setEndpoint] = useState("");
	const configured = view.providers.filter((provider) => provider.configured);
	const fallback = configured.find((provider) => provider.isDefault);

	const runTest = async (provider: AiProvider) => {
		if (!handlers.onTest) return;
		setTesting(provider.id);
		const result = await handlers.onTest(provider.id);
		setTests((current) => ({ ...current, [provider.id]: result }));
		setTesting(null);
	};
	const remove = async (provider: AiProvider) => {
		const name = providerName(provider);
		const accepted = await confirm({
			title: m.account_ai_remove_title({ name }),
			message: m.account_ai_remove_text(),
			confirmLabel: m.account_ai_remove_action(),
			tone: "danger",
		});
		if (!accepted) return;
		handlers.onRemove?.(provider.id);
		setTests(({ [provider.id]: _gone, ...rest }) => rest);
		toast(m.account_ai_removed({ name }));
	};
	const featureOptions = [
		{
			value: "default",
			label: fallback
				? m.account_ai_use_default({ name: providerName(fallback) })
				: m.account_ai_use_default_none(),
		},
		...configured.map((provider) => ({
			value: provider.id,
			label: providerName(provider),
		})),
		{ value: "off", label: m.account_ai_off() },
	];
	return (
		<AccountPage
			current="account-ai"
			unread={unread}
			title={m.common_route_account_ai()}
			lead={m.account_ai_lead()}
		>
			<div className="acc-stack acc-panels">
				<Banner
					tone="info"
					icon="lock"
					title={m.account_ai_secure_title()}
					text={m.account_ai_secure_text()}
				/>
				<AccPanel
					id="providers"
					title={m.account_ai_providers_title()}
					desc={m.account_ai_providers_desc()}
				>
					<ul className="acc-ai">
						{view.providers.map((provider) => (
							<ProviderRow
								key={provider.id}
								provider={provider}
								now={now}
								test={tests[provider.id]}
								testing={testing === provider.id}
								handlers={handlers}
								onEdit={() => setEditing(provider)}
								onTest={() => runTest(provider)}
								onRemove={() => remove(provider)}
							/>
						))}
					</ul>
				</AccPanel>
				<AccPanel
					id="features"
					title={m.account_ai_features_title()}
					desc={m.account_ai_features_desc()}
				>
					<div className="acc-rows">
						{configured.length ? null : (
							<Banner tone="neutral" text={m.account_ai_features_none()} />
						)}
						{featureIds.map((feature) => {
							const chosen = view.features[feature];
							const value = featureOptions.some(
								(option) => option.value === chosen,
							)
								? chosen
								: "default";
							return (
								<AccRow
									key={feature}
									labelId={`acc-feat-${feature}`}
									label={featureName[feature]()}
									help={featureHelp[feature]()}
								>
									<div className="acc-row__control">
										<Select
											aria-label={featureName[feature]()}
											value={value}
											disabled={!configured.length || !handlers.onFeature}
											options={featureOptions}
											onValueChange={(next) => {
												handlers.onFeature?.(feature, next);
												toast(
													m.account_ai_feature_saved({
														feature: featureName[feature](),
													}),
													{ tone: "pos" },
												);
											}}
										/>
									</div>
								</AccRow>
							);
						})}
					</div>
				</AccPanel>
				<AccPanel
					id="endpoint"
					title={m.account_ai_ssrf_title()}
					desc={m.account_ai_ssrf_desc()}
				>
					<div className="acc-ssrf">
						<div className="acc-stack acc-gap-3">
							<ul className="acc-bullets">
								<li>{m.account_ai_ssrf_https()}</li>
								<li>{m.account_ai_ssrf_private()}</li>
								<li>{m.account_ai_ssrf_names()}</li>
								<li>{m.account_ai_ssrf_dns()}</li>
								<li>{m.account_ai_ssrf_redirect()}</li>
							</ul>
							<p className="t-caption">{m.account_ai_ssrf_where()}</p>
						</div>
						<div className="acc-stack acc-ssrf__try acc-gap-2">
							<EndpointField
								label={m.account_ai_tester()}
								hint={m.account_ai_base_url_help()}
								value={endpoint}
								onChange={setEndpoint}
							/>
							<p className="t-caption">{m.account_ai_tester_note()}</p>
						</div>
					</div>
				</AccPanel>
			</div>
			<AiKeyDialog
				provider={editing}
				onCancel={() => setEditing(null)}
				onSubmit={
					handlers.onSaveKey &&
					((provider, draft) => {
						handlers.onSaveKey?.(provider.id, draft);
						setTests(({ [provider.id]: _old, ...rest }) => rest);
						setEditing(null);
						toast(m.account_ai_saved_key({ name: providerName(provider) }), {
							tone: "pos",
						});
					})
				}
			/>
		</AccountPage>
	);
}

/**
 * The AI keys screen: a row per provider with its key's state and a test, the choice of which
 * provider answers each AI feature, and the address check for a custom endpoint. Keys are written
 * once and never read back. Writing is the caller's; without a handler the control stays, disabled.
 */
export function AiPage(props: { view: AiView; unread?: number } & AiHandlers) {
	return (
		<WithConfirm>
			<AiBody {...props} />
		</WithConfirm>
	);
}
