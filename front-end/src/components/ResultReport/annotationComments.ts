// Seção "Anotações" do PDF: os tópicos abertos de uma questão já em entradas (autor, data, texto
// em trechos com os links e links antigos à parte). Funções puras: o PDF recebe os dados prontos.
import {
	extractLinks,
	formatAnnotationDate,
	splitAnnotationText,
	type AnnotationItem,
	type AnnotationThread,
} from "@/components/ResponsesForm/annotations";
import type { ReportAppendixEntry, ReportAppendixThread } from "./reportModel";

export type AppendixLabels = {
	anonymousAuthor: string;
	unknownAuthor: string;
};

const toEntry = (item: AnnotationItem, labels: AppendixLabels, anonymous: boolean): ReportAppendixEntry => {
	// Links escritos no texto já aparecem nele; só os demais (anotações antigas, com título) vêm à parte.
	const inText = extractLinks(item.text ?? "").safe;
	return {
		author: item.author?.name || (anonymous ? labels.anonymousAuthor : labels.unknownAuthor),
		date: formatAnnotationDate(item.date_created),
		segments: splitAnnotationText(item.text ?? "", (item.mentions ?? []).map((mention) => mention.name)).map((segment) => ({
			text: segment.value,
			href: segment.kind === "link" ? segment.href ?? null : null,
		})),
		links: (item.links ?? []).filter((link) => !inText.includes(link.url)).map((link) => ({ label: link.label, url: link.url })),
	};
};

/** Tópicos abertos, em ordem: a anotação que abre o tópico e as respostas. */
export const buildAppendixThreads = (
	threads: AnnotationThread[],
	labels: AppendixLabels,
	anonymous: boolean
): ReportAppendixThread[] =>
	threads
		.filter((thread) => !thread.root.resolved)
		.map((thread) => ({
			root: toEntry(thread.root, labels, anonymous),
			replies: thread.replies.map((reply) => toEntry(reply, labels, anonymous)),
		}));
