// Modelo de apresentação do relatório de resultado. Único para a tela (HTML)
// e para o PDF (react-pdf): textos já traduzidos, números já formatados,
// questões agrupadas por seção/recomendação. Os dois renderizadores só
// decidem marcação e estilo.
import type {
	ClassificationLevelConfig,
	FinalClassificationResult,
	OptionResource,
	QuestionFeedbackItem,
} from "./types";

export type ReportRowQuestion = {
	questionCode: string;
	questionText: string;
	answers: string[];
	criticalTrigger: boolean;
	// Preenchidos por applyReportExtras: código ("Mostrar configuração"), pontos (admin) e, no
	// PDF, o selo "Anotações (n)" junto a "SUA RESPOSTA", que leva à seção "Anotações".
	configCode?: string | null;
	pointsText?: string | null;
	annotationsBadge?: string | null;
};

// Seção "Anotações" do PDF (só com "Incluir anotações"): tópicos abertos por questão e as
// respostas de texto livre fora da Classificação de Risco.
export type ReportAppendixEntry = {
	author: string;
	date: string;
	// Texto em trechos; href = link https seguro.
	segments: Array<{ text: string; href: string | null }>;
	// Links de anotações antigas que não estão no texto.
	links: Array<{ label: string | null; url: string }>;
};

export type ReportAppendixThread = { root: ReportAppendixEntry; replies: ReportAppendixEntry[] };

/**
 * Destinos internos do PDF: "anot-<código>" (bloco da questão na seção "Anotações") e
 * "ret-<código>" (volta ao selo da questão no relatório; o exportPdf aponta para a posição do
 * selo). "anotacoes" é o início da seção. Só letras, dígitos, "_" e "-".
 */
export const PDF_APPENDIX_ANCHOR = "anotacoes";
export const pdfAnchorName = (prefix: "anot" | "ret", code: string) => `${prefix}-${code.replace(/[^A-Za-z0-9_-]/g, "_")}`;
// Volta das respostas de texto livre: ao selo de "Informações gerais".
export const PDF_FREE_TEXTS_CODE = "__textos";

export type ReportAnnotationsAppendix = {
	title: string;
	exportedAt: string;
	backLabel: string;
	groups: Array<{
		code: string;
		questionLine: string;
		sessionName: string | null;
		answerLine: string | null;
		threads: ReportAppendixThread[];
	}>;
	freeTexts: { title: string; items: Array<{ code: string; questionLine: string; answer: string }> } | null;
};

export type ReportRow = {
	key: string;
	questions: ReportRowQuestion[];
	// Coluna da direita: recomendações (análise de lacunas) ou práticas reconhecidas.
	texts: string[];
	resources: OptionResource[];
};

export type ReportSection = {
	sessionCode: string;
	sessionName: string;
	scoreText: string | null;
	rows: ReportRow[];
};

export type ReportModel = {
	lang: string;
	locale: string;
	header: { eyebrow: string; title: string; levelLine: string; lead: string };
	generalInfo: {
		title: string;
		rows: Array<{ key: string; label: string; value: string; wide?: boolean }>;
		risk: { label: string; value: string; badgeKey: string | null };
		anonymousNote: string | null;
		// Selo do PDF junto ao título, que leva à seção "Anotações" (applyReportExtras).
		annotationsBadge?: string | null;
	};
	kpis: {
		score: { label: string; value: string; unit: string; sub: string };
		percentage: { label: string; value: string; sub: string };
		advice: { label: string; text: string };
	};
	actions: { exportLabel: string; exportingLabel: string };
	gap: {
		title: string;
		description: string;
		empty: string;
		questionColumn: string;
		valueColumn: string;
		yourAnswer: string;
		supportMaterial: string;
		noRecommendation: string;
		criticalTag: string;
		sections: ReportSection[];
	} | null;
	practices: {
		title: string;
		description: string;
		empty: string;
		questionColumn: string;
		valueColumn: string;
		yourAnswer: string;
		criticalTag: string;
		sections: ReportSection[];
	} | null;
	// Resumos antigos (sem questionFeedback): lista sintética de recomendações.
	legacyRecommendations: { title: string; items: string[] } | null;
	performance: {
		title: string;
		description: string;
		empty: string;
		items: Array<{ name: string; pct: number; pctText: string; pointsText: string }>;
	};
	resources: {
		title: string;
		description: string;
		groups: Array<{ sessionName: string | null; items: Array<{ text: string; url?: string | null }> }>;
	} | null;
	scale: {
		title: string;
		description: string;
		tag: string;
		// band: faixa de aderência/pontuação derivada dos limiares cadastrados.
		rows: Array<{ title: string; subtitle: string; band: string; description: string; active: boolean }>;
		// Regras de gatilho crítico (quando o perfil as define) + contagem nesta avaliação.
		note: string | null;
	};
	print: {
		header: string;
		footerLeft: string;
		pageOf: (page: number, total: number) => string;
		fileName: string;
	};
	// Só no PDF, com "Incluir anotações" (applyReportExtras).
	annotationsAppendix?: ReportAnnotationsAppendix | null;
};

