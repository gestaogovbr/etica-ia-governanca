import type { PDFDict as PdfDict, PDFPage } from "pdf-lib";
import { PDF_APPENDIX_ANCHOR, type ReportModel } from "./reportModel";

// Gera o PDF vetorial do relatório no navegador. Tudo do react-pdf é carregado
// sob demanda (import dinâmico) para não pesar o bundle inicial.
export async function exportReportPdf(model: ReportModel): Promise<Blob> {
	const [{ pdf }, { registerReportFonts }, { default: ResultReportPdf }] = await Promise.all([
		import("@react-pdf/renderer"),
		import("./pdfFonts"),
		import("./ResultReportPdf"),
	]);
	registerReportFonts(window.location.origin);
	const blob = await pdf(<ResultReportPdf model={model} />).toBlob();
	if (!model.annotationsAppendix) return blob;
	try {
		return await pointBackLinks(blob);
	} catch (error) {
		// Melhor esforço: sem o ajuste, os links "↩" levam ao início da seção "Anotações".
		console.error(error);
		return blob;
	}
}

// Espaço acima do selo ao voltar, para a questão aparecer junto (pt).
const BACK_MARGIN = 72;

// Links "↩ Voltar ao relatório" da seção "Anotações": os selos ficam dentro das tabelas. Depois de gerado,
// cada link "ret-<código>" passa a ter destino explícito na página e na altura do selo
// "anot-<código>"; sem selo (questões de "Informações gerais" e textos livres), o selo de
// "Informações gerais" ("anotacoes"). pdf-lib já é dependência do projeto.
async function pointBackLinks(blob: Blob): Promise<Blob> {
	const { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFString } = await import("pdf-lib");
	const doc = await PDFDocument.load(await blob.arrayBuffer());
	const destName = (annot: PdfDict) => {
		const action = annot.lookup(PDFName.of("A"));
		if (!(action instanceof PDFDict)) return null;
		const dest = action.lookup(PDFName.of("D"));
		return dest instanceof PDFString || dest instanceof PDFHexString ? { action, name: dest.decodeText() } : null;
	};
	const badges = new Map<string, { page: PDFPage; top: number }>();
	const backLinks: Array<{ action: PdfDict; name: string }> = [];
	doc.getPages().forEach((page) => {
		const annots = page.node.Annots();
		if (!annots) return;
		for (let index = 0; index < annots.size(); index += 1) {
			const annot = annots.lookup(index);
			if (!(annot instanceof PDFDict) || annot.lookup(PDFName.of("Subtype")) !== PDFName.of("Link")) continue;
			const target = destName(annot);
			if (!target) continue;
			if (target.name.startsWith("ret-")) {
				backLinks.push(target);
			} else if ((target.name.startsWith("anot-") || target.name === PDF_APPENDIX_ANCHOR) && !badges.has(target.name)) {
				const rect = annot.lookup(PDFName.of("Rect"));
				if (!(rect instanceof PDFArray)) continue;
				const ys = [1, 3].map((i) => rect.lookup(i)).flatMap((n) => (n instanceof PDFNumber ? [n.asNumber()] : []));
				if (!ys.length) continue;
				badges.set(target.name, { page, top: Math.max(...ys) });
			}
		}
	});
	if (!backLinks.length) return blob;
	backLinks.forEach(({ action, name }) => {
		const badge = badges.get(`anot-${name.slice("ret-".length)}`) ?? badges.get(PDF_APPENDIX_ANCHOR);
		if (!badge) return;
		const top = Math.min(badge.page.getHeight(), badge.top + BACK_MARGIN);
		action.set(PDFName.of("D"), doc.context.obj([badge.page.ref, "XYZ", null, top, null]));
	});
	const bytes = await doc.save({ useObjectStreams: false });
	return new Blob([new Uint8Array(bytes)], { type: "application/pdf" });
}
