// Documento PDF (vetorial) do relatório de resultado — @react-pdf/renderer.
// Mesma estrutura e mesmos tokens da tela (ResultReport.tsx); valores em pt.
import {
	Defs,
	Document,
	LinearGradient,
	Link,
	Page,
	Rect,
	Stop,
	StyleSheet,
	Svg,
	Text,
	View,
} from "@react-pdf/renderer";
import { Fragment, type ReactNode } from "react";
import {
	PDF_APPENDIX_ANCHOR,
	PDF_FREE_TEXTS_CODE,
	pdfAnchorName,
	type ReportAnnotationsAppendix,
	type ReportAppendixEntry,
	type ReportModel,
	type ReportRow,
	type ReportSection,
} from "./reportModel";
import { toSafeHttpsUrl } from "@/utils/safeUrl";
import { REPORT_COLORS as C, REPORT_FONT_PX as F, REPORT_LINE_HEIGHT as LH, RISK_BADGE_COLORS, barColor, pxToPt } from "./reportTokens";

const FONT_FAMILY = "Rawline";
const PAD_V = 62.4; // 22mm
const PAD_H = 51; // 18mm
const fs = (px: number) => pxToPt(px);
const sp = (px: number) => pxToPt(px);
const WHITE_85 = "rgba(255,255,255,0.85)";
// Espaçamento de linha do conteúdo. Fica nos blocos, não na página: ver o comentário em `page`.
// O fontSize vai junto porque o react-pdf resolve o lineHeight sem unidade pelo fontSize do
// mesmo objeto de estilo (sem ele usaria 18pt, o padrão da biblioteca, e abriria as linhas).
const BODY = { fontSize: fs(F.base), lineHeight: LH.medium } as const;