const LOCALES: Record<string, string> = { pt: "pt-BR", en: "en-US", es: "es-ES", fr: "fr-FR" };

export const sanitizeReportFileName = (value?: string | null) => {
	const base = String(value || "")
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/[^a-zA-Z0-9-_ ]+/g, "")
		.trim()
		.replace(/\s+/g, "-")
		.toLowerCase();
	return base || "resultado-aie";
};

const cleanText = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const formatDate = (value: string | null | undefined, locale: string) => {
	if (!value) return "";
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(locale);
};

export function buildReportModel(params: {
	result: FinalClassificationResult;
	levels: ClassificationLevelConfig[];
	t: (key: string) => string;
	lang: string;
	anonymousMode: boolean;
}): ReportModel {
	const { result, levels, t, lang, anonymousMode } = params;
	const locale = LOCALES[lang] ?? "pt-BR";
	const fmt2 = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
	const fmt1 = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
	const points = t("responses.report.points");
	const notInformed = t("responses.general_info.not_informed");
	const generalInfo = result.generalInfo;

	// ---- Informações gerais ----
	const riskLabel = cleanText(generalInfo?.riskLevel?.label);
	const riskScore = generalInfo?.riskLevel?.score;
	const hasRiskScore = typeof riskScore === "number" && Number.isFinite(riskScore);
	const risk = {
		label: t("responses.general_info.risk_level"),
		value: riskLabel
			? `${riskLabel}${hasRiskScore ? ` · ${fmt1.format(riskScore as number)} ${points}` : ""}`
			: hasRiskScore
				? `${fmt1.format(riskScore as number)} ${points}`
				: notInformed,
		badgeKey: riskLabel || null,
	};
	const projectName = cleanText(generalInfo?.projectName) || cleanText(result.projectName);
	const organization = cleanText(generalInfo?.organization);
	const evaluatedAt = formatDate(generalInfo?.evaluatedAt, locale);

	// ---- Agrupamentos da análise de lacunas / boas práticas ----
	const sectionOrder = result.sectionPerformance.map((section) => section.sessionCode);
	const sectionIndex = (code: string) => {
		const index = sectionOrder.indexOf(code);
		return index === -1 ? Number.MAX_SAFE_INTEGER : index;
	};
	const scoreTextFor = (sessionCode: string) => {
		const section = result.sectionPerformance.find((item) => item.sessionCode === sessionCode);
		if (!section || !(section.maxScore > 0)) return null;
		return `${fmt2.format(section.score)} / ${fmt2.format(section.maxScore)} ${points} · ${fmt1.format(section.percentage)}%`;
	};
	const groupBySection = (items: QuestionFeedbackItem[], toRows: (items: QuestionFeedbackItem[]) => ReportRow[]) => {
		const groups = new Map<string, { sessionCode: string; sessionName: string; items: QuestionFeedbackItem[] }>();
		items.forEach((item) => {
			const group = groups.get(item.sessionCode) ?? { sessionCode: item.sessionCode, sessionName: item.sessionName, items: [] };
			group.items.push(item);
			groups.set(item.sessionCode, group);
		});
		return Array.from(groups.values())
			.sort((a, b) => sectionIndex(a.sessionCode) - sectionIndex(b.sessionCode))
			.map<ReportSection>((group) => ({
				sessionCode: group.sessionCode,
				sessionName: group.sessionName,
				scoreText: scoreTextFor(group.sessionCode),
				rows: toRows(group.items),
			}));
	};
	// Questões com a mesma recomendação viram uma linha só.
	const gapRows = (items: QuestionFeedbackItem[]): ReportRow[] => {
		const rows = new Map<string, ReportRow>();
		items.forEach((item) => {
			const key = item.recommendations.length ? item.recommendations.join("\n") : `q:${item.questionCode}`;
			const row = rows.get(key) ?? { key, questions: [], texts: item.recommendations, resources: [] };
			row.questions.push({
				questionCode: item.questionCode,
				questionText: item.questionText,
				answers: item.answers,
				criticalTrigger: !!item.criticalTrigger,
			});
			item.resources.forEach((resource) => {
				if (resource?.url && !row.resources.some((existing) => existing.url === resource.url)) row.resources.push(resource);
			});
			rows.set(key, row);
		});
		return Array.from(rows.values());
	};
	const practiceRows = (items: QuestionFeedbackItem[]): ReportRow[] =>
		items.map((item) => ({
			key: `q:${item.questionCode}`,
			questions: [
				{
					questionCode: item.questionCode,
					questionText: item.questionText,
					answers: item.answers,
					criticalTrigger: !!item.criticalTrigger,
				},
			],
			texts: item.bestPractices,
			resources: [],
		}));

	const hasFeedback = Array.isArray(result.questionFeedback);
	const feedback = result.questionFeedback ?? [];

	// ---- Recursos de capacitação/apoio ----
	let resources: ReportModel["resources"] = null;
	if (Array.isArray(result.learningResources)) {
		const groups = new Map<string, { sessionName: string | null; items: Array<{ text: string; url?: string | null }> }>();
		result.learningResources.forEach((item) => {
			const group = groups.get(item.sessionCode) ?? { sessionName: item.sessionName, items: [] };
			group.items.push({ text: item.text, url: item.url ?? null });
			groups.set(item.sessionCode, group);
		});
		const list = Array.from(groups.values());
		resources = list.length
			? { title: t("responses.report.resources"), description: t("responses.report.resources.description"), groups: list }
			: null;
	} else if (Array.isArray(result.learningPaths) && result.learningPaths.length) {
		// Resumo antigo: strings "Seção: texto" derivadas de ethical_principles.
		resources = {
			title: t("responses.report.resources"),
			description: t("responses.report.resources.description"),
			groups: [{ sessionName: null, items: result.learningPaths.map((text) => ({ text })) }],
		};
	}

	// Relatórios novos guardam a escala com que foram gerados (result.levels); resumos
	// antigos usam os níveis vivos passados pelo chamador.
	const orderedLevels = (result.levels?.length ? result.levels : levels)
		.slice()
		.sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

	// ---- Faixas da escala (mesma ordem de avaliação de buildFinalClassification:
	// gatilhos críticos primeiro; depois, nível a nível, pontuação absoluta e
	// percentual, ambos exclusivos; o primeiro que casar vence) ----
	const toNumber = (value: unknown): number | null => {
		if (value === null || typeof value === "undefined" || value === "") return null;
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	};
	const fmtBand = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
	const fill = (template: string, values: Record<string, string>) =>
		Object.entries(values).reduce((acc, [key, value]) => acc.split(`{${key}}`).join(value), template);
	let previousPercentage: number | null = null;
	const scaleRows = orderedLevels.map((level) => {
		const maxPercentage = toNumber(level.max_percentage);
		const maxScore = toNumber(level.max_score);
		const parts: string[] = [];
		if (maxScore !== null) {
			parts.push(fill(t("responses.report.scale.band_score_below"), { score: fmtBand.format(maxScore) }));
		}
		if (maxPercentage !== null) {
			parts.push(
				previousPercentage === null
					? fill(t("responses.report.scale.band_below"), { max: fmtBand.format(maxPercentage) })
					: fill(t("responses.report.scale.band_between"), {
						min: fmtBand.format(previousPercentage),
						max: fmtBand.format(maxPercentage),
					})
			);
			previousPercentage = maxPercentage;
		}
		if (!parts.length) {
			parts.push(
				previousPercentage !== null
					? fill(t("responses.report.scale.band_from"), { min: fmtBand.format(previousPercentage) })
					: t("responses.report.scale.band_default")
			);
		}
		return {
			title: level.title,
			subtitle: level.subtitle,
			band: parts.join(t("responses.report.scale.band_or")),
			description: level.description,
			active: level.display_order === result.level || level.level_key === result.levelKey,
		};
	});
	// Regras de gatilho crítico: o primeiro nível (na ordem) cujo limiar for atingido vence,
	// então um nível posterior só vale até (limiar anterior - 1).
	const triggerRules: string[] = [];
	let smallerEarlierThreshold: number | null = null;
	orderedLevels.forEach((level) => {
		const threshold = toNumber(level.critical_trigger_threshold);
		if (threshold === null) return;
		if (smallerEarlierThreshold !== null && smallerEarlierThreshold > threshold) {
			const upper = smallerEarlierThreshold - 1;
			triggerRules.push(
				upper === threshold
					? fill(t("responses.report.scale.triggers_rule_exact"), { level: level.title, n: String(threshold) })
					: fill(t("responses.report.scale.triggers_rule_range"), { level: level.title, min: String(threshold), max: String(upper) })
			);
		} else {
			triggerRules.push(fill(t("responses.report.scale.triggers_rule_min"), { level: level.title, n: String(threshold) }));
		}
		smallerEarlierThreshold = smallerEarlierThreshold === null ? threshold : Math.min(smallerEarlierThreshold, threshold);
	});
	const scaleNote = triggerRules.length
		? [
			fill(t("responses.report.scale.triggers_note"), { rules: triggerRules.join("; ") }),
			typeof result.criticalTriggerCount === "number"
				? fill(t("responses.report.scale.triggers_count"), { n: String(result.criticalTriggerCount) })
				: "",
		]
			.filter(Boolean)
			.join(" ")
		: null;

	const footerParts = anonymousMode
		? [t("responses.report.anonymous_footer")]
		: [projectName, organization, evaluatedAt ? `${t("responses.report.evaluated_at")} ${evaluatedAt}` : ""].filter(Boolean);
	const pageOfTemplate = t("responses.report.page_of");

	return {
		lang,
		locale,
		header: {
			eyebrow: t("responses.report.eyebrow"),
			title: t("responses.title_classification"),
			levelLine: `${result.levelTitle} · ${result.levelSubtitle}`,
			lead: result.description,
		},
		generalInfo: {
			title: t("responses.general_info"),
			rows: [
				{ key: "project", label: t("responses.general_info.project"), value: projectName || notInformed },
				{ key: "organization", label: t("responses.general_info.organization"), value: organization || notInformed },
				{ key: "purpose", label: t("responses.general_info.purpose"), value: cleanText(generalInfo?.purpose) || notInformed, wide: true },
				{ key: "date", label: t("responses.general_info.date"), value: evaluatedAt || notInformed },
			],
			risk,
			anonymousNote: generalInfo?.anonymous ? t("responses.general_info.anonymous") : null,
		},
		kpis: {
			score: {
				label: t("responses.score_reference"),
				value: fmt2.format(result.score),
				unit: points,
				sub: `${t("responses.of")} ${fmt2.format(result.maxScore)} ${t("responses.score_possible")}`,
			},
			percentage: {
				label: t("responses.percentage"),
				value: `${fmt1.format(result.percentage)}%`,
				sub: t("responses.consolidated_performance"),
			},
			advice: { label: t("responses.recommendation"), text: result.advice },
		},
		actions: {
			exportLabel: t("responses.button_export"),
			exportingLabel: t("responses.button_exporting"),
		},
		gap: hasFeedback
			? {
				title: t("responses.report.gap_analysis"),
				description: t("responses.report.gap_analysis.description"),
				empty: t("responses.report.gap_analysis.empty"),
				questionColumn: t("responses.related_questions"),
				valueColumn: t("responses.recommendation_label"),
				yourAnswer: t("responses.your_answer"),
				supportMaterial: t("responses.support_material"),
				noRecommendation: t("responses.report.gap_analysis.no_recommendation"),
				criticalTag: t("responses.report.critical_trigger_tag"),
				sections: groupBySection(feedback.filter((item) => item.kind === "attention"), gapRows),
			}
			: null,
		practices: hasFeedback
			? {
				title: t("responses.best_practices"),
				description: t("responses.best_practices.description"),
				empty: t("responses.best_practices.empty"),
				questionColumn: t("responses.related_questions"),
				valueColumn: t("responses.report.recognized_practice"),
				yourAnswer: t("responses.your_answer"),
				criticalTag: t("responses.report.critical_trigger_tag"),
				sections: groupBySection(feedback.filter((item) => item.kind === "positive"), practiceRows),
			}
			: null,
		legacyRecommendations: hasFeedback
			? null
			: { title: t("responses.improvement_recommendations"), items: result.recommendations ?? [] },
		performance: {
			title: t("responses.section_performance_visual.title"),
			description: t("responses.section_performance_visual.description"),
			empty: t("responses.section_none_evaluated"),
			items: result.sectionPerformance
				.filter((section) => section.maxScore > 0)
				.map((section) => ({
					name: section.sessionName,
					pct: Math.max(0, Math.min(100, section.percentage)),
					pctText: `${fmt1.format(section.percentage)}%`,
					pointsText: `${fmt2.format(section.score)} / ${fmt2.format(section.maxScore)} ${points}`,
				})),
		},
		resources,
		scale: {
			title: t("responses.ethical_maturity_scale"),
			description: t("responses.report.scale.description"),
			tag: t("responses.report.scale.your_project"),
			rows: scaleRows,
			note: scaleNote,
		},
		print: {
			header: t("responses.report.header"),
			footerLeft: footerParts.join(" · "),
			pageOf: (page, total) => pageOfTemplate.replace("{page}", String(page)).replace("{total}", String(total)),
			fileName: `${sanitizeReportFileName(projectName)}.pdf`,
		},
	};
}

