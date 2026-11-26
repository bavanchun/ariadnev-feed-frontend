import type { CSSProperties } from "react";
import { Button } from "#/components/ui/actions";
import {
	Field,
	Input,
	InputWithEnd,
	SearchInput,
	Select,
	Textarea,
} from "#/components/ui/inputs";
import { m } from "#/i18n/paraglide/messages.js";
import {
	sampleApiKey,
	sampleEmail,
	sampleFeedUrl,
	sampleFocusedText,
	sampleName,
} from "../fixtures/inputs-fields";
import { KitSub } from "../kit-layout";
import type { KitSection } from "../registry";

function Fields() {
	return (
		<div
			className="ks-stack"
			style={{ "--gap": "var(--sp-9)" } as CSSProperties}
		>
			<KitSub
				title={m.ui_inputs_kit_comp_forms()}
				note={m.ui_inputs_kit_comp_forms_note()}
			>
				<div className="kit-demo">
					<div className="av-form-grid">
						<Field
							label={m.ui_inputs_kit_form_name()}
							hint={m.ui_inputs_kit_form_name_help()}
						>
							<Input type="text" defaultValue={sampleName} />
						</Field>
						<Field label={m.ui_inputs_kit_form_search()}>
							<SearchInput
								placeholder={m.ui_inputs_kit_form_search_placeholder()}
							/>
						</Field>
						<Field
							label={m.ui_inputs_kit_form_feed_url()}
							error={m.ui_inputs_kit_form_feed_error()}
						>
							<Input type="url" defaultValue={sampleFeedUrl} />
						</Field>
						<Field
							label={m.ui_inputs_kit_form_email()}
							hint={m.ui_inputs_kit_form_email_help()}
							disabled
						>
							<Input type="email" defaultValue={sampleEmail} />
						</Field>
						<Field label={m.ui_inputs_kit_form_language()}>
							<Select
								defaultValue="vi"
								options={[
									{ value: "vi", label: m.ui_inputs_kit_lang_vi() },
									{ value: "en", label: m.ui_inputs_kit_lang_en() },
								]}
							/>
						</Field>
						<Field label={m.ui_inputs_kit_form_focused()}>
							<Input
								type="text"
								defaultValue={sampleFocusedText}
								className="is-focus"
							/>
						</Field>
						<Field
							label={m.ui_inputs_kit_form_api_key()}
							hint={m.ui_inputs_kit_form_api_key_help()}
						>
							<InputWithEnd
								mono
								readOnly
								defaultValue={sampleApiKey}
								end={
									<Button size="sm" variant="ghost" iconStart="copy">
										{m.ui_inputs_kit_btn_copy()}
									</Button>
								}
							/>
						</Field>
						<Field label={m.ui_inputs_kit_form_note()} optional>
							<Textarea placeholder={m.ui_inputs_kit_form_note_placeholder()} />
						</Field>
					</div>
				</div>
			</KitSub>
		</div>
	);
}

export const kitSection: KitSection = {
	id: "inputs-fields",
	order: 72,
	titleKey: m.ui_inputs_kit_group_inputs,
	Section: Fields,
};