const styles = StyleSheet.create({
	// ATENÇÃO: nada de lineHeight aqui. O react-pdf resolve lineHeight sem unidade
	// multiplicando pelo fontSize, e refaz essa conta a cada página nos nós que
	// sobrevivem à paginação (os `fixed` e os de `render`: cabeçalho corrido e
	// "Página X de Y"). Herdado da página, o valor é multiplicado de novo a cada
	// passagem (x fontSize² por página) e estoura o limite do pdfkit por volta da
	// 13ª página: "unsupported number: -2.08e+22" ao posicionar o rodapé.
	// O espaçamento de linha do conteúdo vem de `body` (ver styles.body).
	page: {
		fontFamily: FONT_FAMILY,
		fontSize: fs(F.base),
		color: C.text,
		backgroundColor: C.white,
		paddingTop: PAD_V,
		paddingBottom: PAD_V,
		paddingHorizontal: PAD_H,
	},
	// Espaçamento de linha de todo o conteúdo: BODY entra em cada bloco filho direto
	// da página (tudo menos os nós `fixed`, que não podem herdar lineHeight).
	body: BODY,
	runningHeader: { position: "absolute", top: 28, left: PAD_H, right: PAD_H },
	runningHeaderInner: { borderBottomWidth: 1, borderBottomColor: C.border, paddingBottom: 4 },
	runningText: { fontSize: fs(11), color: C.textSecondary, lineHeight: 1.2 },
	footerLeft: { position: "absolute", bottom: 28, left: PAD_H, fontSize: fs(11), color: C.textSecondary, maxWidth: 380 },
	footerRight: { position: "absolute", bottom: 28, right: PAD_H, fontSize: fs(11), color: C.textSecondary },

	label: {
		fontSize: fs(12),
		fontWeight: 600,
		letterSpacing: 0.5,
		textTransform: "uppercase",
		color: C.textSecondary,
		marginBottom: 3,
	},
	labelLight: { color: WHITE_85 },

	hero: { ...BODY, borderRadius: sp(8), backgroundColor: C.primaryDark, overflow: "hidden", position: "relative" },
	heroBg: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
	heroBody: { padding: sp(32) },
	eyebrow: { fontSize: fs(F.down01), fontWeight: 600, color: WHITE_85, marginBottom: sp(8) },
	h1: { fontSize: fs(F.up05), fontWeight: 500, lineHeight: LH.low, color: C.white },
	h1Level: { fontWeight: 700 },
	lead: { marginTop: sp(20), fontSize: fs(F.up01), color: WHITE_85 },
	infoPanel: { marginTop: sp(32), backgroundColor: "rgba(255,255,255,0.16)", borderRadius: sp(4), padding: sp(24) },
	infoTitle: { fontSize: fs(F.up02), fontWeight: 700, lineHeight: LH.low, color: C.white, marginBottom: sp(20) },
	infoRow: { flexDirection: "row", marginBottom: sp(20) },
	infoRowLast: { marginBottom: 0 },
	infoCell: { width: "50%", paddingRight: sp(24) },
	infoCellWide: { width: "100%", paddingRight: 0 },
	infoValue: { color: C.white },
	badge: {
		alignSelf: "flex-start",
		borderRadius: 999,
		paddingVertical: 2,
		paddingHorizontal: 10,
		fontSize: fs(F.down01),
		fontWeight: 600,
	},
	note: { marginTop: sp(16), fontSize: fs(F.down01), color: WHITE_85 },

	kpis: { ...BODY, flexDirection: "row", marginTop: sp(24) },
	kpi: {
		flex: 1,
		borderWidth: 1,
		borderColor: C.border,
		borderRadius: sp(8),
		paddingVertical: sp(20),
		paddingHorizontal: sp(24),
		marginRight: sp(16),
	},
	kpiLast: { marginRight: 0 },
	kpiInfo: { backgroundColor: C.infoBg, borderColor: C.infoBorder },
	kpiInfoLabel: { color: C.primary },
	big: { fontSize: fs(F.up04), fontWeight: 600, lineHeight: LH.low, marginTop: sp(8), marginBottom: 3 },
	bigRow: { flexDirection: "row", alignItems: "flex-end" },
	unit: { fontSize: fs(F.base), fontWeight: 400, lineHeight: LH.low, marginBottom: 3 },
	sub: { color: C.textSecondary, fontSize: fs(F.down01) },
	kpiText: { marginTop: sp(8) },

	block: { ...BODY, marginTop: sp(40) },
	h2: { fontSize: fs(F.up03), fontWeight: 600, lineHeight: LH.low, marginBottom: sp(12) },
	muted: { color: C.textSecondary },
	sectionTitle: {
		flexDirection: "row",
		justifyContent: "space-between",
		alignItems: "flex-end",
		borderBottomWidth: 2,
		borderBottomColor: C.primary,
		paddingBottom: sp(8),
		marginTop: sp(24),
		marginBottom: sp(16),
	},
	h3: { fontSize: fs(F.up02), fontWeight: 700, lineHeight: LH.low, flex: 1, paddingRight: sp(16) },
	score: { fontSize: fs(F.down01), color: C.textSecondary },

	// A "tabela" é uma sequência de Views com bordas laterais próprias, para que
	// título + cabeçalho + 1ª linha formem um grupo indivisível e as demais
	// linhas possam continuar na página seguinte sem título/cabeçalho órfãos.
	thead: {
		flexDirection: "row",
		backgroundColor: C.tableHead,
		borderTopWidth: 1,
		borderLeftWidth: 1,
		borderRightWidth: 1,
		borderBottomWidth: 1,
		borderColor: C.border,
		borderTopLeftRadius: sp(8),
		borderTopRightRadius: sp(8),
	},
	th: {
		fontSize: fs(12),
		fontWeight: 600,
		letterSpacing: 0.5,
		textTransform: "uppercase",
		color: C.textSecondary,
		paddingVertical: sp(12),
		paddingHorizontal: sp(16),
	},
	row: {
		flexDirection: "row",
		borderLeftWidth: 1,
		borderRightWidth: 1,
		borderBottomWidth: 1,
		borderLeftColor: C.border,
		borderRightColor: C.border,
		borderBottomColor: C.borderLight,
	},
	rowLast: {
		borderBottomColor: C.border,
		borderBottomLeftRadius: sp(8),
		borderBottomRightRadius: sp(8),
		overflow: "hidden",
	},
	cellQ: { width: "55%", paddingVertical: sp(12), paddingHorizontal: sp(16) },
	cellR: { width: "45%", paddingVertical: sp(12), paddingHorizontal: sp(16), backgroundColor: C.infoBg },
	cellOk: { backgroundColor: C.successBg },
	// Enunciado e resposta sem destaque (mesmo tamanho/peso da coluna ao lado).
	question: { fontWeight: 400, marginBottom: sp(12) },
	questionGap: { marginTop: sp(16) },
	answer: { fontWeight: 400 },

	bulletRow: { flexDirection: "row", marginBottom: 3 },
	bullet: { width: 10 },
	bulletText: { flex: 1 },
	support: { marginTop: sp(16), paddingTop: sp(12), borderTopWidth: 1, borderTopColor: C.infoBorder, fontSize: fs(F.down01) },
	link: { color: C.primary, textDecoration: "underline" },

	bar: { marginBottom: sp(16) },
	barRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 3 },
	barName: { fontWeight: 500, flex: 1, paddingRight: sp(16) },
	barPct: { fontWeight: 600, color: C.primary },
	track: { height: 6, backgroundColor: C.borderLight, borderRadius: 999, overflow: "hidden" },
	fill: { height: 6, backgroundColor: C.primary, borderRadius: 999 },
	pts: { color: C.textSecondary, fontSize: fs(F.down01), marginTop: 3 },

	// Nome da seção nos recursos: mesmo peso/tamanho dos nomes das barras.
	h4: { fontSize: fs(F.base), fontWeight: 500, marginTop: sp(16), marginBottom: sp(8) },

	// Escala de aderência: mesma moldura das tabelas (bordas laterais por linha), sem cabeçalho.
	scale: { marginTop: sp(16) },
	scaleRow: {
		flexDirection: "row",
		borderLeftWidth: 1,
		borderRightWidth: 1,
		borderBottomWidth: 1,
		borderLeftColor: C.border,
		borderRightColor: C.border,
		borderBottomColor: C.borderLight,
		paddingVertical: sp(12),
		paddingHorizontal: sp(16),
	},
	scaleRowFirst: { borderTopWidth: 1, borderTopColor: C.border, borderTopLeftRadius: sp(8), borderTopRightRadius: sp(8) },
	scaleRowLast: { borderBottomColor: C.border, borderBottomLeftRadius: sp(8), borderBottomRightRadius: sp(8) },
	scaleCurrent: { backgroundColor: C.infoBg },
	scaleLevel: { width: "14%", fontWeight: 400, color: C.textSecondary, paddingRight: sp(8) },
	scaleLevelCurrent: { color: C.primary, fontWeight: 600 },
	scaleTitle: { width: "26%", fontWeight: 400, paddingRight: sp(8) },
	scaleTitleCurrent: { fontWeight: 500 },
	scaleBand: { width: "18%", fontSize: fs(F.down01), color: C.textSecondary, paddingRight: sp(8) },
	scaleDesc: { width: "42%" },
	scaleNote: { marginTop: sp(12), fontSize: fs(F.down01), color: C.textSecondary },
	tag: {
		fontSize: fs(12),
		fontWeight: 600,
		color: C.white,
		backgroundColor: C.primary,
		borderRadius: 999,
		paddingVertical: 1,
		paddingHorizontal: 8,
		marginTop: 4,
		alignSelf: "flex-start",
	},
	tagCritical: { backgroundColor: C.critical },
	labelRow: { flexDirection: "row", alignItems: "center", marginBottom: 3 },
	// Selo "Anotações (n)": link para a seção "Anotações", na cor de alerta do DS (a do [Anotar]).
	annBadge: {
		marginLeft: 6,
		fontSize: fs(12),
		fontWeight: 600,
		lineHeight: 1.2,
		color: C.text,
		backgroundColor: "#ffcd07",
		borderRadius: 999,
		paddingVertical: 1,
		paddingHorizontal: 6,
		textDecoration: "none",
	},
	points: { marginTop: 3, fontSize: fs(F.down01), color: C.textSecondary },
	infoTitleRow: { flexDirection: "row", alignItems: "center", marginBottom: sp(20) },

	// Seção "Anotações"
	appGroupHead: { ...BODY, marginTop: sp(24), paddingTop: sp(12), borderTopWidth: 1, borderTopColor: C.border },
	appBack: { alignSelf: "flex-start", fontSize: fs(F.down01), color: C.primary, textDecoration: "underline", marginBottom: sp(8) },
	appQuestion: { fontWeight: 600 },
	appAnswer: { marginTop: 3, color: C.textSecondary },
	appThread: { ...BODY, marginTop: sp(12) },
	// Entre anotações do mesmo tópico, uma linha em branco; entre tópicos, "---------".
	appEntryGap: { marginTop: sp(16) },
	appReply: { paddingLeft: sp(20) },
	appEntryHead: { flexDirection: "row", flexWrap: "wrap" },
	appAuthor: { fontWeight: 600 },
	appSep: { color: C.textSecondary, marginBottom: 2 },
});

