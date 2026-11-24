import type { ReactNode } from "react";
import { Icon } from "#/components/icon/icon";
import { consentTerms, outcome } from "#/features/auth/consent-terms";
import { m } from "#/i18n/paraglide/messages.js";
import "#/components/ui/display/display.css";
import "./landing.css";

/** The terms version stays on one line: it never breaks at its hyphen. */
export function withVersion(text: string, version: string): ReactNode {
	const index = version ? text.indexOf(version) : -1;
	if (index < 0) return text;
	return (
		<>
			{text.slice(0, index)}
			<span className="wl-version">{version}</span>
			{text.slice(index + version.length)}
		</>
	);
}

type Row = { what: string; sub?: ReactNode; off: ReactNode; on: ReactNode };

/** One item reads as plain text; two or more as a list. */
function listOf(items: { label: () => string }[]): ReactNode {
	if (items.length === 1) return items[0].label();
	return (
		<ul className="wl-privacy__list">
			{items.map((item) => (
				<li key={item.label()}>{item.label()}</li>
			))}
		</ul>
	);
}

function rows(): Row[] {
	const terms = consentTerms;
	return [
		{
			what: m.landing_privacy_sum(),
			off: outcome(terms.withoutConsent()).body,
			on: outcome(terms.withConsent()).body,
		},
		{
			what: m.landing_privacy_choices(),
			sub: listOf(terms.choicesKept),
			off: m.landing_privacy_kept(),
			on: m.landing_privacy_kept(),
		},
		{
			what: m.landing_privacy_data(),
			off: m.landing_privacy_data_off(),
			on: listOf(terms.dataCollected),
		},
		...terms.purposes.map((purpose) => ({
			what: purpose.label(),
			off: m.landing_privacy_own(),
			on: purpose.detail(),
		})),
	];
}

/**
 * The privacy section: what changes when a visitor opts in. Wide, a three-column table; narrow
 * (the side column under 520 px, so every phone), one block per row. CSS shows exactly one of
 * the two, so only one is announced.
 */
export function PrivacySection() {
	const terms = consentTerms;
	const all = rows();
	return (
		<section
			className="wl-sec wl-privacy"
			id="wl-privacy"
			aria-labelledby="wl-privacy-h"
		>
			<div className="wl-wrap wl-split">
				<div className="wl-split__text">
					<h2 className="wl-h2" id="wl-privacy-h">
						{m.landing_privacy_h2()}
					</h2>
					<p className="wl-lead">
						{withVersion(
							m.landing_privacy_text({ version: terms.version }),
							terms.version,
						)}
					</p>
					<p className="wl-body">{m.landing_privacy_ai()}</p>
				</div>
				<div className="wl-privacy__side">
					<div className="table-wrap wl-privacy__table">
						<table className="table">
							<caption id="wl-privacy-cap" className="wl-privacy__cap">
								{m.landing_privacy_cap()}
							</caption>
							<thead>
								<tr>
									<th scope="col">
										<span className="sr-only">
											{m.landing_privacy_col_what()}
										</span>
									</th>
									<th scope="col">{m.landing_privacy_col_off()}</th>
									<th scope="col">{m.landing_privacy_col_on()}</th>
								</tr>
							</thead>
							<tbody>
								{all.map((row) => (
									<tr key={row.what}>
										<th scope="row">
											<span className="wl-privacy__what">{row.what}</span>
											{row.sub}
										</th>
										<td>{row.off}</td>
										<td>{row.on}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
					<div className="wl-pv">
						<h3 className="wl-privacy__cap" id="wl-pv-h">
							{m.landing_privacy_cap()}
						</h3>
						<ul className="wl-pv__rows" aria-labelledby="wl-pv-h">
							{all.map((row) => (
								<li key={row.what} className="wl-pv__row">
									<div className="wl-pv__what">{row.what}</div>
									{row.sub}
									<div className="wl-pv__side">
										<span className="wl-pv__k">{`${m.landing_privacy_col_off()}:`}</span>{" "}
										{row.off}
									</div>
									<div className="wl-pv__side wl-pv__side--on">
										<Icon name="arrow-right" size={14} />
										<span>
											<span className="wl-pv__k">{`${m.landing_privacy_col_on()}:`}</span>{" "}
											{row.on}
										</span>
									</div>
								</li>
							))}
						</ul>
					</div>
					<p className="wl-privacy__note">{terms.choicesNote()}</p>
					<div className="wl-privacy__after">
						<h3 className="wl-privacy__h">{m.landing_privacy_unaffected()}</h3>
						<ul className="wl-privacy__list">
							{terms.notAffected.map((item) => (
								<li key={item.id}>{item.label()}</li>
							))}
						</ul>
						<p className="wl-privacy__withdraw">{terms.withdraw()}</p>
					</div>
				</div>
			</div>
		</section>
	);
}
