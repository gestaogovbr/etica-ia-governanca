"use client";

import type { ReportModel, ReportRow, ReportSection } from "./reportModel";
import { RISK_LEVEL_STYLES } from "./types";
import { barColor } from "./reportTokens";
import SafeLink from "@/components/common/SafeLink";
import styles from "./ResultReport.module.css";

// Anotações no relatório: "SUA RESPOSTA" e "Informações gerais" abrem o painel ao lado.
export type ReportAnnotationsUi = {
	countsByCode: Record<string, number>;
	canAdd: boolean;
	generalCount: number;
	generalNavigable: boolean;
	onOpenQuestion: (code: string) => void;
	onOpenGeneral: () => void;
	include: boolean;
	onIncludeChange: (value: boolean) => void;
	// include: "Incluir anotações"; openCount: "{n} anotações abertas".
	labels: { include: string; openCount: string };
};

export type ReportConfigurationUi = { show: boolean; onChange: (value: boolean) => void; label: string };

type Props = {
	model: ReportModel;
	isExporting: boolean;
	onExport: () => void;
	annotations?: ReportAnnotationsUi | null;
	configuration?: ReportConfigurationUi | null;
};

// Rótulo "SUA RESPOSTA": vira âncora (botão) quando há anotações ou quando se pode registrar.
const AnswerLabel = ({ code, label, annotations }: { code: string; label: string; annotations?: ReportAnnotationsUi | null }) => {
	const count = annotations?.countsByCode[code] ?? 0;
	if (!annotations || (!annotations.canAdd && count === 0)) {
		return <span className={`${styles.label} ${styles.labelInline}`}>{label}</span>;
	}
	return (
		<button
			type="button"
			className={`${styles.label} ${styles.labelInline} ${styles.anchor} ${count > 0 ? styles.anchorActive : ""}`}
			aria-haspopup="dialog"
			aria-label={`${label}: ${annotations.labels.openCount.replace("{n}", String(count))}`}
			onClick={() => annotations.onOpenQuestion(code)}
		>
			{label}
			{count > 0 && (
				<span className={styles.bubble} aria-hidden="true">
					{count}
				</span>
			)}
		</button>
	);
};

const RowQuestions = ({
	row,
	yourAnswer,
	criticalTag,
	annotations,
}: {
	row: ReportRow;
	yourAnswer: string;
	criticalTag: string;
	annotations?: ReportAnnotationsUi | null;
}) => (
	<>
		{row.questions.map((question, index) => (
			<div key={`${row.key}-${index}`}>
				<p className={styles.question}>
					{question.configCode ? <span className={styles.code}>[{question.configCode}] </span> : null}
					{question.questionText}
				</p>
				{question.answers.length > 1 ? (
					<div className={styles.answer}>
						<AnswerLabel code={question.questionCode} label={yourAnswer} annotations={annotations} />
						<ul className={styles.answerList}>
							{question.answers.map((answer, answerIndex) => (
								<li key={answerIndex}>{answer}</li>
							))}
						</ul>
						{question.criticalTrigger && <span className={`${styles.tag} ${styles.tagCritical}`}>{criticalTag}</span>}
					</div>
				) : (
					<p className={styles.answer}>
						<AnswerLabel code={question.questionCode} label={yourAnswer} annotations={annotations} />
						{question.answers[0] ?? ""}
						{question.criticalTrigger && <span className={`${styles.tag} ${styles.tagCritical}`}>{criticalTag}</span>}
					</p>
				)}
				{question.pointsText ? <p className={styles.points}>{question.pointsText}</p> : null}
			</div>
		))}
	</>
);

const Texts = ({ texts, fallback }: { texts: string[]; fallback?: string }) => {
	if (!texts.length) return fallback ? <p className={styles.muted}>{fallback}</p> : null;
	if (texts.length === 1) return <p>{texts[0]}</p>;
	return (
		<ul className={styles.textList}>
			{texts.map((text, index) => (
				<li key={index}>{text}</li>
			))}
		</ul>
	);
};