const Bullets = ({ items }: { items: string[] }) => (
	<View>
		{items.map((item, index) => (
			<View key={index} style={styles.bulletRow}>
				<Text style={styles.bullet}>•</Text>
				<Text style={styles.bulletText}>{item}</Text>
			</View>
		))}
	</View>
);

// Rótulo "SUA RESPOSTA" com o selo das anotações abertas da questão, que leva ao bloco dela na
// seção "Anotações". (As notas nativas do PDF saíram: não abriam no Edge e, no Chrome, só no hover.)
const AnswerLabel = ({ label, code, badge }: { label: string; code: string; badge?: string | null }) => (
	<View style={styles.labelRow}>
		<Text style={[styles.label, { marginBottom: 0 }]}>{label}</Text>
		{badge ? (
			<Link src={`#${pdfAnchorName("anot", code)}`} style={styles.annBadge}>
				{badge}
			</Link>
		) : null}
	</View>
);

// Texto da anotação com os links https clicáveis.
const AppendixEntry = ({ entry, reply, gap }: { entry: ReportAppendixEntry; reply?: boolean; gap?: boolean }) => (
	<View style={[reply ? styles.appReply : {}, gap ? styles.appEntryGap : {}]}>
		<View style={styles.appEntryHead}>
			<Text style={styles.appAuthor}>{entry.author}</Text>
			<Text style={styles.muted}> — {entry.date}</Text>
		</View>
		{entry.segments.length ? (
			<Text>
				{entry.segments.map((segment, index) => {
					const href = segment.href ? toSafeHttpsUrl(segment.href) : null;
					return href ? (
						<Link key={index} src={href} style={styles.link}>
							{segment.text}
						</Link>
					) : (
						segment.text
					);
				})}
			</Text>
		) : null}
		{entry.links.map((link) => {
			const href = toSafeHttpsUrl(link.url);
			const text = link.label ? `${link.label}: ${link.url}` : link.url;
			return href ? (
				<Link key={link.url} src={href} style={styles.link}>
					{text}
				</Link>
			) : (
				<Text key={link.url}>{text}</Text>
			);
		})}
	</View>
);

