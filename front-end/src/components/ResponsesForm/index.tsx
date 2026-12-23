
"use client";

import CookieControl from "@/components/CookieControl";
import DefaultLayout from "@/components/Layouts/DefaultLayout";
import { UseDialog } from "@/contexts/DialogAlertContext";
import { fetchApi } from "@/service/api";
import { saveDemoModeSection } from "@/service/demoMode";
import { LanguageButton, useI18n } from "@/service/language";
import { getAuthPayload, isAdminUser } from "@/utils/authAccess";
import { toSafeHttpsUrl } from "@/utils/safeUrl";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import Select, { type SingleValue, type StylesConfig } from "react-select";
import ResultReport from "@/components/ResultReport/ResultReport";
import HelpTooltip from "@/components/HelpTooltip";
import reportStyles from "@/components/ResultReport/ResultReport.module.css";
import { applyReportExtras, buildReportModel, reportTableCodes } from "@/components/ResultReport/reportModel";
import { buildAppendixThreads, type AppendixLabels } from "@/components/ResultReport/annotationComments";
import type { ReportAnnotationsUi } from "@/components/ResultReport/ResultReport";
import { exportReportPdf } from "@/components/ResultReport/exportPdf";
import AnnotationPanel from "./AnnotationPanel";
import AnnotateButton from "./AnnotateButton";
import { pruneInapplicableAnswers } from "./conditionals";
import FocusMode from "./FocusMode";
import {
	draftHasContent,
	draftKeyPrefix,
	draftToPayload,
	emptyDraft,
	fetchAnnotations,
	fetchParticipants,
	formatAnnotationDate,
	groupThreads,
	postAnnotation,
	resolveAnnotation,
	type AnnotationDraft,
	type AnnotationItem,
	type AnnotationPerms,
	type AnnotationThread,
	type Participant,
} from "./annotations";
import {
	DEFAULT_CLASSIFICATION_LEVELS,
	resolveRiskLevelStyle,
	type ClassificationLevelConfig,
	type FinalClassificationResult,
	type GeneralInfo,
	type LearningResourceItem,
	type OptionResource,
	type QuestionFeedbackItem,
	type RiskLevelInfo,
	type SectionPerformanceSummary,
	type SessionLearningResource,
} from "@/components/ResultReport/types";

type Option = {
	value: string;
	text: string;
	points?: number;
	score?: number;
	points_per_selection?: number;
	best_practice_description?: string;
	reason_if_selected?: string;
	recommendation_if_selected?: string;
	resource?: OptionResource | null;
	trigger?: string;
	trigger_if_selected?: string;
};

type Session = {
	id: number;
	code: string;
	name: string;
	description?: string;
	ethical_principles?: string | null;
	learning_resources?: SessionLearningResource[] | null;
	priority?: number;
	is_triage?: boolean;
	is_testing?: boolean;
	next_session_code?: string | null;
	classification_profile_id?: number | null;
	triage_config?: {
		levels: Array<{
			key: string;
			label: string;
			min_score: number;
			next_session_code?: string | null;
		}>;
	} | null;
};

type Question = {
	id: number;
	code: string;
	text: string;
	type: string;
	session?: Session;
	options?: Option[] | string | null;
	is_critical?: boolean;
	weights?: number;
	order?: number;
	actors?: string[];
	conditional_field?: string | null;
	conditional_value?: string | null;
	version?: number;
};

type Project = {
	id: number;
	name: string;
	responsible: string;
	description?: string | null;
};

type SearchSelectOption = {
	value: string;
	label: string;
};

type AnswerMap = Record<string, string | string[] | null | undefined>;

type SessionEvaluation = {
	sessionId: number;
	sessionCode: string;
	sessionName: string;
	level: string;
	levelKey?: string;
	score: number;
	advice?: string;
	questionnaireVersion?: string | null;
	nextSessionCode?: string | null;
	meta?: Record<string, any>;
};

type SubmissionPayload = {
	projectId?: number;
	answers: { question_id: number; value: any; question_version?: number }[];
};

const TRIAGE_LEVEL_DEFS = [
	{ key: "low", label: "Baixo" },
	{ key: "medium", label: "Médio" },
	{ key: "advanced", label: "Alto" },
	{ key: "excessive", label: "Excessivo" },
];

/**
 * Questões da Classificação de Risco que espelham os campos de cadastro do
 * projeto. No modo anônimo elas são ocultadas (nada é persistido nesse modo);
 * no modo autenticado são pré-preenchidas com os dados do projeto selecionado
 * e, ao salvar, o backend reflete as edições de volta no projeto.
 */
const PROJECT_LINKED_QUESTION_CODES: Record<
	string,
	"name" | "responsible" | "description"
> = {
	PT_Q1_NOME_PROJETO: "name",
	PT_Q2_ORGAO: "responsible",
	PT_Q3_FINALIDADE: "description",
};

const parseOptions = (options: Question["options"]): Option[] => {
	if (!options) return [];
	if (Array.isArray(options)) return options as Option[];
	if (typeof options === "string") {
		try {
			const parsed = JSON.parse(options);
			return Array.isArray(parsed) ? parsed : [];
		} catch {
			return [];
		}
	}
	return [];
};

// Retrato da questão na versão em que foi respondida (GET /responses/:id devolve
// answer.question_snapshot quando a versão respondida é anterior à atual). O retrato é
// sobreposto à questão viva de mesmo id, mantendo id, code e seção; assim o formulário
// e a pontuação usam a versão respondida, sem descartar nada.
const buildSnapshotOverlay = (answersData: unknown): Map<number, Partial<Question>> => {
	const overlay = new Map<number, Partial<Question>>();
	(Array.isArray(answersData) ? answersData : []).forEach((answer: any) => {
		const snap = answer?.question_snapshot;
		const qid = Number(answer?.question?.id ?? answer?.question_id);
		if (!snap || typeof snap !== "object" || !Number.isFinite(qid)) return;
		const patch: Partial<Question> = {
			options: parseOptions(snap.options),
			is_critical: !!snap.is_critical,
			conditional_field: snap.conditional_field ?? null,
			conditional_value: snap.conditional_value ?? null,
		};
		if (typeof snap.text === "string") patch.text = snap.text;
		if (typeof snap.type === "string") patch.type = snap.type;
		if (snap.weights !== null && snap.weights !== undefined) patch.weights = Number(snap.weights);
		if (Number.isFinite(Number(snap.version))) patch.version = Number(snap.version);
		overlay.set(qid, patch);
	});
	return overlay;
};

const overlayQuestions = (list: Question[], overlay: Map<number, Partial<Question>>): Question[] =>
	overlay.size ? list.map((q) => (overlay.has(q.id) ? { ...q, ...overlay.get(q.id) } : q)) : list;

// Resposta da questão, para o relatório: linha "Sua resposta", texto livre no PDF e pontos (admin).
type ReportAnswerInfo = {
	questionId: number;
	code: string;
	text: string;
	type: string;
	isTriage: boolean;
	answerTexts: string[];
	points: number | null;
	version: number | null;
};

const answerTextsFor = (raw: unknown, options: Option[]): string[] => {
	const values = Array.isArray(raw) ? raw : raw === null || raw === undefined || raw === "" ? [] : [raw];
	return values
		.map((value) => options.find((option) => String(option.value) === String(value))?.text || String(value))
		.filter((text) => text.trim().length > 0);
};

// GET /responses/:id: texto e opções da versão respondida (question_snapshot) quando houver.
const toReportAnswers = (list: unknown): ReportAnswerInfo[] =>
	(Array.isArray(list) ? list : [])
		.map((answer: any): ReportAnswerInfo | null => {
			const question = answer?.question;
			if (!question?.id || !question?.code) return null;
			const snapshot = answer?.question_snapshot;
			const options = parseOptions(snapshot?.options ?? question.options);
			const points = Number(answer?.points);
			return {
				questionId: Number(question.id),
				code: String(question.code),
				text: String(snapshot?.text ?? question.text ?? ""),
				type: String(snapshot?.type ?? question.type ?? "").toLowerCase(),
				isTriage: !!question.session?.is_triage,
				answerTexts: answerTextsFor(answer?.value_parsed ?? answer?.value, options),
				points: Number.isFinite(points) ? points : null,
				version: Number(answer?.question_version) || Number(question.version) || null,
			};
		})
		.filter((item): item is ReportAnswerInfo => !!item);

const hasValue = (value: unknown) => {
	if (Array.isArray(value)) return value.length > 0;
	if (typeof value === "string") return value.trim().length > 0;
	return value !== null && typeof value !== "undefined";
};

const roundScore = (value: number) => Number(Number(value || 0).toFixed(2));

const getOptionValue = (option?: Option) => {
	if (!option) return 0;
	if (typeof option.points !== "undefined") return Number(option.points) || 0;
	if (typeof option.score !== "undefined") return Number(option.score) || 0;
	if (typeof option.points_per_selection !== "undefined") return Number(option.points_per_selection) || 0;
	return 0;
};

const getOptionPositiveValue = (option?: Option) => {
	const actual = getOptionValue(option);
	return actual > 0 ? actual : 0;
};

const getOptionPoints = (option?: Option) => {
	return getOptionValue(option);
};

const isHighRiskTrigger = (option?: Option) => {
	if (!option) return false;
	return option.trigger === "ALTO_RISCO" || option.trigger_if_selected === "ALTO_RISCO";
};

const isExcessiveTrigger = (option?: Option) => {
	if (!option) return false;
	return option.trigger === "EXCESSIVO" || option.trigger_if_selected === "EXCESSIVO";
};

const valueIncludes = (value: string | string[] | null | undefined, target: string) => {
	if (!value) return false;
	if (Array.isArray(value)) {
		return value.map((item) => String(item)).includes(target);
	}
	return String(value) === target;
};

const DEFAULT_TRIAGE_THRESHOLDS: Record<string, number> = {
	low: 0,
	medium: 12,
	advanced: 25,
	excessive: 40,
};

const TRIAGE_ADVICE: Record<string, string> = {
	low: "Classificação de Baixo Risco. Prossiga para o próximo formulário simplificado.",
	medium: "Classificação de Médio Risco. Revise controles e prossiga para o formulário intermediário.",
	advanced: "Classificação de Risco Alto. Prossiga para o questionário completo.",
	excessive: "Classificação de Risco Excessivo. Interrompa e reavalie a iniciativa com instâncias especializadas.",
};

const responseSelectStyles: StylesConfig<SearchSelectOption, false> = {
	control: (base, state) => ({
		...base,
		minHeight: 44,
		borderColor: state.isFocused ? "#FFFFFF" : "rgba(255, 255, 255, 0.45)",
		borderRadius: 6,
		// Anel de foco do DS no controle (o cursor, dentro dele, fica sem contorno: ver .aie-select).
		boxShadow: state.isFocused ? "0 0 0 3px #c2850c" : "none",
		backgroundColor: "#FFFFFF",
		":hover": {
			borderColor: "#FFFFFF",
		},
	}),
	input: (base) => ({
		...base,
		color: "#111827",
	}),
	menu: (base) => ({
		...base,
		zIndex: 9999,
		color: "#111827",
	}),
	menuPortal: (base) => ({
		...base,
		zIndex: 9999,
	}),
	option: (base, state) => ({
		...base,
		backgroundColor: state.isSelected ? "#1451B4" : state.isFocused ? "#EAF1FF" : "#FFFFFF",
		color: state.isSelected ? "#FFFFFF" : "#111827",
		cursor: "pointer",
	}),
	placeholder: (base) => ({
		...base,
		color: "#6B7280",
	}),
	singleValue: (base) => ({
		...base,
		color: "#111827",
	}),
};

// O rotulo vem sempre do i18n pela chave do nivel: o label gravado em triage_config
// e reescrito pela tela Secoes ao salvar e pode estar defasado (ex.: "Avancado").
const getSessionTriageLevels = (session: Session, t?: (key: string) => string) => {
	const configLevels = session.triage_config?.levels ?? [];
	const map = new Map(configLevels.map((level) => [level.key, level]));
	return TRIAGE_LEVEL_DEFS.map((def) => {
		const custom = map.get(def.key);
		const i18nKey = `responses.TRIAGE_LEVEL_DEFS.${def.key}`;
		const translated = t ? t(i18nKey) : "";
		return {
			key: def.key,
			label: translated && translated !== i18nKey ? translated : def.label,
			min_score:
				typeof custom?.min_score === "number"
					? Number(custom.min_score)
					: DEFAULT_TRIAGE_THRESHOLDS[def.key] ?? 0,
			next_session_code: custom?.next_session_code ?? null,
		};
	});
};

const evaluateTriageSession = (
	session: Session,
	questions: Question[],
	answers: AnswerMap,
	t?: (key: string) => string
): SessionEvaluation | null => {
	if (!session.is_triage) return null;
	if (!questions.length) return null;

	let totalPoints = 0;
	let hasExcessiveTrigger = false;
	let highRiskTriggerCount = 0;

	questions.forEach((question) => {
		const type = (question.type || "").toLowerCase();
		if (type === "text" || type === "textarea") return;

		const answerValue = answers[question.code];
		if (!hasValue(answerValue)) return;

		const weight = Number(question.weights ?? 1) || 1;
		const options = parseOptions(question.options);

		if ((type === "radio" || type === "multiple_choice") && typeof answerValue === "string") {
			const selected = options.find((opt) => String(opt.value) === String(answerValue));
			if (!selected) return;
			totalPoints += getOptionPoints(selected) * weight;
			if (isHighRiskTrigger(selected)) highRiskTriggerCount++;
			if (isExcessiveTrigger(selected)) hasExcessiveTrigger = true;
			return;
		}

		if (type === "checkbox" && Array.isArray(answerValue)) {
			let checkboxSum = 0;
			let checkboxHighRisk = false;
			answerValue.forEach((selectedValue) => {
				const selected = options.find((opt) => String(opt.value) === String(selectedValue));
				if (!selected) return;
				checkboxSum += getOptionPoints(selected);
				if (isHighRiskTrigger(selected)) {
					checkboxHighRisk = true;
				}
				if (isExcessiveTrigger(selected)) {
					hasExcessiveTrigger = true;
				}
			});
			totalPoints += checkboxSum * weight;
			if (checkboxHighRisk) highRiskTriggerCount++;
		}
	});

	const roundedScore = roundScore(totalPoints);
	const isDadosSensiveis = valueIncludes(answers["PT_Q8_DADOS_SENSIVEIS"], "sim_sensiveis");
	const isImpactoDireitosAlto = valueIncludes(answers["PT_Q11_IMPACTO_DIREITOS"], "alto_direitos");
	const condicaoDadosSensiveisAltoImpacto = isDadosSensiveis && isImpactoDireitosAlto;

	let forcedLevelKey: string | null = null;
	if (hasExcessiveTrigger) forcedLevelKey = "excessive";
	else if (condicaoDadosSensiveisAltoImpacto || highRiskTriggerCount >= 2) forcedLevelKey = "advanced";
	else if (highRiskTriggerCount >= 1) forcedLevelKey = "medium";

	const levels = getSessionTriageLevels(session, t);
	let matchedLevel =
		(forcedLevelKey && levels.find((level) => level.key === forcedLevelKey)) || null;

	if (!matchedLevel) {
		matchedLevel = levels.reduce((acc, level) => {
			if (roundedScore >= level.min_score) return level;
			return acc;
		}, levels[0]);
	}
	if (!matchedLevel) matchedLevel = levels[levels.length - 1] ?? null;

	const levelKey = matchedLevel?.key ?? "low";
	const levelLabel = matchedLevel?.label ?? "Baixo";
	const riskLabel = levelLabel.startsWith("Risco") ? levelLabel : `Risco ${levelLabel}`;
	const advice = TRIAGE_ADVICE[levelKey] ?? "";
	const questionnaireVersion =
		levelKey === "low"
			? "Simplificada"
			: levelKey === "medium"
				? "Padrão"
				: levelKey === "advanced"
					? "Completa"
					: null;

	return {
		sessionId: Number(session.id),
		sessionCode: session.code,
		sessionName: session.name,
		level: riskLabel,
		levelKey,
		score: roundedScore,
		advice,
		questionnaireVersion,
		nextSessionCode: matchedLevel?.next_session_code ?? null,
		meta: {
			is_initial_form: true,
			classification_profile_id: session.classification_profile_id ?? null,
			totalPoints: roundedScore,
			highRiskTriggerCount,
			condicaoDadosSensiveisAltoImpacto,
			hasExcessiveTrigger,
			level_key: levelKey,
		},
	};
};

const determineNextSessionCode = (session: Session, evaluation?: SessionEvaluation | null) => {
	if (session.is_triage) {
		return evaluation?.nextSessionCode ?? session.next_session_code ?? null;
	}
	return session.next_session_code ?? null;
};

const mapSessionEvaluationsToPayload = (evaluations: SessionEvaluation[]) => {
	return evaluations.map((evaluation) => ({
		session_id: evaluation.sessionId,
		score: evaluation.score,
		level: evaluation.level,
		meta: {
			...(evaluation.meta ?? {}),
			advice: evaluation.advice,
			questionnaireVersion: evaluation.questionnaireVersion,
			level_key: evaluation.levelKey,
		},
	}));
};

type QuestionInsight = {
	sessionName: string;
	questionText: string;
	score: number;
	maxScore: number;
	reason?: string;
};

const clampPercentage = (value: number) => {
	if (!Number.isFinite(value)) return 0;
	return Math.max(0, Math.min(100, value));
};

// Conta gatilhos críticos: somente questões marcadas como is_critical e opções de pontuação negativa selecionadas
const countCriticalTriggers = (question: Question, answerValue: AnswerMap[string]) => {
	if (!question?.is_critical) return 0;
	const type = (question.type || "").toLowerCase();
	const options = parseOptions(question.options);
	if (!options.length || !hasValue(answerValue)) return 0;

	if (type === "checkbox" && Array.isArray(answerValue)) {
		return answerValue.reduce((acc, currentValue) => {
			const option = options.find((opt) => String(opt.value) === String(currentValue));
			return acc + (getOptionValue(option) < 0 ? 1 : 0);
		}, 0);
	}

	if ((type === "radio" || type === "multiple_choice") && typeof answerValue === "string") {
		const option = options.find((opt) => String(opt.value) === String(answerValue));
		return getOptionValue(option) < 0 ? 1 : 0;
	}

	return 0;
};

const computeQuestionMaxScore = (question: Question) => {
	const type = (question.type || "").toLowerCase();
	const weight = Number(question.weights ?? 1) || 1;
	const options = parseOptions(question.options);

	if (!options.length) return 0;

	if (type === "checkbox") {
		const sum = options.reduce((acc, option) => acc + getOptionPositiveValue(option), 0);
		return sum * weight;
	}

	const max = options.reduce((acc, option) => {
		const pts = getOptionPositiveValue(option);
		return pts > acc ? pts : acc;
	}, 0);
	return max * weight;
};

const computeQuestionScore = (question: Question, answerValue: AnswerMap[string]) => {
	const type = (question.type || "").toLowerCase();
	const weight = Number(question.weights ?? 1) || 1;
	const options = parseOptions(question.options);

	if (!options.length) return 0;
	if (!hasValue(answerValue)) return 0;

	if (type === "checkbox" && Array.isArray(answerValue)) {
		const sum = answerValue.reduce((acc, currentValue) => {
			const option = options.find((opt) => String(opt.value) === String(currentValue));
			return acc + getOptionValue(option);
		}, 0);
		return sum * weight;
	}

	if ((type === "radio" || type === "multiple_choice") && typeof answerValue === "string") {
		const option = options.find((opt) => String(opt.value) === String(answerValue));
		return getOptionValue(option) * weight;
	}

	return 0;
};