/** Códigos das questões que aparecem em "SUA RESPOSTA" (lacunas e boas práticas). */
export const reportTableCodes = (model: ReportModel): Set<string> => {
	const codes = new Set<string>();
	[model.gap, model.practices].forEach((block) =>
		block?.sections.forEach((section) =>
			section.rows.forEach((row) => row.questions.forEach((question) => codes.add(question.questionCode)))
		)
	);
	return codes;
};

export type ReportExtras = {
	showCode: boolean;
	// Texto já formatado ("Pontos: 1,0"), só para admin com a configuração ligada.
	pointsByCode?: Record<string, string> | null;
	badgesByCode?: Record<string, string> | null;
	generalBadge?: string | null;
	appendix?: ReportAnnotationsAppendix | null;
};

/** Copia o modelo com código/pontos da configuração e os selos e a seção de anotações do PDF. */
export const applyReportExtras = (model: ReportModel, extras: ReportExtras): ReportModel => {
	const mapSections = (sections: ReportSection[]) =>
		sections.map((section) => ({
			...section,
			rows: section.rows.map((row) => ({
				...row,
				questions: row.questions.map((question) => ({
					...question,
					configCode: extras.showCode ? question.questionCode : null,
					pointsText: extras.pointsByCode?.[question.questionCode] ?? null,
					annotationsBadge: extras.badgesByCode?.[question.questionCode] ?? null,
				})),
			})),
		}));
	return {
		...model,
		generalInfo: { ...model.generalInfo, annotationsBadge: extras.generalBadge ?? null },
		annotationsAppendix: extras.appendix ?? null,
		gap: model.gap ? { ...model.gap, sections: mapSections(model.gap.sections) } : null,
		practices: model.practices ? { ...model.practices, sections: mapSections(model.practices.sections) } : null,
	};
};