// Seção "Anotações" no fim do PDF. Os blocos são filhos diretos da página: no react-pdf 3.4 o
// destino interno (id) só fica na altura certa assim. Os links "↩" apontam para "ret-<código>";
// o exportPdf os redireciona para a posição exata do selo. Sem esse ajuste, os destinos vazios
// logo abaixo do título levam ao início da seção.
const AnnotationsAppendix = ({ appendix }: { appendix: ReportAnnotationsAppendix }) => (
	<>
		<View break wrap={false} id={PDF_APPENDIX_ANCHOR} style={styles.body}>
			<Text style={styles.h2}>{appendix.title}</Text>
			<Text style={styles.muted}>{appendix.exportedAt}</Text>
		</View>
		{appendix.groups.map((group) => (
			<View key={`ret-${group.code}`} id={pdfAnchorName("ret", group.code)} />
		))}
		{appendix.freeTexts ? <View id={pdfAnchorName("ret", PDF_FREE_TEXTS_CODE)} /> : null}
		{appendix.groups.map((group) => (
			<Fragment key={group.code}>
				<View id={pdfAnchorName("anot", group.code)} style={styles.appGroupHead} wrap={false} minPresenceAhead={60}>
					<Link src={`#${pdfAnchorName("ret", group.code)}`} style={styles.appBack}>
						{appendix.backLabel}
					</Link>
					{group.sessionName ? <Text style={styles.label}>{group.sessionName}</Text> : null}
					<Text style={styles.appQuestion}>{group.questionLine}</Text>
					{group.answerLine ? <Text style={styles.appAnswer}>{group.answerLine}</Text> : null}
				</View>
				{group.threads.map((thread, index) => (
					<View key={`${group.code}-${index}`} style={styles.appThread}>
						{index > 0 ? <Text style={styles.appSep}>---------</Text> : null}
						<AppendixEntry entry={thread.root} />
						{thread.replies.map((reply, replyIndex) => (
							<AppendixEntry key={replyIndex} entry={reply} reply gap />
						))}
					</View>
				))}
			</Fragment>
		))}
		{appendix.freeTexts ? (
			<Fragment>
				<View id={pdfAnchorName("anot", PDF_FREE_TEXTS_CODE)} style={styles.appGroupHead} wrap={false} minPresenceAhead={60}>
					<Link src={`#${pdfAnchorName("ret", PDF_FREE_TEXTS_CODE)}`} style={styles.appBack}>
						{appendix.backLabel}
					</Link>
					<Text style={styles.appQuestion}>{appendix.freeTexts.title}</Text>
				</View>
				{appendix.freeTexts.items.map((item, index) => (
					<View key={item.code} style={styles.appThread}>
						{index > 0 ? <Text style={styles.appSep}>---------</Text> : null}
						<Text style={styles.appAuthor}>{item.questionLine}</Text>
						<Text>{item.answer}</Text>
					</View>
				))}
			</Fragment>
		) : null}
	</>
);

