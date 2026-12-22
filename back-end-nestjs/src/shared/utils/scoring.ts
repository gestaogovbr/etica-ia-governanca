import { Question } from '../../modules/question/entities/question.entity';

/** Campos da questao usados para normalizar e pontuar uma resposta (questao viva ou retrato). */
export type ScoringQuestion = Pick<Question, 'type' | 'options' | 'weights'>;

export const roundScore = (value: number) =>
  Number(Number(value || 0).toFixed(2));

export const normalizeOptions = (raw: any): any[] => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
};

export const getOptionPoints = (option: any): number => {
  if (!option) return 0;
  const value =
    typeof option.points !== 'undefined'
      ? option.points
      : typeof option.score !== 'undefined'
        ? option.score
        : option.points_per_selection;
  return Number(value) || 0;
};

export const normalizeArrayValue = (raw: any): string[] => {
  if (Array.isArray(raw)) {
    return Array.from(new Set(raw.map((item) => String(item))));
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];

    if (
      (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
      (trimmed.startsWith('{') && trimmed.endsWith('}'))
    ) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return Array.from(new Set(parsed.map((item) => String(item))));
        }
      } catch {
        // cai para a divisao por virgula
      }
    }

    return Array.from(
      new Set(
        trimmed
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean),
      ),
    );
  }

  return [];
};

export const normalizeValue = (
  question: ScoringQuestion,
  raw: any,
): unknown => {
  const type = (question?.type || '').toLowerCase();

  if (type === 'checkbox') {
    return normalizeArrayValue(raw);
  }

  if (raw === null || typeof raw === 'undefined') {
    return null;
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed.length) return null;
    return trimmed;
  }

  return raw as unknown;
};

export const stringifyValue = (value: any) => {
  if (value === null || typeof value === 'undefined') {
    return { textValue: null, parsedValue: null };
  }

  if (Array.isArray(value) || typeof value === 'object') {
    return { textValue: JSON.stringify(value), parsedValue: value };
  }

  return { textValue: String(value), parsedValue: value };
};

export const calculatePoints = (
  question: ScoringQuestion,
  value: any,
): number => {
  if (!question) return 0;

  const weight = Number(question.weights) || 1;
  const options = normalizeOptions(question.options);
  if (!options.length) return 0;

  const type = (question.type || '').toLowerCase();

  if (type === 'checkbox' && Array.isArray(value)) {
    const sum = (value as unknown[]).reduce<number>((acc, current) => {
      const option = options.find(
        (opt: any) => String(opt.value) === String(current),
      );
      return acc + getOptionPoints(option);
    }, 0);
    return roundScore(sum * weight);
  }

  const option = options.find(
    (opt: any) => String(opt.value) === String(value),
  );
  if (!option) return 0;
  return roundScore(getOptionPoints(option) * weight);
};