const cleanText = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

// Material de apoio só entra no resultado com URL https segura (toSafeHttpsUrl).
const normalizeResource = (resource: unknown): OptionResource | null => {
	if (!resource || typeof resource !== "object") return null;
	const { text, url } = resource as OptionResource;
	const safeUrl = toSafeHttpsUrl(url);
	if (!safeUrl) return null;
	return { text: cleanText(text) || safeUrl, url: safeUrl };
};

const getSelectedOptions = (question: Question, answer: unknown): Option[] => {
	if (!hasValue(answer)) return [];
	const options = parseOptions(question.options);
	if (!options.length) return [];
	const selectedValues = (Array.isArray(answer) ? answer : [answer]).map((value) => String(value));
	return options.filter((option) => selectedValues.includes(String(option.value)));
};

const buildQuestionFeedback = (
	session: Session,
	question: Question,
	selectedOptions: Option[],
	criticalTrigger = false
): QuestionFeedbackItem | null => {
	if (!selectedOptions.length) return null;
	const unique = (values: string[]) => Array.from(new Set(values.filter(Boolean)));
	const bestPractices = unique(selectedOptions.map((option) => cleanText(option.best_practice_description)));
	const reasons = unique(selectedOptions.map((option) => cleanText(option.reason_if_selected)));
	const recommendations = unique(selectedOptions.map((option) => cleanText(option.recommendation_if_selected)));
	// Questão crítica com resposta negativa entra no relatório mesmo sem textos, para levar a marcação.
	if (!bestPractices.length && !reasons.length && !recommendations.length && !criticalTrigger) return null;
	const resources: OptionResource[] = [];
	selectedOptions.forEach((option) => {
		const resource = normalizeResource(option.resource);
		if (resource && !resources.some((item) => item.url === resource.url)) resources.push(resource);
	});
	return {
		sessionCode: session.code,
		sessionName: session.name,
		questionCode: question.code,
		questionText: question.text,
		answers: selectedOptions.map((option) => cleanText(option.text) || String(option.value)),
		kind: reasons.length || recommendations.length || criticalTrigger ? "attention" : "positive",
		bestPractices,
		reasons,
		recommendations,
		resources,
		criticalTrigger,
	};
};

const TRIAGE_SESSION_CODE_HINTS = ["classificacaoderisco", "pretriagem"];

// Localiza a entrada da Classificação de Risco em session_scores/session_history.
const extractRiskLevel = (scores: unknown): RiskLevelInfo | null => {
	if (!Array.isArray(scores)) return null;
	const entry = scores.find((item: any) => {
		if (!item || typeof item !== "object") return false;
		if (item.meta?.is_initial_form === true) return true;
		const code = String(item.session_code ?? "").toLowerCase();
		return TRIAGE_SESSION_CODE_HINTS.some((hint) => code.includes(hint));
	});
	if (!entry) return null;
	const score = Number(entry.score);
	return {
		label: entry.level ?? null,
		key: entry.meta?.level_key ?? null,
		score: Number.isFinite(score) ? score : null,
	};
};

const buildGeneralInfo = (params: {
	project?: Partial<Project> | null;
	answerMap: AnswerMap;
	evaluatedAt?: string | null;
	riskLevel?: RiskLevelInfo | null;
	anonymous?: boolean;
}): GeneralInfo => {
	const linkedAnswer = (field: "name" | "responsible" | "description") => {
		const code = Object.entries(PROJECT_LINKED_QUESTION_CODES).find(([, target]) => target === field)?.[0];
		return code ? cleanText(params.answerMap[code]) || null : null;
	};
	return {
		projectName: cleanText(params.project?.name) || linkedAnswer("name"),
		organization: cleanText(params.project?.responsible) || linkedAnswer("responsible"),
		purpose: cleanText(params.project?.description) || linkedAnswer("description"),
		evaluatedAt: cleanText(params.evaluatedAt) || new Date().toISOString(),
		riskLevel: params.riskLevel ?? null,
		anonymous: params.anonymous === true,
	};
};

const buildFinalClassification = (
	answerMap: AnswerMap,
	sessions: Session[],
	questions: Question[],
	levelsConfig: ClassificationLevelConfig[],
	projectName?: string | null,
	options?: {
		sessionCodes?: string[];
		initialSessionCode?: string | null;
		classificationProfileId?: number | null;
		generalInfo?: GeneralInfo | null;
	}
): FinalClassificationResult | null => {
	if (!sessions.length || !questions.length) return null;

	const sessionById = new Map<number, Session>();
	sessions.forEach((session) => {
		if (session?.id) sessionById.set(session.id, session);
	});
	if (!sessionById.size) return null;
	const allowedSessionCodes = options?.sessionCodes?.length
		? new Set(options.sessionCodes.map((code) => String(code)))
		: null;

	let criticalNegativeTriggersCount = 0;
	const sectionAccumulator = new Map<
		number,
		{
			session: Session;
			score: number;
			maxScore: number;
		}
	>();
	const questionInsights: QuestionInsight[] = [];
	const questionFeedback: QuestionFeedbackItem[] = [];

	questions.forEach((question) => {
		const sessionId = question.session?.id ?? "";
		if (!sessionId) return;
		const session = sessionById.get(sessionId);
		if (!session) return;
		if (allowedSessionCodes && !allowedSessionCodes.has(session.code)) return;
		// Formularios iniciais (triagem) nao medem aderencia etica: la a pontuacao e de risco
		// (quanto maior, pior) e os valores sao de outra escala. Ficam fora do total, do
		// percentual, dos gatilhos criticos e da analise de lacunas do relatorio.
		if (session.is_triage) return;

		if (!sectionAccumulator.has(sessionId)) {
			sectionAccumulator.set(sessionId, {
				session,
				score: 0,
				maxScore: 0,
			});
		}

		const questionMaxScore = computeQuestionMaxScore(question);
		const questionScore = computeQuestionScore(question, answerMap[question.code]);
		criticalNegativeTriggersCount += countCriticalTriggers(question, answerMap[question.code]);
		const sectionData = sectionAccumulator.get(sessionId)!;
		sectionData.maxScore += questionMaxScore;
		sectionData.score += questionScore;

		const selectedOptions = getSelectedOptions(question, answerMap[question.code]);
		// Mesma regra de countCriticalTriggers: questão crítica + alternativa de valor negativo.
		const criticalTrigger = !!question.is_critical && selectedOptions.some((option) => getOptionValue(option) < 0);
		const feedback = buildQuestionFeedback(session, question, selectedOptions, criticalTrigger);
		if (feedback) questionFeedback.push(feedback);

		if (questionMaxScore > 0) {
			questionInsights.push({
				sessionName: session.name,
				questionText: question.text,
				score: questionScore,
				maxScore: questionMaxScore,
				reason: feedback?.reasons[0],
			});
		}
	});

	if (!sectionAccumulator.size) return null;

	const sectionPerformanceWithMeta = Array.from(sectionAccumulator.values())
		.map(({ session, score, maxScore }) => ({
			sessionId: session.id,
			sessionCode: session.code,
			sessionName: session.name,
			score: roundScore(score),
			maxScore: roundScore(maxScore),
			percentage: maxScore > 0 ? roundScore(clampPercentage((score / maxScore) * 100)) : 0,
			priority: session.priority ?? 0,
			learningResources: session.learning_resources ?? null,
		}))
		.sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
	const sectionPerformance: SectionPerformanceSummary[] = sectionPerformanceWithMeta.map(
		({ priority, learningResources: _learningResources, ...rest }) => rest
	);

	const totalScore = roundScore(sectionPerformance.reduce((sum, section) => sum + section.score, 0));
	const totalMaxScore = roundScore(sectionPerformance.reduce((sum, section) => sum + section.maxScore, 0));
	const percentage = totalMaxScore > 0 ? roundScore(clampPercentage((totalScore / totalMaxScore) * 100)) : 0;
	const normalizeThreshold = (value?: number | string | null): number | null => {
		if (value === null || typeof value === "undefined") return null;
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : null;
	};

	// Define o nível selecionado considerando primeiro os gatilhos críticos configurados
	const orderedLevels = (levelsConfig.length ? levelsConfig : DEFAULT_CLASSIFICATION_LEVELS)
		.map((level) => ({
			...level,
			max_score: normalizeThreshold(level.max_score ?? null),
			max_percentage: normalizeThreshold(level.max_percentage ?? null),
		}))
		.sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

	let selectedLevel = orderedLevels[orderedLevels.length - 1];
	const criticalMatch = orderedLevels.find(
		(level) =>
			typeof level.critical_trigger_threshold === "number" &&
			criticalNegativeTriggersCount >= level.critical_trigger_threshold
	);

	if (criticalMatch) {
		selectedLevel = criticalMatch;
	} else {
		for (const level of orderedLevels) {
			if (typeof level.max_score === "number" && totalScore < level.max_score) {
				selectedLevel = level;
				break;
			}
			if (typeof level.max_percentage === "number" && percentage < level.max_percentage) {
				selectedLevel = level;
				break;
			}
		}
	}

	const levelOrder = selectedLevel?.display_order ?? orderedLevels.length;

	const recommendations = sectionPerformance
		.filter((section) => section.percentage < 70)
		.slice(0, 4)
		.map(
			(section) =>
				`Eleve os controles em "${section.sessionName}" — desempenho atual de ${section.percentage.toFixed(1)}%`
		);

	const factors = questionInsights
		.filter((item) => item.maxScore > 0)
		.map((item) => ({
			...item,
			ratio: item.maxScore > 0 ? item.score / item.maxScore : 0,
		}))
		.sort((a, b) => a.ratio - b.ratio)
		.slice(0, 5)
		.map((item) => `${item.sessionName}: ${item.questionText}${item.reason ? ` — ${item.reason}` : ""}`);

	// Trilhas e recursos de apoio cadastrados nas seções da resposta; um item com
	// max_percentage só entra quando o percentual da seção ficou dentro do limite
	// (seções sem pontuação exibem sempre). Sem corte de quantidade.
	const learningResources: LearningResourceItem[] = [];
	const seenResources = new Set<string>();
	// Recursos cadastrados no formulario inicial (triagem) entram sempre — nao ha percentual
	// de aderencia para condiciona-los, entao itens com limiar sao ignorados.
	sessions
		.filter((session) => session.is_triage && (!allowedSessionCodes || allowedSessionCodes.has(session.code)))
		.forEach((session) => {
			(session.learning_resources ?? []).forEach((item) => {
				const text = cleanText(item?.text);
				if (!text) return;
				if (typeof item?.max_percentage === "number" && Number.isFinite(item.max_percentage)) return;
				const url = cleanText(item?.url) || null;
				const dedupeKey = `${session.code}|${url ?? text}`;
				if (seenResources.has(dedupeKey)) return;
				seenResources.add(dedupeKey);
				learningResources.push({ sessionCode: session.code, sessionName: session.name, text, url });
			});
		});
	sectionPerformanceWithMeta.forEach((section) => {
		(section.learningResources ?? []).forEach((item) => {
			const text = cleanText(item?.text);
			if (!text) return;
			const url = cleanText(item?.url) || null;
			const limit = typeof item?.max_percentage === "number" && Number.isFinite(item.max_percentage) ? item.max_percentage : null;
			if (limit !== null && section.maxScore > 0 && section.percentage > limit) return;
			const dedupeKey = `${section.sessionCode}|${url ?? text}`;
			if (seenResources.has(dedupeKey)) return;
			seenResources.add(dedupeKey);
			learningResources.push({ sessionCode: section.sessionCode, sessionName: section.sessionName, text, url });
		});
	});

	return {
		projectName: projectName ?? undefined,
		level: levelOrder,
		levelId: selectedLevel?.id,
		levelKey: selectedLevel?.level_key,
		levelTitle: selectedLevel?.title ?? "Nível",
		levelSubtitle: selectedLevel?.subtitle ?? "",
		description: selectedLevel?.description ?? "",
		advice: selectedLevel?.advice ?? "",
		score: totalScore,
		maxScore: totalMaxScore,
		percentage,
		recommendations: recommendations.length
			? recommendations
			: ["Nenhuma recomendação crítica foi identificada. Mantenha o monitoramento contínuo."],
		factors: factors.length
			? factors
			: ["Não foram encontrados fatores críticos específicos. Revise o questionário para confirmar os pontos fortes."],
		learningPaths: [],
		learningResources,
		sectionPerformance,
		initialSessionCode: options?.initialSessionCode ?? undefined,
		classificationProfileId: options?.classificationProfileId ?? undefined,
		generalInfo: options?.generalInfo ?? undefined,
		questionFeedback,
		criticalTriggerCount: criticalNegativeTriggersCount,
		// Escala usada na geração: o relatório fica imutável mesmo que os níveis mudem depois.
		levels: orderedLevels.map((level) => ({
			id: level.id,
			version: level.version,
			level_key: level.level_key,
			display_order: level.display_order,
			title: level.title,
			subtitle: level.subtitle,
			description: level.description,
			advice: level.advice,
			max_score: level.max_score ?? null,
			max_percentage: level.max_percentage ?? null,
			critical_trigger_threshold: level.critical_trigger_threshold ?? null,
		})),
		levelVersion: selectedLevel?.version,
	};
};

const getAnsweredSessionCodes = (answerMap: AnswerMap, questions: Question[]) => {
	const codes = questions
		.filter((question) => hasValue(answerMap[question.code]))
		.map((question) => question.session?.code)
		.filter((code): code is string => !!code);
	return Array.from(new Set(codes));
};

const normalizeSessionCodes = (value: unknown) => {
	if (!Array.isArray(value)) return [];
	return Array.from(
		new Set(
			value
				.map((item) => String(item || "").trim())
				.filter(Boolean)
		)
	);
};

const isMobileBrowser = () => {
	if (typeof navigator === "undefined") return false;
	const ua = navigator.userAgent || "";
	const isTouchMac = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
	return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) || isTouchMac;
};

type ResponsesFormProps = {
	anonymousMode?: boolean;
};

const AnonymousLayout = ({ children }: { children: ReactNode; hideSidebar?: boolean }) => {
	const { lang, setLang, t } = useI18n();
	return (
		<div className="flex min-h-screen flex-col bg-[#F8FAFC] px-4 py-3 sm:px-6">
			<div className="mb-2 flex items-center justify-between gap-1">
				<a href="/auth/signin" className="text-sm font-semibold text-[#1451B4] underline">
					{t("anonymous.back_to_platform")}
				</a>
				<div className="flex items-center gap-1">
					<LanguageButton
						lang={lang}
						onChange={(code) => { setLang(code); location.reload(); }}
						right={true}
						className="relative"
					/>
					<CookieControl />
				</div>
			</div>
			<div className="mx-auto w-full max-w-screen-2xl flex-1" style={{ fontFamily: '"rawline", helvetica, arial, sans-serif' }}>
				{children}
			</div>
			<footer className="mt-6 pb-2 text-center text-sm">
				<a className="text-[#1451B4] underline" href="/legal">
					Termo de Uso e Aviso de Privacidade
				</a>
			</footer>
		</div>
	);
};