const RowQuestions = ({ row, yourAnswer, criticalTag }: { row: ReportRow; yourAnswer: string; criticalTag: string }) => (
	<View>
		{row.questions.map((question, index) => (
			<View key={`${row.key}-${index}`} style={index > 0 ? styles.questionGap : undefined}>
				<Text style={styles.question}>
					{question.configCode ? `[${question.configCode}] ` : ""}
					{question.questionText}
				</Text>
				{question.answers.length > 1 ? (
					<View>
						<AnswerLabel label={yourAnswer} code={question.questionCode} badge={question.annotationsBadge} />
						<Bullets items={question.answers} />
					</View>
				) : (
					// Rótulo e resposta em Texts separados: com o rótulo aninhado, o react-pdf
					// aplicava o peso do rótulo (600) ao texto da resposta.
					<View>
						<AnswerLabel label={yourAnswer} code={question.questionCode} badge={question.annotationsBadge} />
						<Text style={styles.answer}>{question.answers[0] ?? ""}</Text>
					</View>
				)}
				{question.pointsText ? <Text style={styles.points}>{question.pointsText}</Text> : null}
				{question.criticalTrigger ? <Text style={[styles.tag, styles.tagCritical]}>{criticalTag}</Text> : null}
			</View>
		))}
	</View>
);

const Texts = ({ texts, fallback }: { texts: string[]; fallback?: string }) => {
	if (!texts.length) return fallback ? <Text style={styles.muted}>{fallback}</Text> : null;
	if (texts.length === 1) return <Text>{texts[0]}</Text>;
	return <Bullets items={texts} />;
};

const SectionTable = ({
	section,
	questionColumn,
	valueColumn,
	yourAnswer,
	supportMaterial,
	noRecommendation,
	variant,
	leading,
	criticalTag,
}: {
	section: ReportSection;
	questionColumn: string;
	valueColumn: string;
	yourAnswer: string;
	supportMaterial?: string;
	noRecommendation?: string;
	variant: "gap" | "practice";
	criticalTag: string;
	// Cabeçalho do bloco (h2 + descrição) da primeira seção: entra no mesmo grupo
	// indivisível do título/cabeçalho/1ª linha para nunca ficar órfão.
	leading?: ReactNode;
}) => {
	const renderRow = (row: ReportRow, isLast: boolean) => (
		<View key={row.key} style={[styles.row, isLast ? styles.rowLast : {}]} wrap={false}>
			<View style={styles.cellQ}>
				<RowQuestions row={row} yourAnswer={yourAnswer} criticalTag={criticalTag} />
			</View>
			<View style={[styles.cellR, variant === "practice" ? styles.cellOk : {}]}>
				<Texts texts={row.texts} fallback={noRecommendation} />
				{variant === "gap" && row.resources.length > 0 && supportMaterial ? (
					<View style={styles.support}>
						<Text style={styles.label}>{supportMaterial}</Text>
						{row.resources.map((resource) => {
							const href = toSafeHttpsUrl(resource.url);
							return href ? (
								<Link key={resource.url} src={href} style={styles.link}>
									{resource.text || resource.url}
								</Link>
							) : (
								<Text key={resource.url}>{resource.text || resource.url}</Text>
							);
						})}
					</View>
				) : null}
			</View>
		</View>
	);
	const [firstRow, ...otherRows] = section.rows;
	return (
		<View>
			{/* Título da seção + cabeçalho + 1ª linha nunca se separam. */}
			<View wrap={false}>
				{leading}
				<View style={styles.sectionTitle}>
					<Text style={styles.h3}>{section.sessionName}</Text>
					{section.scoreText ? <Text style={styles.score}>{section.scoreText}</Text> : null}
				</View>
				<View style={styles.thead}>
					<Text style={[styles.th, { width: "55%" }]}>{questionColumn}</Text>
					<Text style={[styles.th, { width: "45%" }]}>{valueColumn}</Text>
				</View>
				{firstRow ? renderRow(firstRow, otherRows.length === 0) : null}
			</View>
			{otherRows.map((row, index) => renderRow(row, index === otherRows.length - 1))}
		</View>
	);
};

