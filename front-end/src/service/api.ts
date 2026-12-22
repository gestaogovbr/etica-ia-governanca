"use client"

// Caminho relativo: front e API compartilham o host em todos os ambientes (o ingress roteia /api
// para o backend), entao o bundle nao carrega URL de ambiente. Para desenvolvimento local com o
// backend em outra porta, defina NEXT_PUBLIC_API_URL (ex.: http://localhost:8080/api/) em .env.local.
const DEFAULT_API_URL = "/api/";

const normalizeBaseUrl = (baseUrl: string) =>
	baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;

export const buildApiUrl = (endpoint: string) => {
	if (endpoint.startsWith("http")) return endpoint;

	const baseUrl = normalizeBaseUrl(
		process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL
	);

	return `${baseUrl}${endpoint.replace(/^\/+/, "")}`;
};

export const fetchApi = async (
	endpoint: string,
	metodo: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH',
	body?: any,
	location?: any
) => {
	const url = buildApiUrl(endpoint);
	const token = localStorage.getItem("token") ?? "";

	const headers: Record<string, string> = {
		"Content-Type": "application/json"
	};

	if (location) headers["location"] = `${location.lat},${location.long}`;
	if (token) headers["Authorization"] = `Bearer ${token}`;

	const config: RequestInit = { method: metodo, headers };

	if (["POST", "PUT", "PATCH", "DELETE"].includes(metodo) && body)
		config.body = JSON.stringify(body);

	try {
		const response = await fetch(url, config);
		return response;
	} catch (error) {
		console.error("Erro ao fazer a chamada da API:", error);
		throw error;
	}
};
