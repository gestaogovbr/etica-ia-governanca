"use client"
import CookieControl from '@/components/CookieControl';
import { useDialog } from '@/contexts/DialogAlertContext';
import { fetchApi } from '@/service/api';
import { LanguageButton, useI18n } from "@/service/language";
import Image from "next/image";
import React, { useEffect, useState } from "react";

type token = {
	token: string,
	message: string,
}

const DEFAULT_API_URL = "/api/"; // relativo ao host atual; ver src/service/api.ts
const LEGAL_PAGE_URL = "/legal";

const getApiBaseUrl = () => {
	const baseUrl = process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL;
	return baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
};

const resolveApiUrl = (path: string) => {
	const baseUrl = new URL(getApiBaseUrl(), window.location.origin);
	return new URL(path, baseUrl).toString();
};

// Codigos fixos devolvidos pelo backend em /auth/signin?govbr_error=<codigo>.
const GOVBR_ERROR_KEYS: Record<string, string> = {
	cancelled: "govbr.error.cancelled",
	invalid_state: "govbr.error.invalid_state",
	failed: "govbr.error.failed",
	inactive: "govbr.error.inactive",
	conflict: "govbr.error.conflict",
};

// ===== Component =====
const SignIn: React.FC = () => {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [showPassword, setShowPassword] = useState(false);
	const [adminSession, setAdminSession] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const { lang, setLang, t } = useI18n({ titleKeys: ["app.acronym", "app.title"] });
	const { showDialog } = useDialog();

	const handleEmail = (e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value);
	const handlePassword = (e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value);

	// Retorno de erro do login gov.br (o backend redireciona para ca com um codigo fixo).
	useEffect(() => {
		const params = new URLSearchParams(window.location.search);
		const code = params.get("govbr_error");
		if (!code) return;
		window.history.replaceState(null, "", window.location.pathname);
		const key = GOVBR_ERROR_KEYS[code] ?? "govbr.error.failed";
		showDialog(t("dlg.attention"), t(key), "#1451B4", t("dlg.tryAgain"), "error", () => { });
	}, [showDialog, t]);

	// Login Unico gov.br por redirecionamento na propria aba (roteiro oficial): o backend
	// conclui o fluxo OAuth e volta para /auth/callback (sucesso) ou para ca com govbr_error.
	const loginUser = () => {
		if (typeof window === "undefined") return;
		setIsLoading(true);
		window.location.href = resolveApiUrl("govbr/authorize");
	};

	const openAnonymousAccess = () => {
		if (typeof window === "undefined") return;
		window.location.href = "/anon-responses";
	};

	const loginAdmin = async () => {
		try {
			setIsLoading(true);
			if (email && password) {
				const loginResponse = await fetchApi("auth/login", "POST", { email, password });
				const result: token = await loginResponse.json();
				if (!loginResponse.ok) {
					showDialog(t("dlg.attention"), t(result?.message) ?? t("dlg.cannotProceed"), "#1451B4", t("dlg.tryAgain"), "error", () => { });
					setTimeout(() => setIsLoading(false), 1000);
				} else {
					if (result.token && result.token !== "") {
						localStorage.setItem("token", result.token);
						location.href = "/"
					} else {
						setTimeout(() => setIsLoading(false), 1000);
						showDialog(t("dlg.attention"), t("dlg.unableContinue"), "#1451B4", t("dlg.tryAgain"), "error", () => { });
					}
				}
			} else {
				setIsLoading(false);
				showDialog(t("dlg.attention"), t("dlg.fillUserPass"), "#1451B4", t("dlg.tryAgain"), "info", () => { });
			}
		} catch (error) {
			setIsLoading(false);
			showDialog(t("dlg.attention"), t("dlg.generalError"), "#1451B4", t("dlg.tryAgain"), "error", () => { });
		}
	};

	return (
		<div
			className="flex min-h-screen flex-col bg-cover bg-center px-4 sm:px-0"
			style={{
				backgroundImage: "linear-gradient(rgba(255,255,255,0.4), rgba(255,255,255,0.4)), url(/images/login/back.jpg)"
			}}
		>
			<div className="fixed right-0 top-0 z-50 flex items-center gap-1 p-3">
				<LanguageButton lang={lang} onChange={setLang} right={true} className="relative" />
				<CookieControl />
			</div>

			<div className="relative flex-1">
				<h2 className="mb-9 p-4 sm:p-10 font-bold text-center text-black dark:text-white text-xl sm:text-2xl">
					{t("app.title")}<br /> {t("app.acronym")}
				</h2>

				{!adminSession ? (
					<div className="bg-[#EFEFEF] w-full mx-0 my-8 md:mx-20 xl:w-1/2 rounded-[25px] max-w-3xl sm:mx-auto">
						<div className="w-full p-4 sm:p-12.5 xl:p-17.5">
							<h2 className="mb-9 text-xl font-bold text-left text-black dark:text-white sm:text-xl">
								{t("start.title")}
							</h2>
							<div className="mb-4">
								<p className="mb-4 font-medium text-black dark:text-white">
									{t("start.desc")}
								</p>
								<p className="font-medium text-black dark:text-white">
									{t("start.govbr_intro")}
								</p>
							</div>
							<div className="mb-5">
								{isLoading ? (
									<div className="w-full flex justify-center items-center p-4 bg-gray-800 text-dark rounded-lg text-white">
										<div className="h-4 w-4 animate-spin rounded-full border-2 border-solid border-white border-t-transparent mr-2" />
										{t("common.processing")}
									</div>
								) : (
									<>
										<button
											onClick={loginUser}
											className="br-sign-in large primary mt-3 mt-sm-0 ml-sm-3 w-full sm:w-auto justify-center"
											disabled={isLoading}
										>
											<span className="fas fa-user mr-2"></span>
											<span>{t("login.gov")}</span>
										</button>
										<p className="mb-3 mt-8 text-sm text-black dark:text-white">
											{t("login.govbr_notice")}{" "}
											<strong>{t("login.demo_notice_bold")}</strong>
										</p>
										<button
											onClick={openAnonymousAccess}
											className="br-sign-in large secondary mt-3 mt-sm-0 ml-sm-3 w-full sm:w-auto justify-center"
											disabled={isLoading}
											aria-label={t("login.anonymous")}
											title={t("login.anonymous")}
										>
											<span className="fas fa-eye-slash mr-2" aria-hidden="true"></span>
											<span>{t("login.anonymous")}</span>
										</button>
									</>
								)}
							</div>
							<p className="text-sm text-black dark:text-white">
								{t("start.footer_hint")}
							</p>
						</div>
					</div>
				) : (
					<div className="bg-[#EFEFEF] w-full mx-0 my-8 md:mx-20 xl:w-1/2 rounded-[25px] max-w-3xl sm:mx-auto">
						<div className="w-full p-4 sm:p-12.5 xl:p-17.5">
							<h2 className="mb-9 text-xl font-bold text-left text-black dark:text-white sm:text-xl">
								{t("admin.title")}
							</h2>
							<div className="relative">
								<label className="mb-2.5 block font-medium text-black dark:text-white">
									{t("admin.email.label")}
								</label>
								<input
									type="text"
									placeholder=""
									value={email}
									onChange={handleEmail}
									className="w-full rounded-lg border border-stroke bg-white h-12 pl-6 pr-10 text-black outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
								/>
							</div>
							{/* Campo Senha com botão de mostrar/esconder */}
							<div className="br-input input-button mb-5">
								<label className="mb-2.5 block font-medium text-black dark:text-white">
									{t("admin.pass.label")}
								</label>
								<div className="input-content">
									<input
										type={showPassword ? "text" : "password"}
										value={password}
										onChange={handlePassword}
										className="input-button w-full rounded-lg border border-stroke bg-white h-12 pl-6 pr-12 text-black outline-none focus:border-primary focus-visible:shadow-none dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
									/>
									<button
										type="button"
										onClick={() => setShowPassword(!showPassword)}
										className="br-button absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors pt-20"
										aria-label={showPassword ? t("signin.hide_password") : t("signin.show_password")}
									>
										<i
											className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'} mt-2`}
											aria-hidden="true"
										></i>
									</button>
								</div>
							</div>
							<div className="mb-5 pt-5">
								<div className="mb-5">
									{isLoading ? (
										<button
											onClick={() => { }}
											style={{ padding: '10px 26px', borderRadius: '100em' }}
											className="br-button secundary mb-3"
										>
											<div className="h-6 w-6 animate-spin rounded-full border-2 border-solid border-white border-t-transparent mr-2 text-[#1451B4] font-bold" /> {t("common.processing")}
										</button>
									) : (
										<button
											onClick={loginAdmin}
											className="br-button primary mb-3 w-full sm:w-auto justify-center"
										>
											{t("admin.access")}
										</button>
									)}
								</div>
							</div>
						</div>
					</div>
				)}
			</div>

			<footer className="pb-4 pt-2">
				<div className="flex justify-center">
					<Image src="/images/logo/govbrlogin.png" alt={t("signin.logo_alt")} width={140} height={140} className="object-contain" />
				</div>
				<div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-2 text-sm">
					<a className="text-[#1451B4] underline" href={LEGAL_PAGE_URL}>
						Termo de Uso e Aviso de Privacidade
					</a>
					<a
						className="text-[#1451B4] underline"
						href="https://www.gov.br/governodigital/pt-br/infraestrutura-nacional-de-dados/inteligencia-artificial-1/publicacoes/framework-aie"
						target="_blank"
						rel="noreferrer"
					>
						Manual da Autoavaliação de Impacto Ético (AIE)
					</a>
					<button
						className="underline"
						onClick={() => { setAdminSession(!adminSession) }}
					>
						{adminSession ? t("footer.toggle.responder") : t("footer.toggle.admin")}
					</button>
				</div>
			</footer>
		</div>
	);
};

export default SignIn;