export default function ResultReportPdf({ model }: { model: ReportModel }) {
	const riskColors = model.generalInfo.risk.badgeKey ? RISK_BADGE_COLORS[model.generalInfo.risk.badgeKey] : undefined;
	const infoRows = model.generalInfo.rows;
	const firstBlockHasBreak = { done: false };
	const breakProps = () => {
		if (firstBlockHasBreak.done) return {};
		firstBlockHasBreak.done = true;
		return { break: true };
	};

	return (
		<Document title={model.print.header} author="AIE" language={model.lang}>
			<Page size="A4" style={styles.page}>
				<View
					fixed
					style={styles.runningHeader}
					render={({ pageNumber }) =>
						pageNumber > 1 ? (
							<View style={styles.runningHeaderInner}>
								<Text style={styles.runningText}>{model.print.header}</Text>
							</View>
						) : null
					}
				/>
				<Text fixed style={styles.footerLeft}>
					{model.print.footerLeft}
				</Text>
				<Text fixed style={styles.footerRight} render={({ pageNumber, totalPages }) => model.print.pageOf(pageNumber, totalPages)} />

				{/* Hero */}
				<View style={styles.hero} wrap={false}>
					<Svg style={styles.heroBg} viewBox="0 0 100 100" preserveAspectRatio="none">
						<Defs>
							<LinearGradient id="heroGradient" x1="0" y1="0" x2="1" y2="0">
								<Stop offset="0" stopColor={C.primary} />
								<Stop offset="0.6" stopColor={C.primaryDark} />
								<Stop offset="1" stopColor={C.primaryDarker} />
							</LinearGradient>
						</Defs>
						<Rect x="0" y="0" width="100" height="100" fill="url(#heroGradient)" />
					</Svg>
					<View style={styles.heroBody}>
						<Text style={styles.eyebrow}>{model.header.eyebrow}</Text>
						<Text style={styles.h1}>
							{model.header.title}
							{"\n"}
							<Text style={styles.h1Level}>{model.header.levelLine}</Text>
						</Text>
						{model.header.lead ? <Text style={styles.lead}>{model.header.lead}</Text> : null}

						<View style={styles.infoPanel}>
							<View style={styles.infoTitleRow}>
								<Text style={[styles.infoTitle, { marginBottom: 0 }]}>{model.generalInfo.title}</Text>
								{model.generalInfo.annotationsBadge ? (
									<Link src={`#${PDF_APPENDIX_ANCHOR}`} style={[styles.annBadge, { marginLeft: 8 }]}>
										{model.generalInfo.annotationsBadge}
									</Link>
								) : null}
							</View>
							<View style={styles.infoRow}>
								<View style={styles.infoCell}>
									<Text style={[styles.label, styles.labelLight]}>{infoRows[0]?.label}</Text>
									<Text style={styles.infoValue}>{infoRows[0]?.value}</Text>
								</View>
								<View style={styles.infoCell}>
									<Text style={[styles.label, styles.labelLight]}>{infoRows[1]?.label}</Text>
									<Text style={styles.infoValue}>{infoRows[1]?.value}</Text>
								</View>
							</View>
							<View style={styles.infoRow}>
								<View style={styles.infoCellWide}>
									<Text style={[styles.label, styles.labelLight]}>{infoRows[2]?.label}</Text>
									<Text style={styles.infoValue}>{infoRows[2]?.value}</Text>
								</View>
							</View>
							<View style={[styles.infoRow, styles.infoRowLast]}>
								<View style={styles.infoCell}>
									<Text style={[styles.label, styles.labelLight]}>{infoRows[3]?.label}</Text>
									<Text style={styles.infoValue}>{infoRows[3]?.value}</Text>
								</View>
								<View style={styles.infoCell}>
									<Text style={[styles.label, styles.labelLight]}>{model.generalInfo.risk.label}</Text>
									{riskColors ? (
										<Text style={[styles.badge, { backgroundColor: riskColors.bg, color: riskColors.fg }]}>
											{model.generalInfo.risk.value}
										</Text>
									) : (
										<Text style={styles.infoValue}>{model.generalInfo.risk.value}</Text>
									)}
								</View>
							</View>
							{model.generalInfo.anonymousNote ? <Text style={styles.note}>{model.generalInfo.anonymousNote}</Text> : null}
						</View>
					</View>
				</View>

				{/* Indicadores */}
				<View style={styles.kpis} wrap={false}>
					<View style={styles.kpi}>
						<Text style={styles.label}>{model.kpis.score.label}</Text>
						{/* Valor e unidade em Texts separados (Text aninhado herdaria o peso 600 do valor). */}
						<View style={styles.bigRow}>
							<Text style={styles.big}>{model.kpis.score.value}</Text>
							<Text style={styles.unit}> {model.kpis.score.unit}</Text>
						</View>
						<Text style={styles.sub}>{model.kpis.score.sub}</Text>
					</View>
					<View style={styles.kpi}>
						<Text style={styles.label}>{model.kpis.percentage.label}</Text>
						<Text style={styles.big}>{model.kpis.percentage.value}</Text>
						<Text style={styles.sub}>{model.kpis.percentage.sub}</Text>
					</View>
					<View style={[styles.kpi, styles.kpiInfo, styles.kpiLast]}>
						<Text style={[styles.label, styles.kpiInfoLabel]}>{model.kpis.advice.label}</Text>
						<Text style={styles.kpiText}>{model.kpis.advice.text}</Text>
					</View>
				</View>

				{/* Análise de lacunas */}
				{model.gap ? (
					<View style={styles.block} {...breakProps()}>
						{model.gap.sections.length ? (
							model.gap.sections.map((section, index) => (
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
									leading={
										index === 0 ? (
											<View>
												<Text style={styles.h2}>{model.gap!.title}</Text>
												<Text style={styles.muted}>{model.gap!.description}</Text>
											</View>
										) : undefined
									}
								/>
							))
						) : (
							<View>
								<Text style={styles.h2}>{model.gap.title}</Text>
								<Text style={styles.muted}>{model.gap.description}</Text>
								<Text style={[styles.muted, { marginTop: sp(16) }]}>{model.gap.empty}</Text>
							</View>
						)}
					</View>
				) : null}

				{/* Boas práticas */}
				{model.practices ? (
					<View style={styles.block} {...breakProps()}>
						{model.practices.sections.length ? (
							model.practices.sections.map((section, index) => (
								<SectionTable
									key={`practice-${section.sessionCode}`}
									section={section}
									questionColumn={model.practices!.questionColumn}
									valueColumn={model.practices!.valueColumn}
									yourAnswer={model.practices!.yourAnswer}
									variant="practice"
									criticalTag={model.practices!.criticalTag}
									leading={
										index === 0 ? (
											<View>
												<Text style={styles.h2}>{model.practices!.title}</Text>
												<Text style={styles.muted}>{model.practices!.description}</Text>
											</View>
										) : undefined
									}
								/>
							))
						) : (
							<View>
								<Text style={styles.h2}>{model.practices.title}</Text>
								<Text style={styles.muted}>{model.practices.description}</Text>
								<Text style={[styles.muted, { marginTop: sp(16) }]}>{model.practices.empty}</Text>
							</View>
						)}
					</View>
				) : null}

				{model.legacyRecommendations ? (
					<View style={styles.block} {...breakProps()}>
						<Text style={styles.h2} minPresenceAhead={100}>
							{model.legacyRecommendations.title}
						</Text>
						<Bullets items={model.legacyRecommendations.items} />
					</View>
				) : null}

				{/* Desempenho por seção — h2 + descrição + 1ª barra no mesmo grupo */}
				<View style={styles.block}>
					{(() => {
						const header = (
							<View>
								<Text style={styles.h2}>{model.performance.title}</Text>
								<Text style={[styles.muted, { marginBottom: sp(20) }]}>{model.performance.description}</Text>
							</View>
						);
						const renderBar = (item: ReportModel["performance"]["items"][number]) => (
							<View key={item.name} style={styles.bar}>
								<View style={styles.barRow}>
									<Text style={styles.barName}>{item.name}</Text>
									<Text style={styles.barPct}>{item.pctText}</Text>
								</View>
								<View style={styles.track}>
									<View style={[styles.fill, { width: `${item.pct}%`, backgroundColor: barColor(item.pct) }]} />
								</View>
								<Text style={styles.pts}>{item.pointsText}</Text>
							</View>
						);
						const [firstBar, ...otherBars] = model.performance.items;
						return (
							<>
								<View wrap={false}>
									{header}
									{firstBar ? renderBar(firstBar) : <Text style={styles.muted}>{model.performance.empty}</Text>}
								</View>
								{otherBars.map((item) => (
									<View key={item.name} wrap={false}>
										{renderBar(item)}
									</View>
								))}
							</>
						);
					})()}
				</View>

				{/* Capacitação e recursos de apoio — h2 + descrição + 1º grupo no mesmo bloco indivisível */}
				{model.resources ? (
					<View style={styles.block}>
						{model.resources.groups.map((group, groupIndex) => (
							<View key={`${group.sessionName ?? "legacy"}-${groupIndex}`} wrap={false}>
								{groupIndex === 0 ? (
									<View>
										<Text style={styles.h2}>{model.resources!.title}</Text>
										<Text style={styles.muted}>{model.resources!.description}</Text>
									</View>
								) : null}
								{group.sessionName ? <Text style={styles.h4}>{group.sessionName}</Text> : null}
								{group.items.map((item, index) => (
									<View key={`${item.url ?? item.text}-${index}`} style={styles.bulletRow}>
										<Text style={styles.bullet}>•</Text>
										{toSafeHttpsUrl(item.url) ? (
											<Link src={toSafeHttpsUrl(item.url)!} style={[styles.link, styles.bulletText]}>
												{item.text}
											</Link>
										) : (
											<Text style={styles.bulletText}>{item.text}</Text>
										)}
									</View>
								))}
							</View>
						))}
					</View>
				) : null}

				{/* Escala */}
				<View style={styles.block} wrap={false}>
					<Text style={styles.h2}>{model.scale.title}</Text>
					<Text style={styles.muted}>{model.scale.description}</Text>
					<View style={styles.scale}>
						{model.scale.rows.map((row, index) => (
							<View
								key={`${row.title}-${index}`}
								style={[
									styles.scaleRow,
									index === 0 ? styles.scaleRowFirst : {},
									index === model.scale.rows.length - 1 ? styles.scaleRowLast : {},
									row.active ? styles.scaleCurrent : {},
								]}
							>
								<Text style={[styles.scaleLevel, row.active ? styles.scaleLevelCurrent : {}]}>{row.title}</Text>
								<View style={styles.scaleTitle}>
									<Text style={row.active ? styles.scaleTitleCurrent : undefined}>{row.subtitle}</Text>
									{row.active ? <Text style={styles.tag}>{model.scale.tag}</Text> : null}
								</View>
								<Text style={styles.scaleBand}>{row.band}</Text>
								<Text style={styles.scaleDesc}>{row.description}</Text>
							</View>
						))}
					</View>
					{model.scale.note ? <Text style={styles.scaleNote}>{model.scale.note}</Text> : null}
				</View>

				{model.annotationsAppendix ? <AnnotationsAppendix appendix={model.annotationsAppendix} /> : null}
			</Page>
		</Document>
	);
}