const SectionTable = ({
	section,
	questionColumn,
	valueColumn,
	yourAnswer,
	supportMaterial,
	noRecommendation,
	variant,
	criticalTag,
	annotations,
}: {
	section: ReportSection;
	questionColumn: string;
	valueColumn: string;
	yourAnswer: string;
	supportMaterial?: string;
	noRecommendation?: string;
	variant: "gap" | "practice";
	criticalTag: string;
	annotations?: ReportAnnotationsUi | null;
}) => (
	<div>
		<div className={styles.sectionTitle}>
			<h3 className={styles.h3}>{section.sessionName}</h3>
			{section.scoreText && <span className={styles.score}>{section.scoreText}</span>}
		</div>
		<table className={styles.table}>
			<thead>
				<tr>
					<th className={styles.colQ}>{questionColumn}</th>
					<th className={styles.colR}>{valueColumn}</th>
				</tr>
			</thead>
			<tbody>
				{section.rows.map((row) => (
					<tr key={row.key}>
						<td className={styles.colQ}>
							<RowQuestions row={row} yourAnswer={yourAnswer} criticalTag={criticalTag} annotations={annotations} />
						</td>
						<td className={`${styles.colR} ${variant === "gap" ? styles.tdR : styles.tdOk}`}>
							<Texts texts={row.texts} fallback={noRecommendation} />
							{variant === "gap" && row.resources.length > 0 && supportMaterial && (
								<div className={styles.support}>
									<span className={styles.label}>{supportMaterial}</span>
									<ul className={styles.plainList}>
										{row.resources.map((resource) => (
											<li key={resource.url}>
												<SafeLink url={resource.url}>{resource.text || resource.url}</SafeLink>
											</li>
										))}
									</ul>
								</div>
							)}
						</td>
					</tr>
				))}
			</tbody>
		</table>
	</div>
);

