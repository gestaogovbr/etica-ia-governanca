"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Ícone + modal de configurações de cookies (padrão gov.br: acesso discreto e
 * permanente, sem pop-up automático).
 *
 * A plataforma não grava cookies próprios nem exige consentimento: o modal é
 * puramente informativo e abre somente por clique no ícone. Nada é persistido
 * no navegador por este componente.
 */

// Chave usada por versões antigas para registrar "ciência" de cookies; não é
// mais necessária e é removida ao montar o componente.
const LEGACY_COOKIE_STORAGE_KEY = "aie_cookie_preferences";
const COOKIE_INFO_URL = "/legal#cookies";

const CookieControl: React.FC = () => {
	const [open, setOpen] = useState(false);
	const triggerRef = useRef<HTMLButtonElement>(null);
	const modalRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (typeof window === "undefined") return;
		localStorage.removeItem(LEGACY_COOKIE_STORAGE_KEY);
	}, []);

	const close = useCallback(() => {
		setOpen(false);
		triggerRef.current?.focus();
	}, []);

	useEffect(() => {
		if (!open) return;

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.stopPropagation();
				close();
				return;
			}
			if (event.key !== "Tab" || !modalRef.current) return;
			// Focus trap: Tab circula entre os elementos focáveis do modal.
			const focusables = modalRef.current.querySelectorAll<HTMLElement>(
				'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
			);
			if (!focusables.length) return;
			const first = focusables[0];
			const last = focusables[focusables.length - 1];
			const active = document.activeElement;
			if (event.shiftKey && active === first) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && active === last) {
				event.preventDefault();
				first.focus();
			}
		};

		document.addEventListener("keydown", handleKeyDown);
		const firstFocusable = modalRef.current?.querySelector<HTMLElement>("a[href], button");
		firstFocusable?.focus();
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [open, close]);

	return (
		<>
			<button
				ref={triggerRef}
				type="button"
				onClick={() => setOpen(true)}
				aria-label="Configurações de cookies"
				aria-haspopup="dialog"
				title="Configurações de cookies"
				className="flex shrink-0 items-center justify-center rounded-full text-[#1451B4] hover:bg-black/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1451B4]"
				style={{ width: 44, height: 44, padding: 0 }}
			>
				<i className="fas fa-cookie-bite text-xl" aria-hidden="true"></i>
			</button>

			{/* Portal no body: dentro do cabeçalho, o modal ficava no contexto de empilhamento dele e
			    o botão do menu aparecia por cima. Altura limitada à área visível (dvh), com cabeçalho e
			    rodapé fixos e só o corpo rolando: no celular, o X e o "Entendi" ficavam fora da tela. */}
			{open &&
				createPortal(
					<div
						className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/45 p-4"
						onMouseDown={(event) => {
							if (event.target === event.currentTarget) close();
						}}
					>
						<div
							ref={modalRef}
							className="flex max-h-[calc(100dvh-2rem)] w-full max-w-[560px] flex-col overflow-hidden rounded-lg bg-white text-[#333333] shadow-2xl"
							role="dialog"
							aria-modal="true"
							aria-labelledby="cookie-settings-title"
						>
							<div className="flex shrink-0 items-start justify-between gap-4 border-b border-gray-200 p-5">
								<div>
									<h2 id="cookie-settings-title" className="m-0 p-0 text-base font-bold">
									Configurações de cookies
									</h2>
									<a
										className="mt-2 inline-block text-sm font-semibold text-[#1451B4] underline"
										href={COOKIE_INFO_URL}
									>
									Ver Declaração de Cookies
									</a>
								</div>
								<button
									type="button"
									className="br-button circle small aie-icon-btn shrink-0"
									aria-label="Fechar configurações de cookies"
									onClick={close}
								>
									<i className="fas fa-times" aria-hidden="true"></i>
								</button>
							</div>

							<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
								<p className="mb-5 mt-0 text-sm leading-6 text-gray-700">
								A plataforma AIE não grava cookies próprios. Para funcionar, ela usa apenas o
								armazenamento local do navegador (localStorage) em funções estritamente
								necessárias, que não dependem de consentimento prévio, conforme descrito no
								Aviso de Privacidade.
								</p>

								<section aria-labelledby="cookie-necessary-title">
									<div className="mb-3 flex items-center justify-between gap-4">
										<h3 id="cookie-necessary-title" className="m-0 text-sm font-bold">
										Armazenamento estritamente necessário
										</h3>
										<span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#1451B4] bg-[#DCEBFF] px-3 py-1 text-xs font-semibold text-[#1451B4]">
											<i className="fas fa-lock" aria-hidden="true"></i>
										Sempre ativo
										</span>
									</div>
									<p className="m-0 text-sm leading-6 text-gray-700">
									Essas informações ficam apenas no seu navegador, permitem funcionalidades
									essenciais e não podem ser desativadas pela plataforma.
									</p>
									<div className="mt-4 grid gap-3">
										<div className="rounded-md border border-gray-200 bg-gray-50 p-3">
											<div className="text-xs font-bold uppercase text-gray-500">Finalidade</div>
											<div className="mt-1 text-sm font-semibold">Sessão autenticada da AIE</div>
											<p className="mb-0 mt-1 text-sm leading-6 text-gray-700">
											Guarda o token de sessão (JWT) no armazenamento local do navegador após o
											login, evitando nova autenticação a cada requisição. É removido ao sair da
											plataforma.
											</p>
										</div>
										<div className="rounded-md border border-gray-200 bg-gray-50 p-3">
											<div className="text-xs font-bold uppercase text-gray-500">Finalidade</div>
											<div className="mt-1 text-sm font-semibold">Preferência de idioma</div>
											<p className="mb-0 mt-1 text-sm leading-6 text-gray-700">
											Guarda o idioma escolhido para a interface, para que a preferência seja
											lembrada nas próximas visitas.
											</p>
										</div>
									</div>
								</section>
							</div>

							<div className="flex shrink-0 justify-end border-t border-gray-200 p-4">
								<button type="button" className="br-button primary aie-btn-full-xs" onClick={close}>
								Entendi
								</button>
							</div>
						</div>
					</div>,
					document.body
				)}
		</>
	);
};

export default CookieControl;
