"use client";

import { buildApiUrl } from "./api";

const VISIT_KEY = "demo-mode-visit-id";

export type DemoModeSection = {
	session_code?: string | null;
	next_session_code?: string | null;
	track_code?: string | null;
	triage_level?: string | null;
	final_level?: string | null;
	classification_profile_id?: number | null;
	completed_session_codes?: string[];
	finished?: boolean;
	answers: Array<{ question_id: number; value: any; question_version?: number }>;
};

const randomUuid = () => {
	if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
		return crypto.randomUUID();
	}
	// crypto.randomUUID exige contexto seguro; este fallback mantem o formato v4.
	return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
		(
			Number(c) ^
			(crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))
		).toString(16)
	);
};

/** Identifica a visita, nao a pessoa: valor aleatorio que morre com a aba. */
const getVisitId = () => {
	if (typeof window === "undefined") return null;
	try {
		const stored = sessionStorage.getItem(VISIT_KEY);
		if (stored) return stored;
		const created = randomUuid();
		sessionStorage.setItem(VISIT_KEY, created);
		return created;
	} catch {
		return null;
	}
};

/** Encerra a visita: a proxima avaliacao na mesma aba conta como outra. */
const clearVisitId = () => {
	try {
		sessionStorage.removeItem(VISIT_KEY);
	} catch {
		// storage indisponivel: nada a limpar
	}
};

/**
 * Registra uma secao do modo de teste. Nunca lanca nem bloqueia o formulario:
 * e coleta de metricas, nao parte do fluxo do usuario.
 */
export const saveDemoModeSection = async (section: DemoModeSection) => {
	const visitId = getVisitId();
	if (!visitId) return;

	const body: Record<string, unknown> = { visit_id: visitId };
	Object.entries(section).forEach(([key, value]) => {
		if (value !== null && typeof value !== "undefined") body[key] = value;
	});

	// Visita encerrada ao concluir, para que outra avaliacao na mesma aba seja uma nova visita.
	if (section.finished) clearVisitId();

	try {
		// fetch direto, sem o Authorization do fetchApi: submissao anonima nao leva token.
		await fetch(buildApiUrl("demo-mode/assessments"), {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
		});
	} catch {
		// rede indisponivel: a metrica se perde, o usuario nao percebe
	}
};