export function ResponsesForm({ anonymousMode = false }: ResponsesFormProps) {
	const { showDialog } = UseDialog();
	const searchParams = useSearchParams();
	const PageFrame = anonymousMode ? AnonymousLayout : DefaultLayout;

	const [loading, setLoading] = useState(true);
	const [submitting, setSubmitting] = useState(false);
	const [questions, setQuestions] = useState<Question[]>([]);
	const [projects, setProjects] = useState<Project[]>([]);
	const [answers, setAnswers] = useState<AnswerMap>({});
	const [sessions, setSessions] = useState<Session[]>([]);
	const [isFinalStep, setIsFinalStep] = useState(false);
	const initialProjectParam = searchParams?.get("project") ?? searchParams?.get("projectId") ?? "";
	const [selectedProjectId, setSelectedProjectId] = useState<string>(initialProjectParam);
	const [selectedTriageCode, setSelectedTriageCode] = useState<string>("");
	const [currentSessionCode, setCurrentSessionCode] = useState<string>("");
	const [completedSessions, setCompletedSessions] = useState<string[]>([]);
	// Filtro de atores (apenas visualizacao; padrao vazio = "Sem filtros"). Nao persiste.
	const [selectedActors, setSelectedActors] = useState<string[]>([]);
	// Secoes ja visitadas nesta resposta (para navegar livremente entre elas no wizard, sem reenvio).
	const [visitedSessions, setVisitedSessions] = useState<string[]>([]);
	// Portao do relatorio: quando o "Concluir" e bloqueado por questoes ainda sem resposta.
	const [pendingCompletion, setPendingCompletion] = useState<{
		first: { question: Question; sessionCode: string; sessionName: string };
		total: number;
	} | null>(null);
	const [responseId, setResponseId] = useState<number | null>(null);
	const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
	const [pendingEvaluation, setPendingEvaluation] = useState<SessionEvaluation | null>(null);
	const [pendingSubmission, setPendingSubmission] = useState<{ payload: SubmissionPayload; session: Session } | null>(null);
	const [finalResult, setFinalResult] = useState<FinalClassificationResult | null>(null);
	const [resultViewOnly, setResultViewOnly] = useState(false);
	const [classificationLevels, setClassificationLevels] = useState<ClassificationLevelConfig[]>([]);
	const [publicClassificationLevels, setPublicClassificationLevels] = useState<ClassificationLevelConfig[]>([]);
	const [publicDefaultClassificationProfileId, setPublicDefaultClassificationProfileId] = useState<number | null>(null);
	const [isAdmin, setIsAdmin] = useState(() => isAdminUser(getAuthPayload()));
	// Visao de configuracao: o codigo da questao aparece para todos; codigo da secao,
	// atores, pontos das alternativas e filtro por atores, so para admin.
	const [showConfiguration, setShowConfiguration] = useState(false);
	const canSeeFullConfiguration = isAdmin && !anonymousMode;
	// O usuario digitou/marcou algo nesta resposta (para confirmar antes de descartar).
	const [isDirty, setIsDirty] = useState(false);
	const [isExportingResult, setIsExportingResult] = useState(false);
	const [selectMenuPortalTarget, setSelectMenuPortalTarget] = useState<HTMLElement | null>(null);
	// Última avaliação da Classificação de Risco feita nesta sessão (para as
	// "Informações gerais" do modo anônimo, que não persiste nada).
	const [lastTriageEvaluation, setLastTriageEvaluation] = useState<SessionEvaluation | null>(null);
	const rebuiltSummaryForRef = useRef<string | null>(null);
	// Anotações por questão: itens da avaliação (no anônimo, só em memória), permissões,
	// rascunhos não registrados (por questão/thread) e a questão com o painel aberto.
	const [annotationItems, setAnnotationItems] = useState<AnnotationItem[]>([]);
	const [annotationPerms, setAnnotationPerms] = useState<AnnotationPerms>({ can_add: true, can_resolve: true });
	const [annotationLoading, setAnnotationLoading] = useState(false);
	// Avaliação cujas anotações já foram carregadas: a contagem de tópicos abertos (a do [Anotar],
	// de "SUA RESPOSTA" e de "Informações gerais") é conhecida antes de o painel abrir.
	const [annotationsLoadedFor, setAnnotationsLoadedFor] = useState<number | null>(null);
	const [annotationLoadError, setAnnotationLoadError] = useState<string | null>(null);
	const [annotationDrafts, setAnnotationDrafts] = useState<Record<string, AnnotationDraft>>({});
	const [annotationQuestionId, setAnnotationQuestionId] = useState<number | null>(null);
	const [participants, setParticipants] = useState<Participant[]>([]);
	const localAnnotationIdRef = useRef(-1);
	const { t, lang } = useI18n({ titleKeys: ["app.acronym", "app.title"] });

	useEffect(() => {
		setSelectMenuPortalTarget(document.body);
	}, []);

	const fetchClassificationLevels = useCallback(async (profileId?: number | null) => {
		try {
			if (anonymousMode || !isAdmin) {
				const normalizedProfileId =
					profileId !== null && typeof profileId !== "undefined" && !Number.isNaN(Number(profileId))
						? Number(profileId)
						: publicDefaultClassificationProfileId;
				const levels = publicClassificationLevels.filter((level) => {
					const levelProfileId =
						level.classification_profile_id !== null && typeof level.classification_profile_id !== "undefined"
							? Number(level.classification_profile_id)
							: null;
					if (normalizedProfileId === null) return levelProfileId === null;
					return levelProfileId === normalizedProfileId;
				});
				const resolvedLevels = levels.length ? levels : DEFAULT_CLASSIFICATION_LEVELS;
				setClassificationLevels(resolvedLevels);
				return resolvedLevels;
			}

			const endpoint = profileId
				? `classification-levels?profile_id=${profileId}`
				: "classification-levels";
			const res = await fetchApi(endpoint, "GET");
			if (!res.ok) return DEFAULT_CLASSIFICATION_LEVELS;
			const data = await res.json().catch(() => null);
			const levels = Array.isArray(data) && data.length ? data : DEFAULT_CLASSIFICATION_LEVELS;
			setClassificationLevels(levels);
			return levels;
		} catch (error) {
			console.error(error);
			return DEFAULT_CLASSIFICATION_LEVELS;
		}
	}, [anonymousMode, isAdmin, publicClassificationLevels, publicDefaultClassificationProfileId]);

	useEffect(() => {
		const projectIdFromUrl =
			searchParams?.get("project") ??
			searchParams?.get("projectId") ??
			"";
		const responseIdFromUrl = searchParams?.get("responseId") ?? "";
		const resultFlag = searchParams?.get("result") ?? "";
		if (projectIdFromUrl && projectIdFromUrl !== selectedProjectId) {
			setSelectedProjectId(projectIdFromUrl);
		}
		if (responseIdFromUrl) {
			const parsed = Number(responseIdFromUrl);
			if (!Number.isNaN(parsed)) setResponseId(parsed);
		}
		setResultViewOnly(resultFlag === "true");
	}, [searchParams]);

	useEffect(() => {
		void fetchClassificationLevels();
	}, [fetchClassificationLevels]);

	useEffect(() => {
		if (!responseId) {
			setFinalResult(null);
		}
	}, [responseId]);

	const sessionMap = useMemo(() => {
		const map = new Map<string, Session>();
		sessions.forEach((session) => {
			if (session?.code) map.set(session.code, session);
		});
		return map;
	}, [sessions]);

	const triageSessions = useMemo(
		() =>
			sessions
				.filter((session) => session.is_triage && (!session.is_testing || isAdmin))
				.sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0)),
		[sessions, isAdmin]
	);

	useEffect(() => {
		if (!currentSessionCode && sessions.length) {
			if (selectedTriageCode && sessionMap.has(selectedTriageCode)) {
				setCurrentSessionCode(selectedTriageCode);
				return;
			}

			if (triageSessions.length > 0) {
				// Mantém aguardando o usuário escolher a pré-triagem
				return;
			}

			const sorted = [...sessions].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
			if (sorted[0]?.code) setCurrentSessionCode(sorted[0].code);
		} else if (currentSessionCode && sessions.length && !sessionMap.has(currentSessionCode)) {
			const sorted = [...sessions].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));
			if (sorted[0]?.code) setCurrentSessionCode(sorted[0].code);
		}
	}, [sessions, currentSessionCode, sessionMap, selectedTriageCode, triageSessions.length]);

	useEffect(() => {
		// Quando o usuário escolher explicitamente uma pré-triagem, garantimos que ela seja a primeira sessão exibida
		if (!selectedTriageCode) return;
		if (!sessionMap.has(selectedTriageCode)) return;
		// Não sobrescreve se já estamos em uma sessão que não é triagem (fluxo já avançou)
		if (currentSessionCode && !sessionMap.get(currentSessionCode)?.is_triage) return;
		if (currentSessionCode === selectedTriageCode) return;
		setCurrentSessionCode(selectedTriageCode);
	}, [selectedTriageCode, sessionMap, currentSessionCode]);

	// showDialog vem do contexto e muda de identidade a cada abrir/fechar de dialogo: nao pode ser
	// dependencia da carga inicial (recarregava sessoes/questoes/projetos a cada aviso e, com a
	// retomada da response, apagava as respostas ainda nao salvas da secao atual).
	const showDialogRef = useRef(showDialog);
	showDialogRef.current = showDialog;
	useEffect(() => {
		const load = async () => {
			try {
				setLoading(true);
				if (anonymousMode || !isAdmin) {
					const res = await fetchApi("public/anonymous-responses-data", "GET");
					const data = await res.json().catch(() => null);
					if (!res.ok || !data) {
						throw new Error(t("dlg.form_load_error"));
					}

					setQuestions(
						Array.isArray(data.questions)
							? data.questions.map((question: Question) => ({
								...question,
								options: parseOptions(question.options),
							}))
							: []
					);
					setProjects([]);
					setSessions(Array.isArray(data.sessions) ? data.sessions : []);
					setPublicClassificationLevels(
						Array.isArray(data.classificationLevels) ? data.classificationLevels : []
					);
					setPublicDefaultClassificationProfileId(
						data.defaultClassificationProfileId ? Number(data.defaultClassificationProfileId) : null
					);
					if (!anonymousMode) {
						const projectsRes = await fetchApi("projects", "GET");
						if (projectsRes.ok) {
							const projectsData = await projectsRes.json().catch(() => []);
							setProjects(Array.isArray(projectsData) ? projectsData : []);
						}
					}
					return;
				}

				const [questionsRes, projectsRes, sessionsRes] = await Promise.all([
					fetchApi("questions", "GET"),
					fetchApi("projects", "GET"),
					fetchApi("sessions", "GET"),
				]);

				if (questionsRes.ok) {
					const data = await questionsRes.json();
					setQuestions(
						Array.isArray(data)
							? data.map((question: Question) => ({
								...question,
								options: parseOptions(question.options),
							}))
							: []
					);
				}

				if (projectsRes.ok) {
					const data = await projectsRes.json();
					setProjects(Array.isArray(data) ? data : []);
				}

				if (sessionsRes.ok) {
					const data = await sessionsRes.json();
					setSessions(Array.isArray(data) ? data : []);
				}
			} catch (error) {
				console.error(error);
				showDialogRef.current(t("dlg.attention"), t("dlg.form_load_error"), "#1451B4", "OK", "error", () => { });
			} finally {
				setLoading(false);
			}
		};

		load();
	}, [anonymousMode, isAdmin, t]);

	useEffect(() => {
		// Decodifica token JWT para identificar se o usuário é admin
		if (typeof window === "undefined") return;
		setIsAdmin(isAdminUser(getAuthPayload()));
	}, []);

	// A retomada de uma response roda uma unica vez por responseId: o estado local e a fonte de
	// verdade depois disso (recargas de sessoes/questoes nao podem sobrescrever respostas nao salvas).
	const resumedResponseIdRef = useRef<number | null>(null);
	useEffect(() => {
		if (anonymousMode) return;
		if (!responseId) return;
		if (resultViewOnly) return;
		if (!sessions.length || !projects.length || !questions.length) return;
		if (resumedResponseIdRef.current === responseId) return;
		resumedResponseIdRef.current = responseId;
		let cancelled = false;
		const resume = async () => {
			try {
				setLoading(true);
				const res = await fetchApi(`responses/${responseId}`, "GET");
				const data = await res.json().catch(() => null);
				if (!res.ok || !data) {
					if (!cancelled)
						showDialog(t("dlg.attention"), data?.message ?? t("dlg.resume_error"), "#E02424", "OK", "error", () => { });
					if (!cancelled) setResponseId(null);
					return;
				}

				const projectId = data.project?.id;
				if (!cancelled && projectId) setSelectedProjectId(String(projectId));

				let restored: AnswerMap = {};
				// Questões respondidas numa versão anterior passam a ser exibidas nessa versão.
				const snapshotOverlay = buildSnapshotOverlay(data.answers);
				const effectiveQuestions = overlayQuestions(questions, snapshotOverlay);
				if (Array.isArray(data.answers)) {
					data.answers.forEach((answer: any) => {
						const code = answer?.question?.code ?? String(answer?.question_id ?? "");
						if (code) restored[code] = answer?.value_parsed ?? answer?.value ?? null;
					});
					// Rascunho gravado antes da limpeza no servidor pode trazer resposta de condicional escondida.
					restored = pruneInapplicableAnswers(restored, effectiveQuestions);
					if (!cancelled) setAnswers(restored);
				}
				if (!cancelled && snapshotOverlay.size) {
					setQuestions((prev) => overlayQuestions(prev, snapshotOverlay));
				}

				if (!cancelled && Array.isArray(data.session_history)) {
					const historySessions = data.session_history
						.filter((entry: any) => entry?.completed && entry.session_code)
						.map((entry: any) => String(entry.session_code));
					setCompletedSessions(Array.from(new Set(historySessions)));
				}

				if (data.status === "FINISHED") {
					// Relatório imutável: usa o resumo gravado ao finalizar. Só recalcula (e grava uma
					// única vez) quando uma finalização antiga não deixou resumo.
					const storedRes = await fetchApi(`results/${responseId}`, "GET");
					const stored = storedRes.ok ? await storedRes.json().catch(() => null) : null;
					if (stored?.summary) {
						if (!cancelled) {
							setFinalResult(stored.summary);
							setCurrentSessionCode("");
							if (!stored.summary?.levels?.length && stored.summary?.classificationProfileId) {
								void fetchClassificationLevels(Number(stored.summary.classificationProfileId));
							}
						}
						return;
					}
					const meta = data.meta ?? {};
					const metaSessionCodes = normalizeSessionCodes(meta.completed_session_codes);
					const answeredSessionCodes = getAnsweredSessionCodes(restored, effectiveQuestions);
					const sessionCodes = metaSessionCodes.length ? metaSessionCodes : answeredSessionCodes;
					const initialSessionCode = meta.initial_session_code ?? selectedTriageCode ?? sessionCodes[0] ?? null;
					const initialSession = initialSessionCode ? sessionMap.get(initialSessionCode) : undefined;
					const parsedProfileId =
						meta.classification_profile_id !== null && typeof meta.classification_profile_id !== "undefined"
							? Number(meta.classification_profile_id)
							: null;
					const classificationProfileId = Number.isFinite(parsedProfileId)
						? parsedProfileId
						: initialSession?.classification_profile_id ?? null;
					const levelsForResult = await fetchClassificationLevels(classificationProfileId);
					const summary = buildFinalClassification(
						pruneInapplicableAnswers(restored, effectiveQuestions),
						sessions,
						effectiveQuestions,
						levelsForResult,
						data.project?.name,
						{
							sessionCodes,
							initialSessionCode,
							classificationProfileId,
							generalInfo: buildGeneralInfo({
								project: data.project,
								answerMap: restored,
								evaluatedAt: data.date_updated ?? data.date_created,
								riskLevel: extractRiskLevel(data.session_scores ?? data.session_history),
							}),
						}
					);
					if (!cancelled) {
						if (summary) {
							setFinalResult(summary);
							setCurrentSessionCode("");
							// Primeira geração de um resumo que a finalização antiga não gravou
							// (o backend ignora regravações quando já existe resultado).
							void persistResultSummary(Number(responseId), summary);
						} else {
							showDialog(t("dlg.attention"), t("dlg.final_result_error"), "#E02424", "OK", "error", () => { });
						}
					}
					return;
				}

				if (!cancelled && data.current_session_code) setCurrentSessionCode(data.current_session_code);
				// Recupera o formulario (triagem) escolhido no inicio do preenchimento, para o seletor
				// refleti-lo ao "Continuar". Nao muda a secao atual: o effect da triagem so posiciona
				// quando ainda nao ha sessao (ver guarda), preservando a secao retomada.
				const initialTriageCode = data.meta?.initial_session_code;
				if (!cancelled && initialTriageCode && sessionMap.get(initialTriageCode)?.is_triage) {
					setSelectedTriageCode(initialTriageCode);
				}
				if (!cancelled) setFinalResult(null);
			} catch (error) {
				console.error(error);
				if (!cancelled)
					showDialog(t("dlg.attention"), t("dlg.resume_error"), "#E02424", "OK", "error", () => { });
				if (!cancelled) setResponseId(null);
			} finally {
				if (!cancelled) setLoading(false);
			}
		};
		void resume();
		return () => {
			cancelled = true;
		};
	}, [anonymousMode, responseId, sessions.length, projects.length, questions.length, resultViewOnly, fetchClassificationLevels, selectedTriageCode, sessionMap]);

	// So no fluxo "Continuar" (link com continue=true): adota o rascunho em progresso do projeto
	// (a response SUBMITTED mais recente) para retomar o que ja foi salvo — por qualquer ator —
	// em vez de criar uma nova response. E o que viabiliza a colaboracao assincrona: o proximo
	// save inclui o response_id e atualiza a mesma response. No fluxo "Responder" (sem o flag) a
	// tela abre limpa, aguardando a selecao do formulario, como num projeto novo.
	const resolvedDraftProjectRef = useRef<string | null>(null);
	useEffect(() => {
		if (anonymousMode || resultViewOnly) return;
		if (responseId) return;
		if (searchParams?.get("responseId")) return;
		if (searchParams?.get("continue") !== "true") return;
		const projectIdNumber = Number(selectedProjectId);
		if (!selectedProjectId || Number.isNaN(projectIdNumber)) return;
		if (resolvedDraftProjectRef.current === selectedProjectId) return;
		resolvedDraftProjectRef.current = selectedProjectId;
		let cancelled = false;
		let finished = false;
		(async () => {
			try {
				const res = await fetchApi(`responses?projectId=${projectIdNumber}&status=SUBMITTED`, "GET");
				const list = await res.json().catch(() => null);
				if (cancelled || !res.ok || !Array.isArray(list) || !list.length) return;
				// Mais recente primeiro (o backend ja ordena desc; reforcamos por data por seguranca).
				const draft = [...list].sort(
					(a, b) =>
						new Date(b?.date_updated ?? b?.date_created ?? 0).getTime() -
						new Date(a?.date_updated ?? a?.date_created ?? 0).getTime()
				)[0];
				if (!cancelled && draft?.id) setResponseId(Number(draft.id));
			} catch (error) {
				console.error(error);
			} finally {
				finished = true;
			}
		})();
		return () => {
			cancelled = true;
			// Cancelada antes da resposta (ex.: na troca de projeto, o projeto muda num render e a URL
			// no seguinte): libera a nova execução para buscar de novo.
			if (!finished && resolvedDraftProjectRef.current === selectedProjectId) resolvedDraftProjectRef.current = null;
		};
	}, [anonymousMode, resultViewOnly, responseId, selectedProjectId, searchParams]);

	useEffect(() => {
		if (anonymousMode) return;
		if (!responseId) return;
		if (!resultViewOnly) return;
		let cancelled = false;
		const fetchStoredSummary = async () => {
			try {
				setLoading(true);
				const res = await fetchApi(`results/${responseId}`, "GET");
				const data = await res.json().catch(() => null);
				if (!res.ok || !data?.summary) {
					if (!cancelled) {
						showDialog(t("dlg.attention"), data?.message ?? t("dlg.final_result_not_found"), "#1451B4", "OK", "error", () => { });
						setResultViewOnly(false);
					}
					return;
				}
				if (!cancelled) {
					setFinalResult(data.summary);
					if (data.project_id) setSelectedProjectId(String(data.project_id));
					if (!data.summary?.levels?.length && data.summary?.classificationProfileId) {
						void fetchClassificationLevels(Number(data.summary.classificationProfileId));
					}
				}
			} catch (error) {
				console.error(error);
				if (!cancelled) {
					showDialog(t("dlg.attention"), t("dlg.final_result_load_error"), "#E02424", "OK", "error", () => { });
					setResultViewOnly(false);
				}
			} finally {
				if (!cancelled) setLoading(false);
			}
		};
		void fetchStoredSummary();
		return () => {
			cancelled = true;
		};
	}, [anonymousMode, responseId, resultViewOnly, fetchClassificationLevels]);

	// Resultados gravados antes desta versão não têm "generalInfo"/"questionFeedback":
	// recompõe esses blocos no cliente a partir das respostas (sem regravar o resumo),
	// preservando nível, pontuação e seções já registrados.
	useEffect(() => {
		if (anonymousMode || !responseId || !finalResult) return;
		if (Array.isArray(finalResult.questionFeedback)) return;
		if (!sessions.length || !questions.length) return;
		const key = String(responseId);
		if (rebuiltSummaryForRef.current === key) return;
		rebuiltSummaryForRef.current = key;
		let cancelled = false;
		const rebuild = async () => {
			try {
				const res = await fetchApi(`responses/${responseId}`, "GET");
				const data = await res.json().catch(() => null);
				if (!res.ok || !data || cancelled) return;
				const restored: AnswerMap = {};
				if (Array.isArray(data.answers)) {
					data.answers.forEach((answer: any) => {
						const code = answer?.question?.code ?? String(answer?.question_id ?? "");
						if (code) restored[code] = answer?.value_parsed ?? answer?.value ?? null;
					});
				}
				const meta = data.meta ?? {};
				const metaSessionCodes = normalizeSessionCodes(meta.completed_session_codes);
				const effectiveQuestions = overlayQuestions(questions, buildSnapshotOverlay(data.answers));
				const sessionCodes = metaSessionCodes.length ? metaSessionCodes : getAnsweredSessionCodes(restored, effectiveQuestions);
				const levelsForResult = await fetchClassificationLevels(finalResult.classificationProfileId ?? null);
				const rebuilt = buildFinalClassification(pruneInapplicableAnswers(restored, effectiveQuestions), sessions, effectiveQuestions, levelsForResult, data.project?.name, {
					sessionCodes,
					initialSessionCode: finalResult.initialSessionCode ?? meta.initial_session_code ?? null,
					classificationProfileId: finalResult.classificationProfileId ?? null,
					generalInfo: buildGeneralInfo({
						project: data.project,
						answerMap: restored,
						evaluatedAt: data.date_updated ?? data.date_created,
						riskLevel: extractRiskLevel(data.session_scores ?? data.session_history),
					}),
				});
				if (!rebuilt || cancelled) return;
				setFinalResult((prev) =>
					prev
						? {
							...prev,
							generalInfo: rebuilt.generalInfo,
							questionFeedback: rebuilt.questionFeedback,
							factors: rebuilt.factors,
							learningResources: rebuilt.learningResources,
							criticalTriggerCount: rebuilt.criticalTriggerCount,
						}
						: prev
				);
			} catch (error) {
				console.error("Erro ao recompor o resultado final:", error);
			}
		};
		void rebuild();
		return () => {
			cancelled = true;
		};
	}, [anonymousMode, resultViewOnly, responseId, finalResult, sessions, questions, fetchClassificationLevels]);

	const currentSession = currentSessionCode ? sessionMap.get(currentSessionCode) : undefined;

	useEffect(() => {
		if (!currentSession) {
			setIsFinalStep(false);
			return;
		}
		const nextCode = determineNextSessionCode(currentSession, null);
		if (nextCode === "RESULT") setIsFinalStep(true);
		else setIsFinalStep(false);
	}, [currentSession]);

	// Rastreia as secoes visitadas (para navegar livremente entre elas no wizard, sem reenvio).
	useEffect(() => {
		if (currentSessionCode) {
			setVisitedSessions((prev) => (prev.includes(currentSessionCode) ? prev : [...prev, currentSessionCode]));
		}
	}, [currentSessionCode]);

	const questionsBySession = useMemo(() => {
		const map = new Map<number, Question[]>();
		questions.forEach((question) => {
			const sessionId = question.session?.id;
			if (!sessionId) return;
			if (!map.has(sessionId)) map.set(sessionId, []);
			map.get(sessionId)!.push(question);
		});
		map.forEach((list, key) => {
			map.set(
				key,
				[...list].sort((a, b) => {
					const orderA = typeof a.order === "number" ? a.order : Number(a.id);
					const orderB = typeof b.order === "number" ? b.order : Number(b.id);
					return orderA - orderB;
				}),
			);
		});
		return map;
	}, [questions]);

	const currentQuestions = currentSession ? (questionsBySession.get(currentSession.id) ?? []) : [];

	// Opcoes do filtro de atores: uniao dos `actors` de todas as questoes carregadas.
	const actorOptionItems = useMemo<SearchSelectOption[]>(() => {
		const set = new Set<string>();
		questions.forEach((question) => {
			(Array.isArray(question.actors) ? question.actors : []).forEach((actor: string) => {
				if (actor) set.add(actor);
			});
		});
		return Array.from(set).sort().map((actor) => ({ value: actor, label: actor }));
	}, [questions]);

	const selectedProject = useMemo(
		() => projects.find((project) => String(project.id) === String(selectedProjectId)),
		[projects, selectedProjectId]
	);

	// Respostas espelhadas do projeto (PROJECT_LINKED_QUESTION_CODES), ponto de
	// partida editável: calculadas uma vez por projeto e reaplicadas por
	// startNewResponse (trocar de formulário / Cancelar zera as respostas).
	const projectPrefill = useMemo<AnswerMap>(() => {
		const prefill: AnswerMap = {};
		if (anonymousMode || !selectedProject) return prefill;
		for (const [code, field] of Object.entries(PROJECT_LINKED_QUESTION_CODES)) {
			const projectValue = selectedProject[field];
			if (typeof projectValue === "string" && projectValue.trim()) prefill[code] = projectValue;
		}
		return prefill;
	}, [anonymousMode, selectedProject]);
	// Só preenche o que está vazio: não sobrescreve digitação em curso nem
	// respostas restauradas de uma response retomada.
	useEffect(() => {
		const entries = Object.entries(projectPrefill);
		if (!entries.length) return;
		setAnswers((prev) => {
			let changed = false;
			const next = { ...prev };
			for (const [code, value] of entries) {
				if (hasValue(next[code])) continue;
				next[code] = value;
				changed = true;
			}
			return changed ? next : prev;
		});
	}, [projectPrefill]);

	const projectOptions = useMemo<SearchSelectOption[]>(
		() =>
			projects.map((project) => ({
				value: String(project.id),
				label: project.responsible ? `${project.name} - ${project.responsible}` : project.name,
			})),
		[projects]
	);

	const selectedProjectOption = useMemo(
		() => projectOptions.find((option) => option.value === String(selectedProjectId)) ?? null,
		[projectOptions, selectedProjectId]
	);

	const triageSessionOptions = useMemo<SearchSelectOption[]>(
		() =>
			triageSessions.map((session) => ({
				value: session.code,
				label: session.code === "classificacaoDeRisco" ? t("responses.aie_form_name") : session.name,
			})),
		[triageSessions, t]
	);

	const selectedTriageOption = useMemo(
		() => triageSessionOptions.find((option) => option.value === selectedTriageCode) ?? null,
		[triageSessionOptions, selectedTriageCode]
	);

	const selectedInitialSession = useMemo(
		() => (selectedTriageCode ? sessionMap.get(selectedTriageCode) : undefined),
		[selectedTriageCode, sessionMap]
	);

	useEffect(() => {
		void fetchClassificationLevels(selectedInitialSession?.classification_profile_id ?? null);
	}, [selectedInitialSession?.classification_profile_id, fetchClassificationLevels]);

	// Refs do wizard (declarados aqui porque startNewResponse os usa).
	const wizardRef = useRef<HTMLDivElement | null>(null);
	const panelRef = useRef<HTMLDivElement | null>(null);
	const sectionTitleRef = useRef<HTMLHeadingElement | null>(null);
	const questionRefs = useRef<Record<string, HTMLDivElement | null>>({});
	const reportTopRef = useRef<HTMLDivElement | null>(null);
	const prefersReducedMotion = () =>
		typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

	// Inicia uma nova resposta no formulario inicial `code` (usado ao trocar de
	// formulario, pelo botao "Cancelar" do wizard e ao trocar de projeto): descarta respostas,
	// secoes enviadas, avaliacao pendente e a response em andamento.
	const startNewResponse = (code: string, initialAnswers: AnswerMap = projectPrefill) => {
		setIsDirty(false);
		// Zera as respostas, mas mantém o pré-preenchimento a partir do projeto.
		setAnswers({ ...initialAnswers });
		setPendingSubmission(null);
		setPendingEvaluation(null);
		setIsReviewModalOpen(false);
		setFinalResult(null);
		setCompletedSessions([]);
		setVisitedSessions([]);
		// As anotações do rascunho descartado saem junto (no servidor, por CASCADE).
		setAnnotationItems([]);
		setAnnotationDrafts({});
		setAnnotationQuestionId(null);
		setSelectedActors([]);
		setLastTriageEvaluation(null);
		setResponseId(null);
		setResultViewOnly(false);
		setIsFinalStep(false);
		setSelectedTriageCode(code);
		setCurrentSessionCode(code && sessionMap.has(code) ? code : "");
		// Mesmo quando a secao nao muda (ex.: "Cancelar" na 1a secao), o painel volta ao topo;
		// a pagina nao rola.
		if (panelRef.current) panelRef.current.scrollTop = 0;
	};

	// "Cancelar"/trocar de formulario descartam este preenchimento: alem de reiniciar localmente,
	// removem no servidor o rascunho em andamento (se houver), para ele nao ficar "EM ANDAMENTO"
	// no historico de respostas. Melhor esforco: se o DELETE falhar, ainda reinicia localmente.
	const discardDraftAndRestart = async (code: string) => {
		const draftId = responseId;
		if (draftId) {
			try {
				await fetchApi(`responses/${draftId}`, "DELETE");
			} catch (error) {
				console.error(error);
			}
		}
		startNewResponse(code);
	};

	// Progresso real: entrada do usuario, secao enviada ou response em andamento
	// (o pre-preenchimento a partir do projeto nao conta).
	const hasProgress = isDirty || completedSessions.length > 0 || responseId !== null;

	const handleSelectTriageSession = (code: string) => {
		if (code === selectedTriageCode) return;
		if (hasProgress) {
			showDialog(t("dlg.attention"), t("responses.switch_form_confirm"), "#1451B4", t("dlg.yes"), "error", () => { void discardDraftAndRestart(code); }, true);
			return;
		}
		startNewResponse(code);
	};

	const handleCancelForm = () => {
		// "Cancelar" volta ao inicio: limpa tambem o formulario selecionado (nao so as respostas),
		// deixando a tela como um preenchimento novo, aguardando a selecao do formulario.
		if (!hasProgress) {
			startNewResponse("");
			return;
		}
		showDialog(t("dlg.attention"), t("responses.cancel_form_confirm"), "#1451B4", t("dlg.yes"), "error", () => { void discardDraftAndRestart(""); }, true, t("common.no"));
	};

	const getInitialSessionForSubmission = (session: Session) => {
		if (selectedTriageCode && sessionMap.has(selectedTriageCode)) {
			return sessionMap.get(selectedTriageCode);
		}
		if (session.is_triage) return session;
		const firstCompleted = completedSessions.find((code) => sessionMap.get(code)?.is_triage);
		if (firstCompleted) return sessionMap.get(firstCompleted);
		return triageSessions[0] ?? session;
	};

	const buildResponseMeta = (session: Session, nextCode: string | null, finalStep: boolean) => {
		const initialSession = getInitialSessionForSubmission(session);
		const completedSessionCodes = Array.from(
			new Set([...completedSessions, session.code].filter(Boolean))
		);

		return {
			initial_session_code: initialSession?.code ?? session.code,
			classification_profile_id: initialSession?.classification_profile_id ?? null,
			completed_session_codes: completedSessionCodes,
			current_session_code: finalStep ? null : nextCode,
		};
	};

	// Aplicabilidade da questao (condicionais + anonimo): NAO considera o filtro de atores.
	// E o conjunto que o relatorio exige (ao gerar o resultado, tudo isso precisa estar respondido).
	const isQuestionApplicable = (question: Question) => {
		// No modo anônimo as questões espelhadas do projeto não são exibidas,
		// exigidas nem enviadas — nada é persistido nesse modo.
		if (anonymousMode && PROJECT_LINKED_QUESTION_CODES[question.code]) {
			return false;
		}
		if (!question.conditional_field || !question.conditional_value) return true;
		const dependency = answers[question.conditional_field];
		if (Array.isArray(dependency)) {
			return dependency.includes(question.conditional_value);
		}
		return dependency === question.conditional_value;
	};

	// Filtro de atores: so restringe a VISUALIZACAO. Vazio (Sem filtros) = mostra tudo;
	// questao sem atores sempre aparece. Nao se aplica ao modo anonimo (sem seletor).
	const passesActorFilter = (question: Question) => {
		if (anonymousMode || selectedActors.length === 0) return true;
		const qActors = Array.isArray(question.actors) ? question.actors : [];
		if (qActors.length === 0) return true;
		return qActors.some((actor: string) => selectedActors.includes(actor));
	};

	const isQuestionVisible = (question: Question) => isQuestionApplicable(question) && passesActorFilter(question);

	const visibleQuestions = currentQuestions.filter(isQuestionVisible);

	const answeredCount = visibleQuestions.reduce((sum, question) => {
		const value = answers[question.code];
		if (!hasValue(value)) return sum;
		return sum + 1;
	}, 0);

	const completionRate = visibleQuestions.length ? Math.round((answeredCount / visibleQuestions.length) * 100) : 0;

	const findFirstUnansweredQuestion = () => {
		for (const question of visibleQuestions) {
			const value = answers[question.code];
			if (!hasValue(value)) {
				return question;
			}
		}
		return null;
	};

	// Questoes aplicaveis (ignorando o filtro de atores) ainda sem resposta numa secao.
	const collectUnansweredInSection = (sessionCode: string): Array<{ question: Question; sessionCode: string; sessionName: string }> => {
		const session = sessionMap.get(sessionCode);
		if (!session) return [];
		const list = questionsBySession.get(session.id) ?? [];
		return list
			.filter((question) => isQuestionApplicable(question) && !hasValue(answers[question.code]))
			.map((question) => ({ question, sessionCode, sessionName: session.name }));
	};

	// O mesmo, em todas as secoes ja percorridas nesta resposta (portao do RESULT).
	const collectUnansweredInResponse = (): Array<{ question: Question; sessionCode: string; sessionName: string }> => {
		const codes = Array.from(new Set([...completedSessions, currentSessionCode].filter(Boolean)));
		return codes.flatMap((code) => collectUnansweredInSection(code));
	};

	// Mudar uma resposta pode esconder questões condicionais: as respostas delas são descartadas
	// na mesma atualização (não vão para o rascunho; se a condição voltar, reaparecem vazias).
	const handleTextChange = (question: Question, value: string) => {
		setIsDirty(true);
		setAnswers((prev) => pruneInapplicableAnswers({ ...prev, [question.code]: value }, questions));
	};

	const handleRadioChange = (question: Question, value: string) => {
		setIsDirty(true);
		setAnswers((prev) => pruneInapplicableAnswers({ ...prev, [question.code]: value }, questions));
	};

	const handleCheckboxChange = (question: Question, optionValue: string) => {
		setIsDirty(true);
		setAnswers((prev) => {
			const current = Array.isArray(prev[question.code]) ? (prev[question.code] as string[]) : [];
			const exists = current.includes(optionValue);
			const updated = exists ? current.filter((item) => item !== optionValue) : [...current, optionValue];
			return pruneInapplicableAnswers({ ...prev, [question.code]: updated }, questions);
		});
	};

	const preparePayload = () => {
		return currentQuestions
			.map((question) => {
				// Persiste toda resposta aplicavel (condicionais/anonimo), ignorando o filtro de atores:
				// uma questao respondida deve ser salva mesmo que o filtro a esconda da visao no momento.
				if (!isQuestionApplicable(question)) return null;
				const value = answers[question.code];
				if (!hasValue(value)) return null;
				return {
					question_id: question.id,
					value,
					// Versão exibida ao usuário: o backend pontua e registra a resposta por ela.
					...(Number.isFinite(Number(question.version)) ? { question_version: Number(question.version) } : {}),
				};
			})
			.filter((item): item is { question_id: number; value: any; question_version?: number } => !!item);
	};

	const buildSubmissionPayload = (): SubmissionPayload | null => {
		if (!currentSession) {
			showDialog(t("dlg.attention"), t("dlg.no_session_available"), "#1451B4", "OK", "error", () => { });
			return null;
		}
		const projectIdNumber = Number(selectedProjectId);
		if (!anonymousMode && (!projectIdNumber || Number.isNaN(projectIdNumber))) {
			showDialog(t("dlg.attention"), t("dlg.select_project_to_continue"), "#1451B4", "OK", "error", () => { });
			return null;
		}

		const payloadAnswers = preparePayload();
		if (!currentQuestions.length) {
			showDialog(t("dlg.attention"), t("dlg.no_questions_configured"), "#1451B4", "OK", "error", () => { });
			return null;
		}

		// Sem exigir >= 1 resposta: com o filtro de atores, uma secao pode nao ter nenhuma
		// questao para o ator atual — ele deve poder avancar mesmo assim. A completude por ator
		// e garantida pela checagem das questoes visiveis; a completude total, pelo portao da
		// triagem/RESULT. O que ja foi respondido (por qualquer ator) e reenviado e preservado.

		return {
			projectId: anonymousMode ? undefined : projectIdNumber,
			answers: payloadAnswers,
		};
	};

	const submitPreparedData = async (
		payload: SubmissionPayload,
		session: Session,
		evaluation?: SessionEvaluation | null
	) => {
		const sessionScoresPayload = evaluation ? mapSessionEvaluationsToPayload([evaluation]) : [];
		const nextCode = determineNextSessionCode(session, evaluation);
		const finalStep = anonymousMode ? nextCode === "RESULT" || !nextCode : nextCode === "RESULT";
		setIsFinalStep(finalStep);
		const responseMeta = buildResponseMeta(session, nextCode, finalStep);
		const triageEvaluation = session.is_triage && evaluation ? evaluation : lastTriageEvaluation;
		if (session.is_triage && evaluation) setLastTriageEvaluation(evaluation);

		if (anonymousMode) {
			try {
				setSubmitting(true);
				const completedSessionCodes = normalizeSessionCodes(responseMeta.completed_session_codes);
				setCompletedSessions(completedSessionCodes);
				setPendingSubmission(null);
				setPendingEvaluation(null);

				// Metrica anonima: so respostas fechadas, sem nada que identifique quem respondeu.
				// A trilha e a primeira secao depois da triagem (B_*, M_* ou A_*), e nao a
				// secao inicial da avaliacao, que e sempre a triagem.
				const triageSessionCode = sessions.find((item) => item.is_triage)?.code ?? null;
				const trackCandidate =
					completedSessionCodes.find((code) => code !== triageSessionCode) ??
					(!nextCode || nextCode === "RESULT" ? null : nextCode);
				// Niveis vao pela chave estavel, nao pelo rotulo traduzido: agrupar por texto
				// quebraria a metrica a cada idioma do navegador.
				const recordDemoMode = (finished: boolean, finalLevel?: string | null) =>
					void saveDemoModeSection({
						session_code: session.code,
						next_session_code: finished ? null : nextCode,
						track_code: trackCandidate,
						triage_level: triageEvaluation?.levelKey ?? triageEvaluation?.level ?? null,
						final_level: finalLevel ?? null,
						classification_profile_id: responseMeta.classification_profile_id,
						completed_session_codes: completedSessionCodes,
						finished,
						answers: payload.answers,
					});

				if (finalStep) {
					const classificationProfileId =
						responseMeta.classification_profile_id !== null &&
							typeof responseMeta.classification_profile_id !== "undefined"
							? Number(responseMeta.classification_profile_id)
							: null;
					const levelsForResult = await fetchClassificationLevels(classificationProfileId);
					const summary = buildFinalClassification(
						pruneInapplicableAnswers(answers, questions),
						sessions,
						questions,
						levelsForResult,
						null,
						{
							sessionCodes: completedSessionCodes,
							initialSessionCode: responseMeta.initial_session_code,
							classificationProfileId,
							generalInfo: buildGeneralInfo({
								project: null,
								answerMap: answers,
								riskLevel: triageEvaluation
									? {
										label: triageEvaluation.level,
										key: triageEvaluation.levelKey ?? null,
										score: triageEvaluation.score,
									}
									: null,
								anonymous: true,
							}),
						}
					);

					if (!summary) {
						showDialog(t("dlg.attention"), t("dlg.could_not_build_final_result"), "#E02424", "OK", "error", () => { });
						return;
					}

					setFinalResult(summary);
					setCurrentSessionCode("");
					recordDemoMode(true, summary.levelKey ?? summary.levelTitle);
					return;
				}

				recordDemoMode(false);

				if (nextCode && sessionMap.has(nextCode)) {
					setCurrentSessionCode(nextCode);
				} else if (nextCode) {
					showDialog(t("dlg.attention"), `Seção de código ${nextCode} não encontrada.`, "#1451B4", "OK", "error", () => { });
				}
			} catch (error) {
				console.error(error);
				showDialog(t("dlg.attention"), t("dlg.error_sending_answers"), "#E02424", "OK", "error", () => { });
			} finally {
				setSubmitting(false);
			}
			return;
		}

		const requestBody: Record<string, unknown> = {
			project_id: payload.projectId,
			answers: payload.answers,
			status: finalStep ? "FINISHED" : "SUBMITTED",
			response_id: responseId ?? undefined,
			meta: responseMeta,
		};

		if (sessionScoresPayload.length) {
			requestBody.session_scores = sessionScoresPayload;
		}
		try {
			setSubmitting(true);
			const res = await fetchApi("responses", "POST", requestBody);
			const data = await res.json().catch(() => ({}));
			if (!res.ok) {
				const message = typeof data?.message === "string" ? t(data.message) : t("dlg.could_not_register_answers");
				showDialog(t("dlg.attention"), message, "#E02424", "OK", "error", () => { });
				return;
			}
			if (typeof data?.id === "number") {
				// Response criada nesta sessao: o estado local ja e a fonte de verdade, sem retomar do servidor.
				resumedResponseIdRef.current = data.id;
				setResponseId(data.id);
			} else if (finalStep) {
				showDialog(t("dlg.attention"), t("dlg.could_not_retrieve_final_result"), "#E02424", "OK", "error", () => { });
			}
			// O backend reflete as questões espelhadas no cadastro do projeto;
			// atualiza o estado local para o rótulo do seletor não ficar defasado.
			if (payload.projectId) {
				setProjects((prev) =>
					prev.map((project) => {
						if (project.id !== payload.projectId) return project;
						const updated = { ...project };
						for (const [code, field] of Object.entries(PROJECT_LINKED_QUESTION_CODES)) {
							const value = answers[code];
							if (typeof value === "string" && value.trim()) {
								updated[field] = field === "description" ? value.trim() : value.trim().slice(0, 150);
							}
						}
						return updated;
					})
				);
			}
			if (finalStep) {
				if (typeof data?.id === "number") {
					await loadFinishedResponseSummary(data.id);
				}
				return;
			}

			setCompletedSessions((prev) => {
				if (!session.code) return prev;
				if (prev.includes(session.code)) return prev;
				return [...prev, session.code];
			});
			setPendingSubmission(null);
			setPendingEvaluation(null);
			if (!finalStep && nextCode) {
				if (sessionMap.has(nextCode)) {
					setCurrentSessionCode(nextCode);
				} else {
					showDialog(t("dlg.attention"), `Seção de código ${nextCode} não encontrada.`, "#1451B4", "OK", "error", () => { });
				}
			} else if (!finalStep) {
				showDialog(t("dlg.success"), t("dlg.evaluation_flow_completed"), "#1451B4", "OK", "success", () => { });
				setCurrentSessionCode("");
			} else {
				setCurrentSessionCode("");
			}
		} catch (error) {
			console.error(error);
			showDialog(t("dlg.attention"), t("dlg.error_sending_answers"), "#E02424", "OK", "error", () => { });
		} finally {
			setSubmitting(false);
		}
	};

	const evaluateCurrentSession = () => {
		if (!currentSession || !currentSession.is_triage) return null;
		return evaluateTriageSession(currentSession, currentQuestions, answers, t);
	};

	const persistResultSummary = async (responseIdentifier: number, summary: FinalClassificationResult) => {
		if (!responseIdentifier) return;
		try {
			await fetchApi("results", "POST", {
				response_id: responseIdentifier,
				summary,
			});
		} catch (error) {
			console.error("Erro ao salvar o resultado final:", error);
		}
	};

	const loadFinishedResponseSummary = async (id: number) => {
		if (!id || !sessions.length || !questions.length) return;
		try {
			setLoading(true);
			const res = await fetchApi(`responses/${id}`, "GET");
			const data = await res.json().catch(() => null);
			if (!res.ok || !data) {
				showDialog(t("dlg.attention"), data?.message ?? t("dlg.could_not_load_final_result"), "#E02424", "OK", "error", () => { });
				return;
			}
			const restored: AnswerMap = {};
			if (Array.isArray(data.answers)) {
				data.answers.forEach((answer: any) => {
					const code = answer?.question?.code ?? String(answer?.question_id ?? "");
					if (code) restored[code] = answer?.value_parsed ?? answer?.value ?? null;
				});
				setAnswers(restored);
			}
			const meta = data.meta ?? {};
			const effectiveQuestions = overlayQuestions(questions, buildSnapshotOverlay(data.answers));
			const metaSessionCodes = normalizeSessionCodes(meta.completed_session_codes);
			const answeredSessionCodes = getAnsweredSessionCodes(restored, effectiveQuestions);
			const sessionCodes = metaSessionCodes.length ? metaSessionCodes : answeredSessionCodes;
			const initialSessionCode = meta.initial_session_code ?? selectedTriageCode ?? sessionCodes[0] ?? null;
			const initialSession = initialSessionCode ? sessionMap.get(initialSessionCode) : undefined;
			const parsedProfileId =
				meta.classification_profile_id !== null && typeof meta.classification_profile_id !== "undefined"
					? Number(meta.classification_profile_id)
					: null;
			const classificationProfileId = Number.isFinite(parsedProfileId)
				? parsedProfileId
				: initialSession?.classification_profile_id ?? null;
			const levelsForResult = await fetchClassificationLevels(classificationProfileId);
			const storedRiskLevel = extractRiskLevel(data.session_scores ?? data.session_history);
			const summary = buildFinalClassification(
				pruneInapplicableAnswers(restored, effectiveQuestions),
				sessions,
				effectiveQuestions,
				levelsForResult,
				data.project?.name,
				{
					sessionCodes,
					initialSessionCode,
					classificationProfileId,
					generalInfo: buildGeneralInfo({
						project: data.project ?? selectedProject,
						answerMap: restored,
						evaluatedAt: data.date_updated ?? data.date_created,
						riskLevel:
							storedRiskLevel ??
							(lastTriageEvaluation
								? {
									label: lastTriageEvaluation.level,
									key: lastTriageEvaluation.levelKey ?? null,
									score: lastTriageEvaluation.score,
								}
								: null),
					}),
				}
			);
			if (!summary) {
				showDialog(t("dlg.attention"), t("dlg.could_not_build_final_result"), "#E02424", "OK", "error", () => { });
				return;
			}
			await persistResultSummary(id, summary);
			setFinalResult(summary);
			if (data.project?.id) setSelectedProjectId(String(data.project.id));
			if (Array.isArray(data.session_history)) {
				const historySessions = data.session_history
					.filter((entry: any) => entry?.completed && entry.session_code)
					.map((entry: any) => String(entry.session_code));
				setCompletedSessions(Array.from(new Set(metaSessionCodes.length ? metaSessionCodes : historySessions)));
			}
			setCurrentSessionCode("");
		} catch (error) {
			console.error(error);
			showDialog(t("dlg.attention"), t("dlg.could_not_load_final_result"), "#E02424", "OK", "error", () => { });
		} finally {
			setLoading(false);
		}
	};

	// Modelo de apresentação do relatório (tela e PDF): textos traduzidos, números
	// formatados no idioma corrente e questões agrupadas por seção.
	const reportModel = useMemo(
		() =>
			finalResult
				? buildReportModel({
					result: finalResult,
					levels: classificationLevels.length ? classificationLevels : DEFAULT_CLASSIFICATION_LEVELS,
					t,
					lang,
					anonymousMode,
				})
				: null,
		[finalResult, classificationLevels, t, lang, anonymousMode]
	);

	const handleExportResult = async () => {
		if (typeof window === "undefined" || isExportingResult || !reportModel) return;

		const shouldUseMobileFallback = isMobileBrowser();
		const mobilePreviewWindow = shouldUseMobileFallback ? window.open("", "_blank") : null;
		if (mobilePreviewWindow) {
			mobilePreviewWindow.document.write(
				`<!doctype html><html><head><title>${t("responses.export_preparing")}</title><meta name="viewport" content="width=device-width, initial-scale=1" /></head><body style="font-family:Arial,sans-serif;padding:24px;color:#111827;"><p>${t("responses.export_preparing")}</p></body></html>`
			);
			mobilePreviewWindow.document.close();
		}

		try {
			setIsExportingResult(true);
			const filename = reportModel.print.fileName;
			// PDF vetorial (texto selecionável) gerado no navegador com @react-pdf/renderer.
			const pdfBlob = await exportReportPdf(buildPdfReportModel() ?? reportModel);
			const file = new File([pdfBlob], filename, { type: "application/pdf" });
			const navigatorWithShare = navigator as Navigator & {
				canShare?: (data: { files?: File[] }) => boolean;
				share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>;
			};

			if (
				shouldUseMobileFallback &&
				navigatorWithShare.share &&
				(!navigatorWithShare.canShare || navigatorWithShare.canShare({ files: [file] }))
			) {
				if (mobilePreviewWindow && !mobilePreviewWindow.closed) mobilePreviewWindow.close();
				await navigatorWithShare.share({
					files: [file],
					title: t("responses.final_result"),
					text: t("responses.export_share_text"),
				});
				return;
			}

			const pdfUrl = URL.createObjectURL(pdfBlob);
			if (mobilePreviewWindow && !mobilePreviewWindow.closed) {
				mobilePreviewWindow.location.href = pdfUrl;
				window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 60000);
				return;
			}

			const link = document.createElement("a");
			link.href = pdfUrl;
			link.download = filename;
			link.rel = "noopener";
			document.body.appendChild(link);
			link.click();
			link.remove();
			window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 60000);
		} catch (error) {
			console.error("Erro ao exportar resultado:", error);
			if (mobilePreviewWindow && !mobilePreviewWindow.closed) mobilePreviewWindow.close();
			showDialog(t("dlg.attention"), t("responses.export_result_error"), "#E02424", "OK", "error", () => { });
		} finally {
			setIsExportingResult(false);
		}
	};

	// ---- Anotações por questão ----
	// Recarregadas a cada abertura do painel, para mostrar o que os colegas registraram.
	const loadAnnotations = async (id: number | null) => {
		if (anonymousMode) return;
		setAnnotationLoadError(null);
		if (!id) {
			setAnnotationItems([]);
			setAnnotationPerms({ can_add: true, can_resolve: true });
			return;
		}
		setAnnotationLoading(true);
		const result = await fetchAnnotations(id);
		setAnnotationLoading(false);
		if (!result.ok) {
			setAnnotationLoadError(t("responses.annotations.load_error"));
			return;
		}
		setAnnotationItems(Array.isArray(result.data.items) ? result.data.items : []);
		setAnnotationPerms({ can_add: !!result.data.can_add, can_resolve: !!result.data.can_resolve });
		setAnnotationsLoadedFor(id);
	};

	const loadParticipants = async () => {
		const projectIdNumber = Number(selectedProjectId);
		if (anonymousMode || !projectIdNumber) {
			setParticipants([]);
			return;
		}
		const result = await fetchParticipants(projectIdNumber);
		setParticipants(result.ok && Array.isArray(result.data) ? result.data : []);
	};

	const openAnnotations = (question: Question) => {
		if (!anonymousMode && !selectedProjectId) {
			showDialog(t("dlg.attention"), t("responses.annotations.select_project"), "#1451B4", "OK", "error", () => { });
			return;
		}
		setAnnotationQuestionId(question.id);
		void loadAnnotations(responseId);
		void loadParticipants();
	};

	// Registrar antes do primeiro "Avançar": cria o rascunho (POST SUBMITTED, como o "Avançar",
	// com as respostas já dadas na seção) sem sair da seção.
	const ensureDraftResponse = async (): Promise<number | null> => {
		if (responseId) return responseId;
		const projectIdNumber = Number(selectedProjectId);
		if (anonymousMode || !currentSession || !projectIdNumber) return null;
		const initialSession = getInitialSessionForSubmission(currentSession);
		const res = await fetchApi("responses", "POST", {
			project_id: projectIdNumber,
			answers: preparePayload(),
			status: "SUBMITTED",
			meta: {
				initial_session_code: initialSession?.code ?? currentSession.code,
				classification_profile_id: initialSession?.classification_profile_id ?? null,
				completed_session_codes: completedSessions,
				current_session_code: currentSession.code,
			},
		});
		const data = await res.json().catch(() => null);
		if (!res.ok || typeof data?.id !== "number") return null;
		resumedResponseIdRef.current = data.id;
		setResponseId(data.id);
		return data.id;
	};

	const clearAnnotationDrafts = (prefix: string) =>
		setAnnotationDrafts((prev) => {
			const next: Record<string, AnnotationDraft> = {};
			Object.entries(prev).forEach(([key, draft]) => {
				if (!key.startsWith(prefix)) next[key] = draft;
			});
			return next;
		});

	const handleAnnotationDraftChange = (key: string, draft: AnnotationDraft | null) =>
		setAnnotationDrafts((prev) => {
			const next = { ...prev };
			if (draft) next[key] = draft;
			else delete next[key];
			return next;
		});

	const registerAnnotation = async (
		question: Pick<Question, "id" | "code" | "text" | "version" | "session">,
		parentId: number | null,
		draftKey: string
	): Promise<{ ok: boolean; errorKey?: string | null }> => {
		const payload = draftToPayload(annotationDrafts[draftKey] ?? emptyDraft());
		if (!payload.ok) return { ok: false, errorKey: payload.errorKey };
		const questionVersion = Number(question.version) || 1;
		if (anonymousMode) {
			const item: AnnotationItem = {
				id: localAnnotationIdRef.current,
				parent_id: parentId,
				question_id: question.id,
				question_code: question.code,
				question_version: questionVersion,
				question_text: question.text,
				session_name: question.session?.name ?? null,
				answer_texts: [],
				text: payload.text,
				links: payload.links,
				mentions: [],
				author: { id: null, name: null },
				date_created: new Date().toISOString(),
				resolved: null,
			};
			localAnnotationIdRef.current -= 1;
			setAnnotationItems((prev) => [...prev, item]);
			handleAnnotationDraftChange(draftKey, null);
			return { ok: true };
		}
		const id = await ensureDraftResponse();
		if (!id) return { ok: false, errorKey: "responses.annotations.save_error" };
		const result = await postAnnotation(id, {
			question_id: question.id,
			question_version: questionVersion,
			parent_id: parentId,
			text: payload.text,
			links: payload.links,
			mentions: payload.mentions.map((mention) => mention.user_id),
		});
		if (!result.ok) {
			// Thread resolvido por outra pessoa enquanto se escrevia: recarrega (o texto fica no campo).
			if (result.status === 409) void loadAnnotations(id);
			return { ok: false, errorKey: result.errorKey };
		}
		setAnnotationItems((prev) => [...prev, result.data]);
		handleAnnotationDraftChange(draftKey, null);
		return { ok: true };
	};

	const resolveThread = (rootId: number) => {
		showDialog(
			t("responses.annotations.resolve_confirm_title"),
			t("responses.annotations.resolve_confirm"),
			"#1451B4",
			t("responses.annotations.resolve"),
			"info",
			() => {
				void (async () => {
					if (anonymousMode) {
						const resolved = { date: new Date().toISOString(), by: { id: null, name: null } };
						setAnnotationItems((prev) => prev.map((item) => (item.id === rootId ? { ...item, resolved } : item)));
						return;
					}
					if (!responseId) return;
					const result = await resolveAnnotation(responseId, rootId);
					if (result.ok) {
						setAnnotationItems((prev) => prev.map((item) => (item.id === rootId ? result.data : item)));
						return;
					}
					void loadAnnotations(responseId);
					if (result.status !== 409) {
						showDialog(t("dlg.attention"), t(result.errorKey || "responses.annotations.save_error"), "#E02424", "OK", "error", () => { });
					}
				})();
			},
			true,
			t("common.no")
		);
	};

	// Fechar o painel modal com texto não registrado pede confirmação.
	const requestCloseAnnotations = (questionId: number | null, close: () => void) => {
		if (questionId === null) {
			close();
			return;
		}
		const prefix = draftKeyPrefix(questionId);
		const pending = Object.entries(annotationDrafts).some(([key, draft]) => key.startsWith(prefix) && draftHasContent(draft));
		if (!pending) {
			close();
			return;
		}
		showDialog(
			t("responses.annotations.discard_title"),
			t("responses.annotations.discard_confirm"),
			"#1451B4",
			t("dlg.yes"),
			"info",
			() => {
				clearAnnotationDrafts(prefix);
				close();
			},
			true,
			t("common.no")
		);
	};

	const annotationQuestion = annotationQuestionId !== null ? questions.find((question) => question.id === annotationQuestionId) ?? null : null;
	// Sem avaliação salva (ou no anônimo) não há o que carregar; com ela, só depois da 1ª carga.
	const annotationCountsKnown = anonymousMode || !responseId || annotationsLoadedFor === responseId;

	// Quantidade de threads abertos por questão (badge do [Anotar]).
	const openThreadsByQuestion = useMemo(() => {
		const counts = new Map<number, number>();
		annotationItems.forEach((item) => {
			if (!item.parent_id && !item.resolved) counts.set(item.question_id, (counts.get(item.question_id) ?? 0) + 1);
		});
		return counts;
	}, [annotationItems]);

	// Com uma avaliação em andamento (retomada, "Continuar" ou rascunho criado), as anotações são
	// carregadas logo, para o [Anotar] já mostrar a quantidade.
	useEffect(() => {
		if (anonymousMode || !responseId || resultViewOnly || finalResult) return;
		void loadAnnotations(responseId);
	}, [anonymousMode, responseId, resultViewOnly, !!finalResult]);

	// ---- Anotações no relatório (tela e PDF) ----
	// "Incluir anotações" (PDF), respostas dadas (texto livre, pontos, "Sua resposta") e a
	// página do painel de "Informações gerais" (null = painel aberto por "SUA RESPOSTA").
	const [includeAnnotations, setIncludeAnnotations] = useState(true);
	const [reportAnswers, setReportAnswers] = useState<ReportAnswerInfo[] | null>(null);
	const [generalPanelIndex, setGeneralPanelIndex] = useState<number | null>(null);
	// Link de notificação: anotação em destaque e "Resolvidas" já aberto se o thread foi resolvido.
	const [annotationHighlightId, setAnnotationHighlightId] = useState<number | null>(null);
	const [annotationExpandResolved, setAnnotationExpandResolved] = useState(false);
	const handledAnnotationParamRef = useRef<number | null>(null);
	const hasReport = !!(finalResult && reportModel);

	useEffect(() => {
		if (!hasReport || anonymousMode || !responseId) return;
		let cancelled = false;
		void loadAnnotations(responseId);
		void (async () => {
			try {
				const res = await fetchApi(`responses/${responseId}`, "GET");
				const data = await res.json().catch(() => null);
				if (!cancelled && res.ok && data) setReportAnswers(toReportAnswers(data.answers));
			} catch (error) {
				console.error(error);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [hasReport, anonymousMode, responseId]);

	const reportAnswerInfo = useMemo<ReportAnswerInfo[]>(() => {
		if (!anonymousMode) return reportAnswers ?? [];
		return questions
			.filter((question) => hasValue(answers[question.code]))
			.map((question) => ({
				questionId: question.id,
				code: question.code,
				text: question.text,
				type: (question.type || "").toLowerCase(),
				isTriage: !!(question.session?.is_triage || sessionMap.get(question.session?.code ?? "")?.is_triage),
				answerTexts: answerTextsFor(answers[question.code], parseOptions(question.options)),
				points: null,
				version: Number(question.version) || null,
			}));
	}, [anonymousMode, reportAnswers, questions, answers, sessionMap]);

	const questionCodeById = useMemo(() => new Map(questions.map((question) => [question.id, question.code])), [questions]);
	const annotationCode = (item: AnnotationItem) => questionCodeById.get(item.question_id) ?? item.question_code ?? "";
	const tableCodes = useMemo(() => (reportModel ? reportTableCodes(reportModel) : new Set<string>()), [reportModel]);
	// Ordem de exibição: seção (prioridade) e ordem da questão.
	const questionOrder = useMemo(() => {
		const sorted = [...questions].sort(
			(a, b) =>
				(sessionMap.get(a.session?.code ?? "")?.priority ?? 0) - (sessionMap.get(b.session?.code ?? "")?.priority ?? 0) ||
				(a.order ?? 0) - (b.order ?? 0)
		);
		return new Map(sorted.map((question, index) => [question.code, index]));
	}, [questions, sessionMap]);

	// Threads abertos por questão de "SUA RESPOSTA"; as demais questões anotadas (abertas ou
	// resolvidas) formam a navegação de "Informações gerais".
	const summarizeReportAnnotations = (items: AnnotationItem[]) => {
		const countsByCode: Record<string, number> = {};
		const general = new Set<string>();
		let generalCount = 0;
		items.forEach((item) => {
			const code = questionCodeById.get(item.question_id) ?? item.question_code ?? "";
			if (!code) return;
			const openRoot = !item.parent_id && !item.resolved;
			if (tableCodes.has(code)) {
				if (openRoot) countsByCode[code] = (countsByCode[code] ?? 0) + 1;
				return;
			}
			general.add(code);
			if (openRoot) generalCount += 1;
		});
		const generalCodes = Array.from(general).sort(
			(a, b) => (questionOrder.get(a) ?? Number.MAX_SAFE_INTEGER) - (questionOrder.get(b) ?? Number.MAX_SAFE_INTEGER) || a.localeCompare(b)
		);
		return { countsByCode, generalCodes, generalCount };
	};
	const reportAnnotationSummary = useMemo(
		() => summarizeReportAnnotations(annotationItems),
		[annotationItems, questionCodeById, tableCodes, questionOrder]
	);

	const questionIdForCode = (code: string): number | null =>
		questions.find((question) => question.code === code)?.id ??
		reportAnswerInfo.find((info) => info.code === code)?.questionId ??
		annotationItems.find((item) => annotationCode(item) === code)?.question_id ??
		null;

	const openReportAnnotations = (questionId: number | null, generalIndex: number | null) => {
		if (questionId === null) return;
		setGeneralPanelIndex(generalIndex);
		setAnnotationQuestionId(questionId);
		void loadAnnotations(responseId);
		void loadParticipants();
	};

	// Link de notificação (?annotation=A): abre o painel na questão da anotação, com o thread em
	// destaque; no relatório, por "SUA RESPOSTA" ou já na página dela em "Informações gerais".
	const annotationParam = Number(searchParams?.get("annotation") ?? "") || null;
	useEffect(() => {
		if (!annotationParam || anonymousMode || !responseId || loading) return;
		if (handledAnnotationParamRef.current === annotationParam) return;
		const inForm = !finalResult && !resultViewOnly && !!currentSessionCode && questions.length > 0;
		if (!hasReport && !inForm) return;
		handledAnnotationParamRef.current = annotationParam;
		void (async () => {
			const result = await fetchAnnotations(responseId);
			if (!result.ok) return;
			const items = Array.isArray(result.data.items) ? result.data.items : [];
			setAnnotationItems(items);
			setAnnotationPerms({ can_add: !!result.data.can_add, can_resolve: !!result.data.can_resolve });
			setAnnotationsLoadedFor(responseId);
			const item = items.find((annotation) => annotation.id === annotationParam);
			if (!item) return;
			const root = item.parent_id ? items.find((annotation) => annotation.id === item.parent_id) ?? item : item;
			setAnnotationHighlightId(item.id);
			setAnnotationExpandResolved(!!root.resolved);
			void loadParticipants();
			if (hasReport) {
				const code = questionCodeById.get(item.question_id) ?? item.question_code ?? "";
				const generalIndex = tableCodes.has(code) ? -1 : summarizeReportAnnotations(items).generalCodes.indexOf(code);
				setGeneralPanelIndex(generalIndex >= 0 ? generalIndex : null);
				setAnnotationQuestionId(item.question_id);
				return;
			}
			// Formulário: vai à seção da questão quando ela é navegável; senão o painel abre sobre
			// a seção atual (o cabeçalho do painel mostra a questão).
			const question = questions.find((candidate) => candidate.id === item.question_id);
			const sessionCode = question?.session?.code;
			if (
				sessionCode &&
				sessionCode !== currentSessionCode &&
				sessionMap.has(sessionCode) &&
				(completedSessions.includes(sessionCode) || visitedSessions.includes(sessionCode))
			) {
				setCurrentSessionCode(sessionCode);
			}
			setAnnotationQuestionId(item.question_id);
			if (question) window.setTimeout(() => scrollToQuestion(question.code), 400);
		})();
	}, [annotationParam, anonymousMode, responseId, loading, hasReport, finalResult, resultViewOnly, currentSessionCode, questions.length]);

	const clearAnnotationFocus = () => {
		setAnnotationQuestionId(null);
		setGeneralPanelIndex(null);
		setAnnotationHighlightId(null);
		setAnnotationExpandResolved(false);
	};

	const goToGeneralPage = (index: number) => {
		const code = reportAnnotationSummary.generalCodes[index];
		const questionId = code ? questionIdForCode(code) : null;
		if (questionId === null) return;
		setGeneralPanelIndex(index);
		setAnnotationQuestionId(questionId);
	};

	const reportLocale = reportModel?.locale ?? "pt-BR";
	const pointsByCode = useMemo(() => {
		if (!showConfiguration || !canSeeFullConfiguration) return null;
		const format = new Intl.NumberFormat(reportLocale, { maximumFractionDigits: 2 });
		const map: Record<string, string> = {};
		reportAnswerInfo.forEach((info) => {
			if (info.points !== null) map[info.code] = t("responses.report.points_label").replace("{n}", format.format(info.points));
		});
		return map;
	}, [showConfiguration, canSeeFullConfiguration, reportAnswerInfo, reportLocale, t]);

	const reportScreenModel = useMemo(
		() => (reportModel ? applyReportExtras(reportModel, { showCode: showConfiguration, pointsByCode }) : null),
		[reportModel, showConfiguration, pointsByCode]
	);

	// PDF: com "Incluir anotações", selos "Anotações (n)" em "SUA RESPOSTA" e em "Informações
	// gerais" que levam à seção "Anotações" no fim (tópicos abertos por questão, com a resposta
	// dada, e as respostas de texto livre fora da Classificação de Risco). Desmarcado, nem selos
	// nem seção.
	const buildPdfReportModel = () => {
		if (!reportModel) return null;
		if (!includeAnnotations) return applyReportExtras(reportModel, { showCode: showConfiguration, pointsByCode });
		const labels: AppendixLabels = {
			anonymousAuthor: t("responses.annotations.anonymous_author"),
			unknownAuthor: t("responses.annotations.unknown_author"),
		};
		const byOrder = (a: string, b: string) =>
			(questionOrder.get(a) ?? Number.MAX_SAFE_INTEGER) - (questionOrder.get(b) ?? Number.MAX_SAFE_INTEGER) || a.localeCompare(b);
		// Código só com "Mostrar configuração", como no relatório.
		const questionLine = (code: string, text: string) => (showConfiguration ? `[${code}] ${text}` : text);
		const badge = (count: number) => t("responses.report.pdf_annotations_badge").replace("{n}", String(count));
		const threadsByCode = new Map<string, AnnotationThread[]>();
		groupThreads(annotationItems).open.forEach((thread) => {
			const code = annotationCode(thread.root);
			if (code) threadsByCode.set(code, [...(threadsByCode.get(code) ?? []), thread]);
		});
		const badgesByCode: Record<string, string> = {};
		const groups = Array.from(threadsByCode.keys())
			.sort(byOrder)
			.map((code) => {
				const threads = buildAppendixThreads(threadsByCode.get(code) ?? [], labels, anonymousMode);
				if (tableCodes.has(code)) badgesByCode[code] = badge(threads.length);
				const info = reportAnswerInfo.find((item) => item.code === code);
				const first = threadsByCode.get(code)?.[0]?.root;
				const live = questions.find((question) => question.code === code);
				const answers = info?.answerTexts ?? first?.answer_texts ?? [];
				return {
					code,
					questionLine: questionLine(code, info?.text ?? first?.question_text ?? live?.text ?? ""),
					sessionName: live?.session?.name ?? first?.session_name ?? null,
					answerLine: t("responses.report.answer_given").replace("{answer}", answers.join("; ") || t("responses.report.not_answered")),
					threads,
				};
			})
			.filter((group) => group.threads.length > 0);
		const freeTextItems = reportAnswerInfo
			.filter((info) => (info.type === "text" || info.type === "textarea") && !info.isTriage && info.answerTexts.length > 0)
			.sort((a, b) => byOrder(a.code, b.code))
			.map((info) => ({ code: info.code, questionLine: questionLine(info.code, info.text), answer: info.answerTexts.join("\n") }));
		const appendix =
			groups.length || freeTextItems.length
				? {
					title: t("responses.report.pdf_appendix_title"),
					exportedAt: t("responses.report.pdf_exported_at").replace("{date}", formatAnnotationDate(new Date().toISOString())),
					backLabel: t("responses.report.pdf_back_to_report"),
					groups,
					freeTexts: freeTextItems.length ? { title: t("responses.report.pdf_free_texts"), items: freeTextItems } : null,
				}
				: null;
		// "Informações gerais": tópicos das questões fora das tabelas; sem eles, o selo ainda leva
		// às respostas de texto livre.
		const generalCount = groups.reduce((total, group) => total + (tableCodes.has(group.code) ? 0 : group.threads.length), 0);
		const generalBadge = generalCount > 0 ? badge(generalCount) : appendix ? t("responses.report.pdf_appendix_title") : null;
		return applyReportExtras(reportModel, { showCode: showConfiguration, pointsByCode, badgesByCode, generalBadge, appendix });
	};

	const canAnnotateReport = anonymousMode || !!responseId;
	const reportAnnotationsUi: ReportAnnotationsUi | null = canAnnotateReport
		? {
			countsByCode: reportAnnotationSummary.countsByCode,
			canAdd: anonymousMode || annotationPerms.can_add,
			generalCount: reportAnnotationSummary.generalCount,
			generalNavigable: reportAnnotationSummary.generalCodes.length > 0,
			onOpenQuestion: (code) => openReportAnnotations(questionIdForCode(code), null),
			onOpenGeneral: () => {
				const code = reportAnnotationSummary.generalCodes[0];
				if (code) openReportAnnotations(questionIdForCode(code), 0);
			},
			include: includeAnnotations,
			onIncludeChange: setIncludeAnnotations,
			labels: { include: t("responses.report.include_annotations"), openCount: t("responses.report.open_annotations") },
		}
		: null;

	// Questão do painel aberto no relatório: texto da versão respondida e "Sua resposta".
	const reportPanelQuestion = (() => {
		if (!hasReport || annotationQuestionId === null) return null;
		const live = questions.find((question) => question.id === annotationQuestionId);
		const info = reportAnswerInfo.find((item) => item.questionId === annotationQuestionId);
		const item = annotationItems.find((annotation) => annotation.question_id === annotationQuestionId);
		return {
			id: annotationQuestionId,
			code: live?.code ?? info?.code ?? item?.question_code ?? "",
			text: info?.text ?? item?.question_text ?? live?.text ?? "",
			version: info?.version ?? live?.version ?? item?.question_version ?? 1,
			session: live?.session,
			sessionName: live?.session?.name ?? item?.session_name ?? null,
			answerTexts: info?.answerTexts ?? item?.answer_texts ?? [],
		};
	})();

	// ---- Wizard vertical (gov.br/ds) ----
	const [isNarrowScreen, setIsNarrowScreen] = useState(false);
	const [isCompactScreen, setIsCompactScreen] = useState(false);
	useEffect(() => {
		if (typeof window === "undefined") return;
		const narrow = window.matchMedia("(max-width: 991px)");
		const compact = window.matchMedia("(max-width: 991px)");
		const update = () => {
			setIsNarrowScreen(narrow.matches);
			setIsCompactScreen(compact.matches);
		};
		update();
		narrow.addEventListener("change", update);
		compact.addEventListener("change", update);
		return () => {
			narrow.removeEventListener("change", update);
			compact.removeEventListener("change", update);
		};
	}, []);
	// ---- Modo tela cheia (uma questão por vez) ----
	// Posição guardada pelo código da questão; o espaço de anotações ("docked") fica aberto até
	// "Recolher". focusLandRef: ao trocar de seção, cai na 1ª questão ("Avançar seção") ou na
	// última ("Voltar seção").
	const [focusMode, setFocusMode] = useState(false);
	const [focusQuestionCode, setFocusQuestionCode] = useState<string | null>(null);
	const [focusPanelOpen, setFocusPanelOpen] = useState(false);
	const [focusLiveMessage, setFocusLiveMessage] = useState("");
	const [browserFullscreen, setBrowserFullscreen] = useState(false);
	const focusModeRef = useRef(false);
	focusModeRef.current = focusMode;
	const focusLandRef = useRef<"first" | "last">("first");
	const focusContainerRef = useRef<HTMLDivElement>(null);
	const formContainerRef = useRef<HTMLDivElement | null>(null);
	const focusVisibleRef = useRef<{ session: string; codes: string[] }>({ session: "", codes: [] });
	// Handlers definidos depois dos retornos antecipados, usados pelo modo tela cheia.
	const handlePreSubmitRef = useRef<(() => void) | null>(null);
	const handleNavigateToSessionRef = useRef<((code: string) => void) | null>(null);
	const focusCodes = visibleQuestions.map((question) => question.code);
	const focusCodesKey = focusCodes.join("|");

	// Ao trocar de secao: o conteudo do painel volta ao topo e o wizard vai ao topo da
	// area visivel (suave, salvo prefers-reduced-motion). O foco vai ao titulo da secao.
	// Na tela cheia a pagina fica parada (a sobreposicao mostra a nova secao).
	useEffect(() => {
		if (!currentSessionCode) return;
		if (panelRef.current) panelRef.current.scrollTop = 0;
		if (focusModeRef.current) return;
		// Em telas estreitas (o painel flui na pagina) leva o wizard a area visivel; em telas largas
		// NAO rola a pagina, para o cabecalho (incl. "Filtrar por atores") seguir visivel por default.
		if (isNarrowScreen) {
			wizardRef.current?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
		}
		// A etapa ativa fica visivel na coluna de etapas (que rola por dentro quando ha muitas secoes).
		const progress = wizardRef.current?.querySelector<HTMLElement>(".wizard-progress");
		const activeStep = progress?.querySelector<HTMLElement>(".wizard-progress-btn[active]");
		if (progress && activeStep) {
			progress.scrollTop = Math.max(0, activeStep.offsetTop - progress.clientHeight / 2 + activeStep.offsetHeight / 2);
		}
		sectionTitleRef.current?.focus({ preventScroll: true });
	}, [currentSessionCode]);
	// Ao abrir o relatorio, a tela vai para o topo (a pagina costuma estar rolada ate o wizard).
	useEffect(() => {
		if (!finalResult || !reportModel) return;
		if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "auto" });
		reportTopRef.current?.scrollIntoView({ block: "start", behavior: "auto" });
	}, [finalResult, reportModel]);
	const scrollToQuestion = (code: string) => {
		const el = questionRefs.current[code];
		if (!el) return;
		el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
		const input = el.querySelector<HTMLElement>("input, textarea, select");
		input?.focus({ preventScroll: true });
	};
	type WizardStep = { key: string; code: string | null; name: string; info?: string; state: "done" | "active" | "future" | "placeholder" };
	const wizardSteps = useMemo<WizardStep[]>(() => {
		// Ordem = ordem da cadeia de secoes (formulario inicial -> next_session_code), e nao a ordem
		// em que foram enviadas; com a ordem de envio, "Voltar" a partir de uma secao ja enviada
		// reordenava a lista e alternava entre duas secoes.
		const steps: WizardStep[] = [];
		const seen = new Set<string>();
		const stateOf = (code: string): WizardStep["state"] =>
			code === currentSessionCode ? "active" : completedSessions.includes(code) ? "done" : "future";
		const push = (code: string | null, name: string, state: WizardStep["state"], info?: string) => {
			if (code) {
				if (seen.has(code)) return;
				seen.add(code);
			}
			steps.push({ key: code ?? `placeholder-${steps.length}`, code, name, info, state });
		};
		const triageCode =
			(selectedTriageCode && sessionMap.has(selectedTriageCode) ? selectedTriageCode : null) ??
			(currentSession?.is_triage ? currentSession.code : null) ??
			completedSessions.find((code) => sessionMap.get(code)?.is_triage) ??
			null;
		if (triageCode) push(triageCode, sessionMap.get(triageCode)!.name, stateOf(triageCode));
		// Inicio da cadeia: o resultado da triagem em memoria; sem ele (retomada), a 1a secao
		// concluida fora da triagem ou a secao atual.
		let next: string | null =
			lastTriageEvaluation?.nextSessionCode ??
			completedSessions.find((code) => code !== triageCode && sessionMap.has(code)) ??
			(currentSession && !currentSession.is_triage ? currentSession.code : null);
		if (!next || next === "RESULT" || !sessionMap.has(next)) {
			if (currentSession?.is_triage && !completedSessions.includes(currentSession.code)) {
				// Ainda na Classificacao de Risco: o formulario seguinte depende do resultado.
				push(null, t("responses.wizard.next_form"), "placeholder", t("responses.wizard.next_form_info"));
			}
		} else {
			let guard = 0;
			while (next && next !== "RESULT" && !seen.has(next) && guard < 60) {
				// Anotacao explicita: sem ela o TS acusa circularidade (o tipo de `next` no laco
				// depende de `session`, que depende de `next`).
				const session: Session | undefined = sessionMap.get(next);
				if (!session) break;
				push(next, session.name, stateOf(next));
				next = session.next_session_code ?? null;
				guard += 1;
			}
		}
		// Secoes concluidas fora da cadeia (casos raros) e a atual, se ainda nao listadas, no fim.
		completedSessions.forEach((code) => {
			const session = sessionMap.get(code);
			if (session && !seen.has(code)) push(code, session.name, stateOf(code));
		});
		if (currentSession && !seen.has(currentSession.code)) push(currentSession.code, currentSession.name, "active");
		return steps;
	}, [completedSessions, currentSession, currentSessionCode, sessionMap, lastTriageEvaluation, selectedTriageCode, t]);
	const activeStepIndex = useMemo(() => wizardSteps.findIndex((step) => step.state === "active"), [wizardSteps]);
	const previousStepCode = useMemo(() => {
		for (let i = activeStepIndex - 1; i >= 0; i -= 1) {
			if (wizardSteps[i].state === "done" && wizardSteps[i].code) return wizardSteps[i].code as string;
		}
		return null;
	}, [wizardSteps, activeStepIndex]);

	// Etapa navegavel: a ativa, uma ja concluida, ou uma ja visitada nesta resposta
	// (permite voltar a uma secao em andamento sem reenviar a anterior).
	const isStepNavigable = (step: WizardStep) =>
		step.state === "active" || step.state === "done" || (step.code ? visitedSessions.includes(step.code) : false);
	const wizardAttributes: Record<string, string> = { vertical: "", scroll: "", ...(isCompactScreen ? { collapsed: "" } : {}) };
	const wizardStyle = {
		"--wizard-max-height": isNarrowScreen ? "none" : "calc(100vh - 160px)",
		"--wizard-min-height": "420px",
		// Em telas estreitas a coluna de numeros fica fixa ao rolar (abaixo do cabecalho fixo do layout logado).
		"--aie-sticky-top": anonymousMode ? "8px" : "112px",
		// Abaixo do cabecalho fixo do layout logado (104px); no anonimo nao ha cabecalho fixo.
		scrollMarginTop: anonymousMode ? 16 : 120,
	} as CSSProperties;

	// Troca de seção na tela cheia: 1ª questão da nova seção ("Avançar seção") ou a última
	// ("Voltar seção").
	useEffect(() => {
		if (!focusMode) return;
		setFocusQuestionCode(focusCodes.length ? (focusLandRef.current === "last" ? focusCodes[focusCodes.length - 1] : focusCodes[0]) : null);
		focusLandRef.current = "first";
	}, [currentSessionCode]);

	// Condicionais na mesma seção: avisa quantas questões entraram ou saíram e, se a questão atual
	// deixou de valer, vai para a próxima visível.
	useEffect(() => {
		const previous = focusVisibleRef.current;
		focusVisibleRef.current = { session: currentSessionCode, codes: focusCodes };
		if (!focusMode || previous.session !== currentSessionCode) return;
		const added = focusCodes.filter((code) => !previous.codes.includes(code)).length;
		const removed = previous.codes.filter((code) => !focusCodes.includes(code)).length;
		if (added) {
			setFocusLiveMessage(t(added === 1 ? "responses.focus.added_one" : "responses.focus.added_many").replace("{n}", String(added)));
		} else if (removed) {
			setFocusLiveMessage(t(removed === 1 ? "responses.focus.removed_one" : "responses.focus.removed_many").replace("{n}", String(removed)));
		}
		if (focusQuestionCode && !focusCodes.includes(focusQuestionCode)) {
			const oldIndex = previous.codes.indexOf(focusQuestionCode);
			const next = previous.codes.slice(oldIndex + 1).find((code) => focusCodes.includes(code)) ?? focusCodes[focusCodes.length - 1] ?? null;
			setFocusQuestionCode(next);
		}
	}, [focusCodesKey, currentSessionCode, focusMode]);

	// Página atrás da sobreposição: sem rolagem e inerte (o clique num rótulo não pode marcar o
	// campo escondido).
	useEffect(() => {
		if (!focusMode) return;
		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		const background = formContainerRef.current;
		background?.setAttribute("inert", "");
		background?.setAttribute("aria-hidden", "true");
		return () => {
			document.body.style.overflow = previousOverflow;
			background?.removeAttribute("inert");
			background?.removeAttribute("aria-hidden");
		};
	}, [focusMode]);

	useEffect(() => {
		const onChange = () => setBrowserFullscreen(!!document.fullscreenElement);
		document.addEventListener("fullscreenchange", onChange);
		return () => document.removeEventListener("fullscreenchange", onChange);
	}, []);

	const focusIndex = focusQuestionCode ? focusCodes.indexOf(focusQuestionCode) : -1;
	const focusQuestion = focusIndex >= 0 ? visibleQuestions[focusIndex] : null;

	const openFocusMode = () => {
		const first = visibleQuestions.find((question) => !hasValue(answers[question.code])) ?? visibleQuestions[0];
		setAnnotationQuestionId(null);
		setFocusQuestionCode(first?.code ?? null);
		setFocusPanelOpen(false);
		setFocusLiveMessage("");
		focusVisibleRef.current = { session: currentSessionCode, codes: focusCodes };
		setFocusMode(true);
	};

	// Sai da tela cheia; a página rola até a questão atual e o foco vai para ela.
	const leaveFocusMode = (scrollToCurrent: boolean) => {
		const code = focusQuestionCode;
		setFocusMode(false);
		setFocusPanelOpen(false);
		if (document.fullscreenElement) void document.exitFullscreen().catch(() => { });
		if (scrollToCurrent && code) window.setTimeout(() => scrollToQuestion(code), 60);
	};

	// Troca de projeto: o rascunho do projeto anterior não é apagado (fica salvo até o último
	// "Avançar" e pode ser retomado); aqui só se descarta o estado local. No projeto novo, o
	// efeito de busca de rascunho (continue=true) retoma o último em andamento, como o
	// "Continuar" de Meus Projetos, ou o formulário fica limpo, sem gravar nada até o primeiro
	// salvamento, como o "Responder".
	const switchProject = (value: string) => {
		// Respostas vazias: o pré-preenchimento do projeto novo entra pelo efeito de projectPrefill
		// depois do render (aqui projectPrefill ainda é o do projeto anterior).
		startNewResponse(selectedTriageCode, {});
		setPendingCompletion(null);
		setAnnotationPerms({ can_add: true, can_resolve: true });
		setAnnotationLoadError(null);
		setAnnotationHighlightId(null);
		setAnnotationExpandResolved(false);
		setParticipants([]);
		resumedResponseIdRef.current = null;
		resolvedDraftProjectRef.current = null;
		if (focusMode) leaveFocusMode(false);
		setSelectedProjectId(value);
		// O Next sincroniza replaceState com useSearchParams: recarregar mantém o projeto.
		const query = value ? `?project=${encodeURIComponent(value)}&continue=true` : "";
		window.history.replaceState(null, "", `${window.location.pathname}${query}`);
	};

	const handleSelectProject = (value: string) => {
		if (value === selectedProjectId) return;
		// Primeiro projeto escolhido depois de começar a responder: as respostas seguem para ele.
		if (!selectedProjectId && hasProgress) {
			setSelectedProjectId(value);
			return;
		}
		const pendingAnnotation = Object.values(annotationDrafts).some((draft) => draftHasContent(draft));
		if (!hasProgress && !pendingAnnotation) {
			switchProject(value);
			return;
		}
		showDialog(
			t("responses.switch_project_title"),
			t("responses.switch_project_confirm"),
			"#1451B4",
			t("responses.switch_project_ok"),
			"info",
			() => switchProject(value),
			true,
			t("common.no")
		);
	};

	const requestExitFocusMode = () => {
		const pending = Object.values(annotationDrafts).some((draft) => draftHasContent(draft));
		if (!pending) {
			leaveFocusMode(true);
			return;
		}
		showDialog(
			t("responses.annotations.discard_title"),
			t("responses.annotations.discard_confirm"),
			"#1451B4",
			t("dlg.yes"),
			"info",
			() => {
				setAnnotationDrafts({});
				leaveFocusMode(true);
			},
			true,
			t("common.no")
		);
	};

	const goFocusTo = (index: number) => {
		const code = focusCodes[index];
		if (code) setFocusQuestionCode(code);
	};

	// Na última questão, "Avançar seção" usa o mesmo caminho do botão Avançar (validação,
	// revisão da Classificação de Risco, pendências e POST); na primeira, "Voltar seção".
	const goFocusNext = (allowSection: boolean) => {
		if (focusIndex >= 0 && focusIndex < focusCodes.length - 1) {
			goFocusTo(focusIndex + 1);
			return;
		}
		if (!allowSection) return;
		focusLandRef.current = "first";
		handlePreSubmitRef.current?.();
	};

	const goFocusPrev = (allowSection: boolean) => {
		if (focusIndex > 0) {
			goFocusTo(focusIndex - 1);
			return;
		}
		if (!allowSection || !previousStepCode) return;
		focusLandRef.current = "last";
		handleNavigateToSessionRef.current?.(previousStepCode);
	};

	const openFocusAnnotations = () => {
		if (!anonymousMode && !selectedProjectId) {
			showDialog(t("dlg.attention"), t("responses.annotations.select_project"), "#1451B4", "OK", "error", () => { });
			return;
		}
		setFocusPanelOpen(true);
		void loadAnnotations(responseId);
		void loadParticipants();
	};

	const toggleBrowserFullscreen = () => {
		if (document.fullscreenElement) void document.exitFullscreen().catch(() => { });
		else void document.documentElement.requestFullscreen().catch(() => { });
	};

	// Teclado na tela cheia. Esc em camadas: a lista do "@" e os diálogos tratam o próprio Esc
	// (defaultPrevented / diálogo aberto); com a tela inteira do navegador ativa, o navegador sai
	// dela; senão, sai do modo. Esc não recolhe o espaço de anotações. ← → só fora de campos e do
	// painel. Tab fica preso na sobreposição.
	useEffect(() => {
		if (!focusMode) return;
		const onKey = (event: KeyboardEvent) => {
			if (event.defaultPrevented) return;
			const overlay = focusContainerRef.current;
			if (!overlay) return;
			const otherDialogOpen =
				isReviewModalOpen || !!pendingCompletion || !!document.querySelector('[id^="headlessui-dialog"]');
			if (event.key === "Escape") {
				if (otherDialogOpen || document.fullscreenElement) return;
				event.preventDefault();
				requestExitFocusMode();
				return;
			}
			if (otherDialogOpen) return;
			const target = event.target as HTMLElement | null;
			if ((event.key === "ArrowRight" || event.key === "ArrowLeft") && !event.altKey && !event.ctrlKey && !event.metaKey) {
				const inField = !!target?.closest('input, textarea, select, [contenteditable="true"], [role="listbox"]');
				const inPanel = !!target?.closest("[data-focus-panel]");
				if (inField || inPanel) return;
				event.preventDefault();
				if (event.key === "ArrowRight") goFocusNext(false);
				else goFocusPrev(false);
				return;
			}
			if (event.key !== "Tab") return;
			const focusables = Array.from(
				overlay.querySelectorAll<HTMLElement>(
					'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
				)
			).filter((el) => el.offsetParent !== null);
			if (!focusables.length) return;
			const first = focusables[0];
			const last = focusables[focusables.length - 1];
			if (!overlay.contains(document.activeElement)) {
				event.preventDefault();
				first.focus();
			} else if (event.shiftKey && document.activeElement === first) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault();
				first.focus();
			}
		};
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	});

	// O relatório (Concluir) encerra o modo.
	useEffect(() => {
		if (finalResult && focusMode) leaveFocusMode(false);
	}, [finalResult]);

	if (resultViewOnly && !finalResult) {
		return (
			<PageFrame hideSidebar>
				<div className="flex justify-center py-10 px-4 sm:px-6">
					<div className="w-full max-w-3xl rounded-3xl bg-white p-6 text-center shadow-xl">
						<p className="text-sm text-gray-500">{t("dlg.loading_final_result")}</p>
					</div>
				</div>
			</PageFrame>
		);
	}

	if (finalResult && reportModel) {
		return (
			<PageFrame hideSidebar>
				<div ref={reportTopRef} style={{ scrollMarginTop: anonymousMode ? 0 : 120 }}>
					<ResultReport
						model={reportScreenModel ?? reportModel}
						isExporting={isExportingResult}
						onExport={handleExportResult}
						annotations={reportAnnotationsUi}
						configuration={{ show: showConfiguration, onChange: setShowConfiguration, label: t("responses.show_configuration") }}
					/>
				</div>
				{reportPanelQuestion && (
					<AnnotationPanel
						variant={isNarrowScreen ? "sheet" : "drawer"}
						title={t("responses.annotations.title")}
						context={{
							questionId: reportPanelQuestion.id,
							questionText: reportPanelQuestion.text,
							questionCode: reportPanelQuestion.code,
							sessionName: reportPanelQuestion.sessionName,
							answerLine: t("responses.report.answer_given").replace(
								"{answer}",
								reportPanelQuestion.answerTexts.join("; ") || t("responses.report.not_answered")
							),
						}}
						showCode={showConfiguration}
						nav={
							generalPanelIndex !== null
								? {
									index: generalPanelIndex,
									total: reportAnnotationSummary.generalCodes.length,
									onPrev: () => goToGeneralPage(generalPanelIndex - 1),
									onNext: () => goToGeneralPage(generalPanelIndex + 1),
								}
								: null
						}
						threads={groupThreads(annotationItems, reportPanelQuestion.id)}
						loading={annotationLoading}
						countsKnown={annotationCountsKnown}
						loadError={annotationLoadError}
						canAdd={anonymousMode || annotationPerms.can_add}
						canResolve={anonymousMode || annotationPerms.can_resolve}
						anonymous={anonymousMode}
						participants={participants}
						drafts={annotationDrafts}
						onDraftChange={handleAnnotationDraftChange}
						onRegister={(parentId, draftKey) =>
							registerAnnotation(
								{
									id: reportPanelQuestion.id,
									code: reportPanelQuestion.code,
									text: reportPanelQuestion.text,
									version: reportPanelQuestion.version,
									session: reportPanelQuestion.session,
								},
								parentId,
								draftKey
							)
						}
						onResolve={resolveThread}
						onRequestClose={() => requestCloseAnnotations(reportPanelQuestion.id, clearAnnotationFocus)}
						highlightId={annotationHighlightId}
						expandResolved={annotationExpandResolved}
						t={t}
					/>
				)}
			</PageFrame>
		);
	}

	const handleNavigateToSession = (code: string) => {
		if (!code) return;
		if (!sessionMap.has(code)) {
			showDialog(t("dlg.attention"), t("dlg.no_previous_session"), "#1451B4", "OK", "error", () => { });
			return;
		}
		setCurrentSessionCode(code);
	};

	const handlePreSubmit = () => {
		const unanswered = findFirstUnansweredQuestion();
		if (unanswered) {
			showDialog(
				t("dlg.attention"),
				t("dlg.answer_all_questions"),
				"#1451B4",
				"OK",
				"error",
				() => { }
			);
			// Na tela cheia, vai para a questão pendente em vez de rolar a página.
			if (focusModeRef.current) setFocusQuestionCode(unanswered.code);
			else scrollToQuestion(unanswered.code);
			return;
		}

		if (!currentSession) {
			showDialog(t("dlg.attention"), t("dlg.no_session_available_at_moment"), "#1451B4", "OK", "error", () => { });
			return;
		}

		// Portao de completude (o filtro de atores nao reduz a exigencia):
		// - triagem: todas as questoes aplicaveis da propria triagem (a classificacao depende delas);
		// - RESULT: todas as questoes aplicaveis de toda a resposta.
		if (currentSession.is_triage || isFinalStep) {
			const missing = isFinalStep
				? collectUnansweredInResponse()
				: collectUnansweredInSection(currentSessionCode);
			if (missing.length) {
				setPendingCompletion({ first: missing[0], total: missing.length });
				return;
			}
		}

		const payload = buildSubmissionPayload();
		if (!payload) return;

		if (currentSession.is_triage) {
			const evaluation = evaluateCurrentSession();
			if (!evaluation) {
				showDialog(t("dlg.attention"), t("dlg.could_not_calculate_triage_classification"), "#1451B4", "OK", "error", () => { });
				return;
			}
			setPendingSubmission({ payload, session: currentSession });
			setPendingEvaluation(evaluation);
			setIsReviewModalOpen(true);
			return;
		}

		void submitPreparedData(payload, currentSession);
	};

	handlePreSubmitRef.current = handlePreSubmit;
	handleNavigateToSessionRef.current = handleNavigateToSession;

	// Portao do relatorio: "Vou responder agora" — limpa o filtro de atores e posiciona na 1a pendente
	// (sai da tela cheia, se estiver nela, e rola a página como sempre).
	const handleAnswerMissingNow = () => {
		if (!pendingCompletion) return;
		if (focusModeRef.current) leaveFocusMode(false);
		const { first } = pendingCompletion;
		setSelectedActors([]);
		if (first.sessionCode !== currentSessionCode) setCurrentSessionCode(first.sessionCode);
		setPendingCompletion(null);
		window.setTimeout(() => scrollToQuestion(first.question.code), 150);
	};

	// Portao do relatorio: "Salvar e continuar depois" — persiste a secao atual como em
	// andamento (SUBMITTED), sem gerar o resultado, e volta para Meus Projetos.
	const handleSaveDraftAndExit = async () => {
		setPendingCompletion(null);
		if (anonymousMode || !currentSession) return;
		const payload = buildSubmissionPayload();
		if (!payload) return;
		// Nada a persistir e nenhum rascunho ainda criado (ex.: secao so com questoes de outros
		// atores): apenas volta para Meus Projetos, sem um POST vazio que o backend recusaria.
		if (!payload.answers.length && !responseId) {
			window.location.href = "/projects";
			return;
		}
		const meta = buildResponseMeta(currentSession, currentSession.code, false);
		const requestBody: Record<string, unknown> = {
			project_id: payload.projectId,
			answers: payload.answers,
			status: "SUBMITTED",
			response_id: responseId ?? undefined,
			meta,
		};
		try {
			setSubmitting(true);
			const res = await fetchApi("responses", "POST", requestBody);
			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				showDialog(t("dlg.attention"), typeof data?.message === "string" ? t(data.message) : t("dlg.could_not_register_answers"), "#E02424", "OK", "error", () => { });
				return;
			}
			window.location.href = "/projects";
		} catch (error) {
			console.error(error);
			showDialog(t("dlg.attention"), t("dlg.error_sending_answers"), "#E02424", "OK", "error", () => { });
		} finally {
			setSubmitting(false);
		}
	};

	const handleConfirmReview = () => {
		if (!pendingSubmission || !pendingEvaluation) return;
		setIsReviewModalOpen(false);
		void submitPreparedData(pendingSubmission.payload, pendingSubmission.session, pendingEvaluation);
	};

	const handleCancelReview = () => {
		setIsReviewModalOpen(false);
		setPendingSubmission(null);
		setPendingEvaluation(null);
	};

	// Clicar numa alternativa com o mouse nao move o foco para o input: o foco faria o navegador
	// rolar os containers para exibi-lo (a posicao da tela nao deve mudar ao responder).
	// Teclado continua focando normalmente.
	const preventFocusOnClick = (event: MouseEvent<HTMLLabelElement>) => event.preventDefault();

	// idPrefix: a tela cheia renderiza a mesma questão com ids/names próprios (a lista normal
	// continua no DOM, inerte).
	const renderQuestionField = (question: Question, idPrefix = "") => {
		const type = (question.type || "").toLowerCase();
		const value = answers[question.code] ?? (type === "checkbox" ? [] : "");
		const options = parseOptions(question.options);

		if (type === "textarea") {
			return (
				<textarea
					className="mt-2 w-full rounded-xl border border-gray-200 bg-white/70 p-3 text-sm focus:border-[#0F3B62] focus:outline-none"
					rows={4}
					value={(value as string) ?? ""}
					onChange={(event) => handleTextChange(question, event.target.value)}
				/>
			);
		}

		if (type === "text") {
			return (
				<input
					className="mt-2 w-full rounded-xl border border-gray-200 bg-white/70 p-3 text-sm focus:border-[#0F3B62] focus:outline-none"
					value={(value as string) ?? ""}
					onChange={(event) => handleTextChange(question, event.target.value)}
				/>
			);
		}

		if (type === "radio" || type === "multiple_choice") {
			if (!options.length) {
				return <p className="mt-2 text-sm text-gray-500">{t("responses.no_options_configured")}</p>;
			}
			return (
				<div className="mt-3 space-y-2">
					{options.map((option) => {
						const optionValue = String(option.value);
						const inputId = `${idPrefix}${question.code}-${optionValue}`; // Criar ID único
						return (
							<div key={optionValue} className="br-radio">
								<input
									id={inputId}
									type="radio"
									name={`${idPrefix}${question.code}`}
									value={optionValue}
									checked={value === optionValue}
									onChange={() => handleRadioChange(question, optionValue)}
								/>
								<label htmlFor={inputId} onMouseDown={preventFocusOnClick}>
									<div className="pb-4">
										<p className="text-sm font-medium text-gray-800 mb-0 whitespace-pre-line" >
											{option.text || optionValue}
										</p>
										{showConfiguration && canSeeFullConfiguration && typeof option.points !== "undefined" && (
											<p className="text-xs text-danger-500 font-bold">
												{t("responses.impact")}: {option.points} {t("responses.score")}
											</p>
										)}
									</div>
								</label>
							</div>
						);
					})}
				</div>
			);
		}

		if (type === "checkbox") {
			const current = Array.isArray(value) ? value : [];
			if (!options.length) {
				return <p className="mt-2 text-sm text-gray-500">{t("responses.no_options_configured")}</p>;
			}
			return (
				<div className="mt-3 space-y-2">
					{options.map((option) => {
						const optionValue = String(option.value);
						const inputId = `${idPrefix}${question.code}-${optionValue}`; // ID único
						return (
							<div key={optionValue} className="br-checkbox mb-2">
								<input
									id={inputId}
									type="checkbox"
									value={optionValue}
									checked={current.includes(optionValue)}
									onChange={() => handleCheckboxChange(question, optionValue)}
								/>
								<label htmlFor={inputId} onMouseDown={preventFocusOnClick}>
									<div className="pb-4">
										<p className="text-sm font-medium text-gray-800 mb-0 whitespace-pre-line">
											{option.text || optionValue}
										</p>
										{showConfiguration && canSeeFullConfiguration && typeof option.points !== "undefined" && (
											<p className="text-xs text-danger-500 font-bold">
												{t("responses.impact")}: {option.points} {t("responses.score")}
											</p>
										)}
									</div>
								</label>
							</div>
						);
					})}
				</div>
			);
		}

		return (
			<input
				className="mt-2 w-full rounded-xl border border-gray-200 bg-white/70 p-3 text-sm focus:border-[#0F3B62] focus:outline-none"
				value={(value as string) ?? ""}
				onChange={(event) => handleTextChange(question, event.target.value)}
			/>
		);
	};

	return (
		<PageFrame hideSidebar>
			<div ref={formContainerRef} className="flex justify-center px-4 sm:px-6">
				<div className="w-full max-w-6xl space-y-6">
					<div className="br-card">
						<div className="card-content bg-gradient-to-r from-[#1451B4] to-[#0F3B62] p-6 text-white">
							<div className="flex flex-wrap items-center justify-between gap-4">
								<div>
									<h1 className="text-2xl text-white font-semibold inline-flex items-center flex-wrap" style={{ margin: 0 }}>
										{t("responses.form_evaluation")}
										<HelpTooltip text={t("responses.form_evaluation.help")} iconClassName="text-white hover:text-white/80 focus:text-white/80" />
									</h1>
									{currentSession && (
										<p className="mt-1 text-sm text-white/85">
											{t("responses.session_current")}: <strong>{currentSession.name}</strong>
										</p>
									)}
								</div>
								<div className="text-right">
									<p className="text-sm text-white/80">{t("responses.progress")}</p>
									<p className="text-3xl text-white font-semibold">{completionRate}%</p>
									<p className="text-xs text-white/80">{answeredCount} {t("responses.of")} {visibleQuestions.length} {t("responses.questions_answered")}</p>
								</div>
							</div>

							<div className="mt-6 text-white/90  bg-white/20 p-4 backdrop-blur">
								{!anonymousMode && (
									<>
										<span className="text-sm font-medium text-white">
											{t("responses.select_project")}<b className="text-pink-200"> *</b>
										</span>
										<Select<SearchSelectOption, false>
											inputId="responses-project-select"
											classNamePrefix="aie-select"
											className="mt-2"
											instanceId="responses-project-select"
											isClearable
											isSearchable
											menuPortalTarget={selectMenuPortalTarget ?? undefined}
											menuPosition="fixed"
											noOptionsMessage={() => t("common.noResults")}
											options={projectOptions}
											placeholder={t("responses.select_project_placeholder")}
											styles={responseSelectStyles}
											value={selectedProjectOption}
											onChange={(option: SingleValue<SearchSelectOption>) => handleSelectProject(option?.value ?? "")}
										/>
									</>
								)}

								{triageSessions.length > 0 && (
									<div className={anonymousMode ? "" : "mt-4"}>
										<span className="text-sm font-medium text-white">
											{t("responses.select_triage_session") ?? "Selecione um formulário"}<b className="text-pink-200"> *</b>
										</span>
										<Select<SearchSelectOption, false>
											inputId="responses-triage-session-select"
											classNamePrefix="aie-select"
											className="mt-2"
											instanceId="responses-triage-session-select"
											isClearable
											isSearchable
											menuPortalTarget={selectMenuPortalTarget ?? undefined}
											menuPosition="fixed"
											noOptionsMessage={() => t("common.noResults")}
											options={triageSessionOptions}
											placeholder="Selecione um formulário"
											styles={responseSelectStyles}
											value={selectedTriageOption}
											onChange={(option: SingleValue<SearchSelectOption>) => handleSelectTriageSession(option?.value ?? "")}
										/>
									</div>
								)}
							</div>

							{canSeeFullConfiguration && currentSession && actorOptionItems.length > 0 && (
								<div className="mt-4">
									<span className="text-sm font-medium text-white inline-flex items-center">
										{t("responses.actors_filter.label")}
										<HelpTooltip text={t("responses.actors_filter.help")} iconClassName="text-white hover:text-white/80 focus:text-white/80" />
									</span>
									<Select<SearchSelectOption, true>
										inputId="responses-actors-select"
										classNamePrefix="aie-select"
										className="mt-2"
										instanceId="responses-actors-select"
										isMulti
										closeMenuOnSelect={false}
										isSearchable
										menuPortalTarget={selectMenuPortalTarget ?? undefined}
										menuPosition="fixed"
										noOptionsMessage={() => t("common.noResults")}
										options={actorOptionItems}
										placeholder={t("responses.actors_filter.placeholder")}
										styles={responseSelectStyles as unknown as StylesConfig<SearchSelectOption, true>}
										value={actorOptionItems.filter((opt) => selectedActors.includes(String(opt.value)))}
										onChange={(vals) => setSelectedActors(vals.map((v) => String(v.value)))}
									/>
								</div>
							)}

							<div className="br-switch aie-config-switch mt-4">
								<input
									id="responses-show-configuration"
									type="checkbox"
									checked={showConfiguration}
									onChange={(event) => setShowConfiguration(event.target.checked)}
								/>
								<label htmlFor="responses-show-configuration" className="aie-config-label" style={{ color: "#fff" }}>
									{t("responses.show_configuration")}
								</label>
							</div>
						</div>
					</div>

					{loading && (
						<div className="br-card">
							<div className="card-content bg-white p-6 text-center">
								<p className="text-sm text-gray-500">{t("responses.loading_sessions_questions")}</p>
							</div>
						</div>
					)}

					{!loading && !currentSession && (
						<div className="br-card">
							<div className="card-content bg-white p-6 text-center">
								<p className="text-sm text-gray-500">{t("responses.no_active_session_found")}</p>
							</div>
						</div>
					)}

					{currentSession && (
						<div className="br-card aie-wizard-card">
							<div className="card-content p-0">
								<div ref={wizardRef} className="br-wizard aie-wizard" {...wizardAttributes} style={wizardStyle}>
									<div className="wizard-progress">
										{wizardSteps.map((step, index) => (
											<button
												key={step.key}
												type="button"
												className={`wizard-progress-btn${isStepNavigable(step) ? "" : " aie-step-future"}`}
												title={step.name}
												aria-label={`${index + 1}. ${step.name}`}
												{...({ step: String(index + 1) } as Record<string, string>)}
												{...(step.state === "active" ? ({ active: "" } as Record<string, string>) : {})}
												// Etapas futuras: aparencia de desabilitada (classe), mas sem o atributo disabled —
												// botao desabilitado nao recebe :hover/title no Chrome, e o nome aparece on-hover.
												aria-disabled={!isStepNavigable(step) ? "true" : undefined}
												aria-current={step.state === "active" ? "step" : undefined}
												onClick={() => isStepNavigable(step) && step.code && handleNavigateToSession(step.code)}
											>
												{/* So a etapa ativa, a anterior e a proxima mostram o nome; as demais so o numero (nome on-hover). */}
												<span className={`info${Math.abs(index - activeStepIndex) <= 1 ? "" : " aie-step-info-hidden"}`}>
													{step.name}
													{step.info ? <span className="aie-wizard-step-info">{step.info}</span> : null}
												</span>
											</button>
										))}
									</div>
									<div
										className="wizard-form"
										// Navegadores sem overflow:clip: se o foco num input rolar este container, volta ao topo.
										onScroll={(event) => {
											if (event.currentTarget.scrollTop !== 0) event.currentTarget.scrollTop = 0;
										}}
									>
										<div className="wizard-panel" {...({ active: "" } as Record<string, string>)}>
											<div className="wizard-panel-content" ref={panelRef}>
												<div key={currentSession.id} className="border-b border-gray-200 pb-4">
													<div className="flex flex-wrap items-start justify-between gap-3">
														<div>
															<p className={reportStyles.label}>{t("sessions.one")}</p>
															<h2
																ref={sectionTitleRef}
																tabIndex={-1}
																className="aie-section-title text-gray-900 outline-none"
															>
																{currentSession.name}
															</h2>
														</div>
														{visibleQuestions.length > 0 && (
															<button
																type="button"
																className="br-button secondary small aie-icon-text"
																aria-haspopup="dialog"
																onClick={openFocusMode}
															>
																<i className="fas fa-expand" aria-hidden="true"></i>
																{t("responses.focus.enter")}
															</button>
														)}
													</div>
													{showConfiguration && canSeeFullConfiguration && <p className="text-xs text-gray-500">{t("sessions.code")}: {currentSession.code}</p>}
													{currentSession.description && (
														<p className="mt-2 text-base text-gray-600">{currentSession.description}</p>
													)}
												</div>

												<div className="mt-6 space-y-6">
													{currentQuestions.map((question) => {
														if (!isQuestionVisible(question)) return null;
														return (
															<div key={question.id} ref={(el) => { questionRefs.current[question.code] = el; }} className="br-card border border-gray-200 scroll-mt-6">
																<div key={question.id} className="card-content p-5">
																	{/* [Anotar] fica fixo no canto; o enunciado quebra antes dele. */}
																	<div className="flex items-start gap-3">
																		<div className="min-w-0 flex-1">
																			<p className="text-base font-medium text-gray-900">
																				{question.text}
																				{question.is_critical && <span className="text-pink-500"> *</span>}
																			</p>
																			{showConfiguration && (
																				<span className="mt-1 inline-block rounded-full bg-white px-3 py-1 text-xs text-gray-500 shadow">
																					{t("responses.code")}: {question.code}
																				</span>
																			)}
																			{showConfiguration && canSeeFullConfiguration && question.actors?.length ? (
																				<p className="mt-1 text-xs text-gray-500">
																					{t("responses.involved")}:{" "}
																					{question.actors.map((actor) => (
																						<span key={actor} className="mr-1 rounded-full bg-white px-2 py-0.5 text-[11px] text-gray-600 shadow">
																							{actor}
																						</span>
																					))}
																				</p>
																			) : null}
																		</div>
																		<AnnotateButton
																			count={openThreadsByQuestion.get(question.id) ?? 0}
																			onClick={() => openAnnotations(question)}
																			label={t("responses.annotations.button")}
																			countLabel={t("responses.report.open_annotations")}
																			ariaDisabled={!anonymousMode && !selectedProjectId}
																		/>
																	</div>

																	{renderQuestionField(question)}
																</div>
															</div>
														);
													})}
													{!currentQuestions.length && (
														<p className="text-sm text-gray-500">{t("responses.no_questions_configured")}</p>
													)}
													{currentQuestions.length > 0 && !visibleQuestions.length && selectedActors.length > 0 && (
														<p className="text-sm text-gray-500">{t("responses.no_questions_for_actors")}</p>
													)}
												</div>
											</div>
											<div className="wizard-panel-btn">
												<button
													className="br-button primary wizard-btn-next"
													onClick={handlePreSubmit}
													type="button"
													disabled={submitting || !currentSession}
												>
													{submitting ? t("common.sending") : isFinalStep ? t("responses.button_generate_final_classification") : t("responses.button_next_step")}
												</button>
												{previousStepCode && (
													<button
														className="br-button secondary wizard-btn-prev"
														onClick={() => handleNavigateToSession(previousStepCode)}
														type="button"
														disabled={submitting}
													>
														{t("responses.button_back_step")}
													</button>
												)}
												<button
													className="br-button secondary wizard-btn-canc"
													onClick={handleCancelForm}
													type="button"
													disabled={submitting}
												>
													{t("responses.button_cancel_form")}
												</button>
												<div style={{ clear: "both" }} />
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>
					)}
				</div>
			</div>

			{pendingCompletion && (
				<div className="fixed inset-0 flex items-center justify-center bg-black/50 p-4" style={{ zIndex: 1000000 }}>
					<div className="w-full max-w-md rounded-md bg-white p-6 shadow-xl">
						<h2 className="text-lg font-bold mb-2">{t("responses.completion.title")}</h2>
						<p className="text-sm text-gray-600 mb-3">{t("responses.completion.intro")}</p>
						<div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-sm">
							<p className="text-gray-800">{pendingCompletion.first.question.text}</p>
							<p className="mt-1 text-gray-500">{t("sessions.one")}: {pendingCompletion.first.sessionName}</p>
							{Array.isArray(pendingCompletion.first.question.actors) && pendingCompletion.first.question.actors.length > 0 && (
								<p className="mt-1 text-gray-500">{t("responses.involved")}: {pendingCompletion.first.question.actors.join(", ")}</p>
							)}
							{pendingCompletion.total > 1 && (
								<p className="mt-2 text-xs text-gray-400">{t("responses.completion.more").replace("{n}", String(pendingCompletion.total - 1))}</p>
							)}
						</div>
						<div className="mt-5 flex flex-col sm:flex-row justify-end gap-2">
							{!anonymousMode && (
								<button className="br-button secondary" onClick={handleSaveDraftAndExit} disabled={submitting}>
									{t("responses.completion.save_later")}
								</button>
							)}
							<button className="br-button primary" onClick={handleAnswerMissingNow}>
								{t("responses.completion.answer_now")}
							</button>
						</div>
					</div>
				</div>
			)}

			{focusMode && currentSession && (
				<FocusMode
					sessionName={currentSession.name}
					sessionPosition={{ index: activeStepIndex + 1, total: wizardSteps.length }}
					questions={visibleQuestions.map((question) => ({
						code: question.code,
						text: question.text,
						answered: hasValue(answers[question.code]),
						critical: !!question.is_critical,
					}))}
					currentIndex={Math.max(0, focusIndex)}
					onGoTo={goFocusTo}
					onPrev={() => goFocusPrev(true)}
					onNext={() => goFocusNext(true)}
					prevLabel={focusIndex <= 0 ? t("responses.focus.prev_section") : t("responses.focus.prev")}
					nextLabel={
						focusIndex >= focusCodes.length - 1
							? isFinalStep
								? t("responses.focus.finish")
								: t("responses.focus.next_section")
							: t("responses.focus.next")
					}
					prevDisabled={submitting || (focusIndex <= 0 && !previousStepCode)}
					nextDisabled={submitting}
					onExit={requestExitFocusMode}
					showCode={showConfiguration}
					field={focusQuestion ? renderQuestionField(focusQuestion, "focus-") : null}
					annotationButton={
						focusPanelOpen || !focusQuestion ? null : (
							<AnnotateButton
								count={openThreadsByQuestion.get(focusQuestion.id) ?? 0}
								onClick={openFocusAnnotations}
								label={t("responses.annotations.button")}
								countLabel={t("responses.report.open_annotations")}
								ariaDisabled={!anonymousMode && !selectedProjectId}
							/>
						)
					}
					panel={
						focusPanelOpen && focusQuestion ? (
							<div data-focus-panel className="h-full min-h-0">
								<AnnotationPanel
									variant="docked"
									title={t("responses.annotations.title")}
									context={{ questionId: focusQuestion.id, questionText: focusQuestion.text, questionCode: focusQuestion.code }}
									showCode={showConfiguration}
									threads={groupThreads(annotationItems, focusQuestion.id)}
									loading={annotationLoading}
									countsKnown={annotationCountsKnown}
									loadError={annotationLoadError}
									canAdd={anonymousMode || annotationPerms.can_add}
									canResolve={anonymousMode || annotationPerms.can_resolve}
									anonymous={anonymousMode}
									participants={participants}
									drafts={annotationDrafts}
									onDraftChange={handleAnnotationDraftChange}
									onRegister={(parentId, draftKey) => registerAnnotation(focusQuestion, parentId, draftKey)}
									onResolve={resolveThread}
									onRequestClose={() => setFocusPanelOpen(false)}
									t={t}
								/>
							</div>
						) : null
					}
					fullscreenButton={
						typeof document !== "undefined" && document.fullscreenEnabled ? (
							<button type="button" className="br-button secondary small aie-icon-text" onClick={toggleBrowserFullscreen}>
								{browserFullscreen ? t("responses.focus.browser_fullscreen_exit") : t("responses.focus.browser_fullscreen")}
							</button>
						) : null
					}
					liveMessage={focusLiveMessage}
					containerRef={focusContainerRef}
					t={t}
				/>
			)}

			{annotationQuestion && (
				<AnnotationPanel
					variant={isNarrowScreen ? "sheet" : "drawer"}
					title={t("responses.annotations.title")}
					context={{
						questionId: annotationQuestion.id,
						questionText: annotationQuestion.text,
						questionCode: annotationQuestion.code,
						sessionName: annotationQuestion.session?.name ?? null,
						// Resposta já escolhida no formulário (ainda que não salva), como no relatório.
						answerLine: hasValue(answers[annotationQuestion.code])
							? t("responses.report.answer_given").replace(
								"{answer}",
								answerTextsFor(answers[annotationQuestion.code], parseOptions(annotationQuestion.options)).join("; ")
							)
							: null,
					}}
					showCode={showConfiguration}
					threads={groupThreads(annotationItems, annotationQuestion.id)}
					loading={annotationLoading}
					countsKnown={annotationCountsKnown}
					loadError={annotationLoadError}
					canAdd={anonymousMode || annotationPerms.can_add}
					canResolve={anonymousMode || annotationPerms.can_resolve}
					anonymous={anonymousMode}
					participants={participants}
					drafts={annotationDrafts}
					onDraftChange={handleAnnotationDraftChange}
					onRegister={(parentId, draftKey) => registerAnnotation(annotationQuestion, parentId, draftKey)}
					onResolve={resolveThread}
					onRequestClose={() => requestCloseAnnotations(annotationQuestion.id, clearAnnotationFocus)}
					highlightId={annotationHighlightId}
					expandResolved={annotationExpandResolved}
					t={t}
				/>
			)}

			{isReviewModalOpen && (
				<div className="fixed inset-0 flex items-center justify-center bg-black/60 p-4" style={{ zIndex: 999999 }}>
					<div className="w-full max-w-3xl rounded-3xl bg-white p-6 shadow-2xl">
						<div className="mb-4">
							<p className="text-xs uppercase tracking-[0.3em] text-[#0F3B62]">{t("responses.modalReview_title")}</p>
							<h3 className="text-xl font-semibold text-gray-900">{t("responses.modalReview_triage_result")}</h3>
							<p className="mt-1 text-sm text-gray-500">
								{t("responses.modalReview_description")}
							</p>
						</div>

						<div className="max-h-[50vh] space-y-3 overflow-y-auto pr-1">
							{pendingEvaluation && (() => {
								const evaluation = pendingEvaluation;
								const style = resolveRiskLevelStyle(evaluation.levelKey, evaluation.level) ?? {
									badge: "bg-gray-100 text-gray-800",
									border: "border-gray-200",
									text: "text-gray-900",
									background: "bg-gray-50",
									legend: "",
								};
								return (
									<div className={`rounded-2xl border ${style.border} ${style.background} p-4`}>
										<p className={reportStyles.label}>{evaluation.sessionName}</p>
										<span className={`${reportStyles.badge} ${style.badge}`}>{evaluation.level}</span>
										{style.legend && <p className={`mt-3 text-base ${style.text}`}>{t(style.legend)}</p>}
										{evaluation.advice && (
											<p className="mt-2 text-sm text-gray-600">{evaluation.advice}</p>
										)}
									</div>
								);
							})()}
						</div>

						<div className="mt-6 flex flex-col sm:flex-row justify-end gap-3">
							<button
								className="br-button secondary w-full sm:w-auto justify-center"
								onClick={handleCancelReview}
								type="button"
								disabled={submitting}
							>
								{t("responses.modalReview_button_back")}
							</button>
							<button
								className="br-button primary w-full sm:w-auto justify-center"
								onClick={handleConfirmReview}
								type="button"
								disabled={submitting}
							>
								{submitting ? t("common.sending") : t("responses.modalReview_button_confirm")}
							</button>
						</div>
					</div>
				</div>
			)}
		</PageFrame>
	);
}
