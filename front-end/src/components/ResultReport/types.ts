// Tipos e constantes do resultado final (compartilhados entre o cálculo em
// ResponsesForm, a tela do relatório e o PDF).

export type OptionResource = {
	text?: string;
	url?: string;
};

// Recurso de capacitação/apoio cadastrado na seção (sessions.learning_resources).
export type SessionLearningResource = {
	text: string;
	url?: string | null;
	// Exibe o item só quando o percentual da seção no resultado for <= max_percentage.
	max_percentage?: number | null;
};

export type SectionPerformanceSummary = {
	sessionId: number;
	sessionCode: string;
	sessionName: string;
	score: number;
	maxScore: number;
	percentage: number;
	// Legado: resumos antigos guardavam o texto de ethical_principles aqui.
	ethicalPrinciples?: string | null;
};

export type RiskLevelInfo = {
	label?: string | null;
	key?: string | null;
	score?: number | null;
};

// Bloco "Informações gerais" do resultado: dados do projeto e da Classificação de Risco.
export type GeneralInfo = {
	projectName?: string | null;
	organization?: string | null;
	purpose?: string | null;
	evaluatedAt?: string | null;
	riskLevel?: RiskLevelInfo | null;
	anonymous?: boolean;
};

// Textos por alternativa (best_practice_description / reason_if_selected /
// recommendation_if_selected / resource) cruzados com a resposta escolhida.
export type QuestionFeedbackItem = {
	sessionCode: string;
	sessionName: string;
	questionCode: string;
	questionText: string;
	answers: string[];
	kind: "positive" | "attention";
	bestPractices: string[];
	reasons: string[];
	recommendations: string[];
	resources: OptionResource[];
	// Questão crítica (is_critical) respondida com alternativa de valor negativo.
	criticalTrigger?: boolean;
};

// Recurso de capacitação/apoio já resolvido para o resultado (seção da resposta + condição atendida).
export type LearningResourceItem = {
	sessionCode: string;
	sessionName: string;
	text: string;
	url?: string | null;
};

export type FinalClassificationResult = {
	projectName?: string;
	level: number;
	levelId?: number;
	levelKey?: string;
	levelTitle: string;
	levelSubtitle: string;
	description: string;
	advice: string;
	score: number;
	maxScore: number;
	percentage: number;
	recommendations: string[];
	factors: string[];
	// Legado (derivado de ethical_principles); novos resultados usam learningResources.
	learningPaths: string[];
	learningResources?: LearningResourceItem[];
	sectionPerformance: SectionPerformanceSummary[];
	initialSessionCode?: string;
	classificationProfileId?: number | null;
	generalInfo?: GeneralInfo;
	questionFeedback?: QuestionFeedbackItem[];
	// Quantidade de gatilhos críticos (entra na escolha do nível antes da aderência).
	criticalTriggerCount?: number;
	// Escala de níveis com que o relatório foi gerado (imutável; resumos antigos não têm).
	levels?: ClassificationLevelConfig[];
	levelVersion?: number;
};

export type ClassificationLevelConfig = {
	id: number;
	classification_profile_id?: number | null;
	level_key: string;
	display_order: number;
	title: string;
	subtitle: string;
	description: string;
	advice: string;
	max_score?: number | null;
	max_percentage?: number | null;
	critical_trigger_threshold?: number | null;
	version?: number;
	active?: boolean;
};

export const RISK_LEVEL_STYLES: Record<
	string,
	{ badge: string; border: string; text: string; background: string; legend: string }
