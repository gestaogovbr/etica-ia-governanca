// Questões condicionais (conditional_field = código da questão que condiciona;
// conditional_value = alternativa que a faz aparecer). Quando a condição deixa de ser
// satisfeita, a questão some e a resposta dela é descartada: não vai para o rascunho nem para
// o resultado, e se a condição voltar a valer a questão reaparece vazia. Mesma regra do backend
// (ResponseService.findInapplicableAnswers). O filtro de atores só esconde da vista: não entra.

type ConditionalQuestion = {
	code: string;
	conditional_field?: string | null;
	conditional_value?: string | null;
};

type AnswerValue = string | string[] | null | undefined;

export type ConditionalAnswers = Record<string, AnswerValue>;

const hasAnswer = (value: AnswerValue) => (Array.isArray(value) ? value.length > 0 : typeof value === "string" ? value.trim().length > 0 : value != null);

export const isConditionSatisfied = (question: ConditionalQuestion, answers: ConditionalAnswers) => {
	if (!question.conditional_field || !question.conditional_value) return true;
	const dependency = answers[question.conditional_field];
	if (Array.isArray(dependency)) return dependency.includes(question.conditional_value);
	return dependency === question.conditional_value;
};

/** Remove as respostas das questões cuja condição não está satisfeita; repete até estabilizar (cadeias). */
export const pruneInapplicableAnswers = (answers: ConditionalAnswers, questions: ConditionalQuestion[]): ConditionalAnswers => {
	const conditional = questions.filter((question) => question.conditional_field && question.conditional_value);
	if (!conditional.length) return answers;
	let current = answers;
	let changed = true;
	let guard = 0;
	while (changed && guard < 50) {
		changed = false;
		guard += 1;
		for (const question of conditional) {
			if (!hasAnswer(current[question.code])) continue;
			if (isConditionSatisfied(question, current)) continue;
			const next = { ...current };
			delete next[question.code];
			current = next;
			changed = true;
		}
	}
	return current;
};
