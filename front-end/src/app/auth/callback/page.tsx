"use client";

import Loader from "@/components/common/Loader";
import { useEffect } from "react";

// Retorno do login gov.br. O backend conclui o fluxo OAuth e redireciona para cá com o
// token de sessão no fragmento da URL (#token=...), que nunca é enviado ao servidor.
// Esta página só persiste o token e segue para o painel; nenhum HTML é gerado pelo backend.
const JWT_SHAPE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

const readTokenFromHash = () => {
	const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
	const token = new URLSearchParams(hash).get("token") ?? "";
	return JWT_SHAPE.test(token) ? token : null;
};

export default function GovbrCallbackPage() {
	useEffect(() => {
		const token = readTokenFromHash();
		// Remove o fragmento do histórico antes de qualquer outra coisa.
		window.history.replaceState(null, "", window.location.pathname);

		if (!token) {
			window.location.replace("/auth/signin?govbr_error=failed");
			return;
		}

		localStorage.setItem("token", token);

		window.location.replace("/");
	}, []);

	return <Loader />;
}