export default function ResultReport({ model, isExporting, onExport, annotations, configuration }: Props) {
	const riskStyle = model.generalInfo.risk.badgeKey ? RISK_LEVEL_STYLES[model.generalInfo.risk.badgeKey] : undefined;

	return (
		<div className={styles.report}>
			<section className={styles.hero}>
				<p className={styles.eyebrow}>{model.header.eyebrow}</p>
				<h1 className={styles.title}>
					<span>{model.header.title}</span>
					<span className={styles.levelLine}>{model.header.levelLine}</span>
				</h1>
				{model.header.lead && <p className={styles.lead}>{model.header.lead}</p>}

				<div className={styles.infoPanel}>
					<h2 className={styles.infoTitle}>
						{annotations?.generalNavigable ? (
							<button
								type="button"
								className={`${styles.infoAnchor} aie-icon-text`}
								aria-haspopup="dialog"
								aria-label={`${model.generalInfo.title}: ${annotations.labels.openCount.replace("{n}", String(annotations.generalCount))}`}
								onClick={annotations.onOpenGeneral}
							>
								{model.generalInfo.title}
								{/* Mesmo ícone do [Anotar], em branco como o título. */}
								<i className="fas fa-comment-alt" aria-hidden="true"></i>
								{annotations.generalCount > 0 && (
									<span className={styles.bubble} aria-hidden="true">
										{annotations.generalCount}
									</span>
								)}
							</button>
						) : (
							model.generalInfo.title
						)}
					</h2>
					<div className={styles.infoGrid}>
						{model.generalInfo.rows.map((row) => (
							<div key={row.key} className={row.wide ? styles.infoWide : undefined}>
								<span className={`${styles.label} ${styles.labelLight}`}>{row.label}</span>
								<div className={styles.infoValue}>{row.value}</div>
							</div>
						))}
						<div>
							<span className={`${styles.label} ${styles.labelLight}`}>{model.generalInfo.risk.label}</span>
							<div className={styles.infoValue}>
								{riskStyle ? (
									<span className={`${styles.badge} ${riskStyle.badge}`}>{model.generalInfo.risk.value}</span>
								) : (
									model.generalInfo.risk.value
								)}
							</div>
						</div>
					</div>
					{model.generalInfo.anonymousNote && <p className={styles.note}>{model.generalInfo.anonymousNote}</p>}
				</div>
			</section>

			<div className={styles.kpis}>
				<div className={styles.kpi}>
					<span className={styles.label}>{model.kpis.score.label}</span>
					<div className={styles.big}>
						{model.kpis.score.value} <span className={styles.unit}>{model.kpis.score.unit}</span>
					</div>
					<div className={styles.sub}>{model.kpis.score.sub}</div>
				</div>
				<div className={styles.kpi}>
					<span className={styles.label}>{model.kpis.percentage.label}</span>
					<div className={styles.big}>{model.kpis.percentage.value}</div>
					<div className={styles.sub}>{model.kpis.percentage.sub}</div>
				</div>
				<div className={`${styles.kpi} ${styles.kpiInfo}`}>
					<span className={styles.label}>{model.kpis.advice.label}</span>
					<p className={styles.kpiText}>{model.kpis.advice.text}</p>
				</div>
			</div>

			<div className={styles.actions}>
				<button type="button" onClick={onExport} disabled={isExporting} className="br-button secondary">
					{isExporting ? model.actions.exportingLabel : model.actions.exportLabel}
				</button>
				{annotations && (
					<div className={`br-checkbox ${styles.actionCheck}`}>
						<input
							id="report-include-annotations"
							type="checkbox"
							checked={annotations.include}
							onChange={(event) => annotations.onIncludeChange(event.target.checked)}
						/>
						<label htmlFor="report-include-annotations">{annotations.labels.include}</label>
					</div>
				)}
				{configuration && (
					<div className={`br-switch aie-config-switch ${styles.actionSwitch}`}>
						<input
							id="report-show-configuration"
							type="checkbox"
							checked={configuration.show}
							onChange={(event) => configuration.onChange(event.target.checked)}
						/>
						<label htmlFor="report-show-configuration" className="aie-config-label">
							{configuration.label}
						</label>
					</div>
				)}
			</div>

			{model.gap && (
				<section className={styles.block}>
					<h2 className={styles.h2}>{model.gap.title}</h2>
					<p className={styles.muted}>{model.gap.description}</p>
					{model.gap.sections.length ? (
						model.gap.sections.map((section) => (
							<SectionTable
								key={`gap-${section.sessionCode}`}
								section={section}
								questionColumn={model.gap!.questionColumn}
								valueColumn={model.gap!.valueColumn}
								yourAnswer={model.gap!.yourAnswer}
								supportMaterial={model.gap!.supportMaterial}
								noRecommendation={model.gap!.noRecommendation}
								variant="gap"
								criticalTag={model.gap!.criticalTag}
								annotations={annotations}
							/>
						))
					) : (
						<p className={styles.muted} style={{ marginTop: 16 }}>
							{model.gap.empty}
						</p>
					)}
				</section>
			)}

			{model.practices && (
				<section className={styles.block}>
					<h2 className={styles.h2}>{model.practices.title}</h2>
					<p className={styles.muted}>{model.practices.description}</p>
					{model.practices.sections.length ? (
						model.practices.sections.map((section) => (
							<SectionTable
								key={`practice-${section.sessionCode}`}
								section={section}
								questionColumn={model.practices!.questionColumn}
								valueColumn={model.practices!.valueColumn}
								yourAnswer={model.practices!.yourAnswer}
								variant="practice"
								criticalTag={model.practices!.criticalTag}
								annotations={annotations}
							/>
						))
					) : (
						<p className={styles.muted} style={{ marginTop: 16 }}>
							{model.practices.empty}
						</p>
					)}
				</section>
			)}

			{model.legacyRecommendations && (
				<section className={styles.block}>
					<h2 className={styles.h2}>{model.legacyRecommendations.title}</h2>
					<ul className={styles.plainList}>
						{model.legacyRecommendations.items.map((item, index) => (
							<li key={index}>{item}</li>
						))}
					</ul>
				</section>
			)}

			<section className={styles.block}>
				<h2 className={styles.h2}>{model.performance.title}</h2>
				<p className={styles.muted}>{model.performance.description}</p>
				<div style={{ marginTop: 20 }}>
					{model.performance.items.length ? (
						model.performance.items.map((item) => (
							<div key={item.name} className={styles.bar}>
								<div className={styles.barRow}>
									<span className={styles.barName}>{item.name}</span>
									<span className={styles.barPct}>{item.pctText}</span>
								</div>
								<div className={styles.track}>
									<div className={styles.fill} style={{ width: `${item.pct}%`, background: barColor(item.pct) }} />
								</div>
								<div className={styles.pts}>{item.pointsText}</div>
							</div>
						))
					) : (
						<p className={styles.muted}>{model.performance.empty}</p>
					)}
				</div>
			</section>

			{model.resources && (
				<section className={styles.block}>
					<h2 className={styles.h2}>{model.resources.title}</h2>
					<p className={styles.muted}>{model.resources.description}</p>
					{model.resources.groups.map((group, groupIndex) => (
						<div key={`${group.sessionName ?? "legacy"}-${groupIndex}`} className={styles.resourceGroup}>
							{group.sessionName && <h4>{group.sessionName}</h4>}
							<ul className={styles.plainList}>
								{group.items.map((item, index) => (
									<li key={`${item.url ?? item.text}-${index}`}>
										{item.url ? (
											<SafeLink url={item.url}>{item.text}</SafeLink>
										) : (
											item.text
										)}
									</li>
								))}
							</ul>
						</div>
					))}
				</section>
			)}

			<section className={styles.block}>
				<h2 className={styles.h2}>{model.scale.title}</h2>
				<p className={styles.muted}>{model.scale.description}</p>
				<table className={styles.scale}>
					<tbody>
						{model.scale.rows.map((row, index) => (
							<tr key={`${row.title}-${index}`} className={row.active ? styles.scaleCurrent : undefined}>
								<td className={styles.scaleLevel}>{row.title}</td>
								<td className={styles.scaleTitle}>
									{row.subtitle}
									{row.active && <span className={styles.tag}>{model.scale.tag}</span>}
								</td>
								<td className={styles.scaleBand}>{row.band}</td>
								<td>{row.description}</td>
							</tr>
						))}
					</tbody>
				</table>
				{model.scale.note && <p className={styles.scaleNote}>{model.scale.note}</p>}
			</section>
		</div>
	);
}
