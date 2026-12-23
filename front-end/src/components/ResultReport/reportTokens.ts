// Tokens do relatório (gov.br/ds — @govbr-ds/core). Os mesmos valores estão no
// ResultReport.module.css (tela, em px, via variáveis do DS com fallback) e aqui
// (PDF, convertidos para pt). Alterar nos dois lugares.

export const REPORT_COLORS = {
	primary: "#1351b4", // --blue-warm-vivid-70 / --interactive
	primaryDark: "#0c326f", // --blue-warm-vivid-80
	primaryDarker: "#071d41", // --blue-warm-vivid-90
	infoBg: "#edf5ff", // --blue-warm-vivid-5
	infoBorder: "#d4e5ff", // --blue-warm-vivid-10
	successBg: "#e3f5e1", // --green-cool-vivid-5
	success: "#168821", // --green-cool-vivid-50
	text: "#333333", // --gray-80
	textSecondary: "#636363", // --gray-60
	textMuted: "#555555", // --gray-70
	border: "#cccccc", // --gray-20
	borderLight: "#e6e6e6", // --gray-10
	tableHead: "#f8f8f8", // --gray-2
	white: "#ffffff", // --pure-0
	// Tag "Gatilho crítico": a cor mais severa do esquema de risco
	// (RISK_BADGE_COLORS["Risco Excessivo"].fg), com texto branco.
	critical: "#8b0a03", // --red-vivid-70
} as const;

// Escala Major Second (1,125) a partir de 16px, em px.
export const REPORT_FONT_PX = {
	label: 12,
	down01: 14.22,
	base: 16,
	up01: 18,
	up02: 20.25,
	up03: 22.78,
	up04: 25.63,
	up05: 28.83,
} as const;

export const REPORT_LINE_HEIGHT = { low: 1.15, medium: 1.45 } as const;

// 1px CSS = 0,75pt (96dpi -> 72pt por polegada).
export const pxToPt = (px: number) => Math.round(px * 0.75 * 100) / 100;

// Cores de risco pelo gov.br/ds (valores oficiais da página "Cores", não os tokens
// locais de src/css/style.css, que divergem): famílias de feedback sucesso (Green
// Cool Vivid), alerta (Yellow Vivid) e erro (Red Vivid), com Orange Vivid entre as
// duas últimas. Badge = fundo grau 10 + texto grau 70 (contraste >= 7:1).
// Equivalem às classes Tailwind de RISK_LEVEL_STYLES (types.ts). Alterar nos dois lugares.
export const RISK_BADGE_COLORS: Record<string, { bg: string; fg: string }> = {
	"Risco Baixo": { bg: "#b7f5bd", fg: "#154c21" }, // green-cool-vivid-10 / -70
	"Risco Médio": { bg: "#fee685", fg: "#5c4809" }, // yellow-vivid-10 / -70
	"Risco Alto": { bg: "#fce2c5", fg: "#5f3617" }, // orange-vivid-10 / -70
	"Risco Avançado": { bg: "#fce2c5", fg: "#5f3617" },
	"Risco Excessivo": { bg: "#fde0db", fg: "#8b0a03" }, // red-vivid-10 / -70
};

// Barras de "Desempenho por seção": cor pela faixa do percentual, com as cores principais de
// feedback do gov.br/ds (sucesso, alerta e erro). O amarelo tem pouco contraste com o trilho
// gray-10, mas o percentual continua escrito ao lado, então a cor não é a única informação.
export const PERFORMANCE_BANDS: ReadonlyArray<{ min: number; color: string }> = [
	{ min: 75, color: "#168821" }, // sucesso: green-cool-vivid-50
	{ min: 50, color: "#ffcd07" }, // alerta: yellow-vivid-20
	{ min: -Infinity, color: "#e52207" }, // erro: red-vivid-50
];

export const barColor = (pct: number): string =>
	(PERFORMANCE_BANDS.find((band) => pct >= band.min) ?? PERFORMANCE_BANDS[PERFORMANCE_BANDS.length - 1]).color;