> = {
	// Cores do gov.br/ds (ver RISK_BADGE_COLORS em reportTokens.ts; alterar nos dois lugares).
	// Badge: fundo grau 10 + texto grau 70. Painel: fundo grau 5, borda grau 10, texto grau 70.
	// Valores literais porque o Tailwind só gera classes escritas por extenso.
	"Risco Baixo": {
		badge: "bg-[#b7f5bd] text-[#154c21]",
		border: "border-[#b7f5bd]",
		text: "text-[#154c21]",
		background: "bg-[#e3f5e1]",
		legend: "responses.RISK_LEVEL_STYLES.low",
	},
	"Risco Médio": {
		badge: "bg-[#fee685] text-[#5c4809]",
		border: "border-[#fee685]",
		text: "text-[#5c4809]",
		background: "bg-[#fff5c2]",
		legend: "responses.RISK_LEVEL_STYLES.medium",
	},
	"Risco Alto": {
		badge: "bg-[#fce2c5] text-[#5f3617]",
		border: "border-[#fce2c5]",
		text: "text-[#5f3617]",
		background: "bg-[#fdf5e6]",
		legend: "responses.RISK_LEVEL_STYLES.high",
	},
	"Risco Excessivo": {
		badge: "bg-[#fde0db] text-[#8b0a03]",
		border: "border-[#fde0db]",
		text: "text-[#8b0a03]",
		background: "bg-[#fff3f2]",
		legend: "responses.RISK_LEVEL_STYLES.excessive",
	},
};
// Rótulo antigo do nível alto, ainda presente em registros gravados antes do rename.
RISK_LEVEL_STYLES["Risco Avançado"] = RISK_LEVEL_STYLES["Risco Alto"];

// Mesmos estilos indexados pela chave do nível (independe do idioma/rótulo gravado).
export const RISK_LEVEL_STYLES_BY_KEY: Record<string, (typeof RISK_LEVEL_STYLES)[string]> = {
	low: RISK_LEVEL_STYLES["Risco Baixo"],
	medium: RISK_LEVEL_STYLES["Risco Médio"],
	advanced: RISK_LEVEL_STYLES["Risco Alto"],
	excessive: RISK_LEVEL_STYLES["Risco Excessivo"],
};

export const resolveRiskLevelStyle = (levelKey?: string | null, levelLabel?: string | null) =>
	(levelKey ? RISK_LEVEL_STYLES_BY_KEY[levelKey] : undefined) ??
	(levelLabel ? RISK_LEVEL_STYLES[levelLabel] ?? RISK_LEVEL_STYLES[`Risco ${levelLabel}`] : undefined);

export const DEFAULT_CLASSIFICATION_LEVELS: ClassificationLevelConfig[] = [
	{
		id: 1,
		level_key: "LEVEL_1",
		display_order: 1,
		title: "Nível 1",
		subtitle: "Reavalie os Fundamentos",
		description:
			"Pontuação crítica que exige revisão completa.",
		advice: "Reforce a base antes de avançar.",
		max_score: -20,
		max_percentage: null,
		critical_trigger_threshold: 3,
	},
	{
		id: 2,
		level_key: "LEVEL_2",
		display_order: 2,
		title: "Nível 2",
		subtitle: "Correções Estruturais",
		description: "Percentual abaixo do ideal indica ajustes estruturais.",
		advice: "Implemente planos focados em governança e mitigação.",
		max_score: null,
		max_percentage: 30,
		critical_trigger_threshold: 1,
	},
	{
		id: 3,
		level_key: "LEVEL_3",
		display_order: 3,
		title: "Nível 3",
		subtitle: "Intermediário",
		description:
			"Há aderência consistente, porém com oportunidades.",
		advice: "Mantenha a disciplina e fortaleça o monitoramento.",
		max_score: null,
		max_percentage: 60,
		critical_trigger_threshold: null,
	},
	{
		id: 4,
		level_key: "LEVEL_4",
		display_order: 4,
		title: "Nível 4",
		subtitle: "Aprimoramentos",
		description:
			"Governança avançada com espaço para excelência.",
		advice: "Escalone auditorias, revisões independentes e métricas.",
		max_score: null,
		max_percentage: 90,
		critical_trigger_threshold: null,
	},
	{
		id: 5,
		level_key: "LEVEL_5",
		display_order: 5,
		title: "Nível 5",
		subtitle: "Aderente",
		description: "Alto grau de maturidade ética.",
		advice: "Divulgue aprendizados e mantenha revisões.",
		max_score: null,
		max_percentage: null,
		critical_trigger_threshold: null,
	},
];
