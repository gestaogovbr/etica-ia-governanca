import CookieControl from '@/components/CookieControl';
import DropdownNotifications from './DropdownNotifications';
import { useDialog } from '@/contexts/DialogAlertContext';
import { fetchApi } from "@/service/api";
import { isStrongPassword } from "@/service/password";
import { LanguageButton, useI18n } from "@/service/language";
import React, { useEffect, useRef, useState } from "react";

const DropdownUser: React.FC<{ user: any }> = ({ user }) => {
	const openChangePassword = () => {
		setPw("");
		setPwConfirm("");
		setPwOpen(true);
		setDropdownOpen(false);
	};

	const submitChangePassword = async () => {
		if (!pw) return;
		if (!isStrongPassword(pw)) {
			showDialog(t("dlg.attention"), t("common.passwordPolicy"), "#1451B4", t("dlg.tryAgain"), "error", () => { });
			return;
		}
		if (pw !== pwConfirm) {
			showDialog(t("dlg.attention"), t("admins.passwordMismatch"), "#1451B4", t("dlg.tryAgain"), "error", () => { });
			return;
		}
		const trocaSenha = await fetchApi("admin/" + user.id, "PUT", { password: pw });
		if (trocaSenha.ok) {
			setPwOpen(false);
			showDialog(t("dlg.success"), t("header.passChanged"), "#1451B4", t("dlg.thanks"), "success", () => { });
		} else {
			showDialog(t("dlg.attention"), t("dlg.unableContinue"), "#1451B4", t("dlg.tryAgain"), "error", () => { });
		}
	};

	const [dropdownOpen, setDropdownOpen] = useState(false);
	const [pwOpen, setPwOpen] = useState(false);
	const [pw, setPw] = useState("");
	const [pwConfirm, setPwConfirm] = useState("");
	const trigger = useRef<HTMLAnchorElement>(null);
	const dropdown = useRef<HTMLDivElement>(null);
	const { showDialog } = useDialog();
	const { lang, setLang, t } = useI18n({ titleKeys: ["app.acronym", "app.title"] });

	const changeLanguage = (lang: any) => {
		setLang(lang);
		location.reload();
	}

	const endSession = () => {
		localStorage.clear();
		window.location.href = "/auth/signin";
	};

	useEffect(() => {
		const clickHandler = ({ target }: MouseEvent) => {
			if (!dropdown.current) return;
			if (!dropdownOpen || dropdown.current.contains(target as Node) || trigger.current?.contains(target as Node)) return;
			setDropdownOpen(false);
		};
		document.addEventListener("click", clickHandler);
		return () => document.removeEventListener("click", clickHandler);
	});

	useEffect(() => {
		const keyHandler = ({ keyCode }: KeyboardEvent) => {
			if (!dropdownOpen || keyCode !== 27) return;
			setDropdownOpen(false);
		};
		document.addEventListener("keydown", keyHandler);
		return () => document.removeEventListener("keydown", keyHandler);
	});

	return (
		<div className="relative flex items-center gap-2 sm:gap-3">
			<LanguageButton lang={lang} onChange={changeLanguage} className="shrink-0" />
			<CookieControl />
			<DropdownNotifications />

			<div className="hidden h-6 w-px bg-gray-200 sm:block" aria-hidden />

			<div className="header-login">
				<div className="header-sign-in">
					<button
						onClick={() => setDropdownOpen(!dropdownOpen)}
						className="header-login gap-2 px-2 py-1 rounded-full hover:bg-gray-50"
						// Sem o padding de 24px do estilo global de botões fora do DS.
						style={{ padding: "0 8px" }}
						// Abaixo de md só o avatar aparece: o nome fica no nome acessível.
						aria-label={`${t("header.greeting")}${user?.name?.split(" ")[0] ?? ""}`.trim()}
						aria-haspopup="menu"
						aria-expanded={dropdownOpen}
					>
						<span className="fas fa-user-circle text-gray-500 text-2xl sm:text-3xl" aria-hidden="true"></span>
						<span className="hidden text-right md:block" aria-hidden="true">
							<span className="block text-sm font-medium text-black dark:text-white truncate max-w-[140px]">
								{t("header.greeting")} <strong>{user?.name?.split(' ')[0]}</strong>
							</span>
						</span>
						<span className={`fas fa-chevron-${dropdownOpen ? 'up' : 'down'} ml-1 text-gray-500 text-xs sm:text-sm`} aria-hidden="true"></span>
					</button>
				</div>
			</div>
			{/* Dropdown Start */}
			<div
				ref={dropdown}
				onFocus={() => setDropdownOpen(true)}
				onBlur={() => setDropdownOpen(false)}
				className={`absolute right-0 top-full mt-2 flex w-56 flex-col rounded-md border border-stroke bg-white shadow-default dark:border-strokedark dark:bg-boxdark z-50 ${dropdownOpen ? "block" : "hidden"
				}`}
			>

				{/* Senha so existe na conta de administrador; usuarios gov.br autenticam no gov.br. */}
				{user?.admin === true && (
					<button
						onClick={openChangePassword}
						className="aie-menu-item gap-3 font-medium duration-300 ease-in-out hover:bg-gray-50 hover:text-primary"
					>
						<i className="fas fa-key h-6 w-6" aria-hidden="true"></i>
						{t("header.changePassword")}
					</button>
				)}
				<button
					onClick={endSession}
					className="aie-menu-item gap-3 font-medium duration-300 ease-in-out hover:bg-gray-50 hover:text-primary"
				>
					<i className="fas fa-sign-out-alt h-6 w-6" aria-hidden="true"></i>
					{t("header.endSession")}
				</button>
			</div>

			{pwOpen && (
				<div
					style={{ zIndex: 9999, backgroundColor: "rgba(0, 0, 0, 0.5)" }}
					className="fixed inset-0 flex items-center justify-center"
				>
					<div className="bg-white p-6 rounded-md shadow-lg w-[420px] max-w-[95vw]">
						<h2 className="text-lg font-bold mb-4">{t("header.changePassword")}</h2>
						<div className="mb-3">
							<label className="block mb-1 text-sm">{t("header.typePassword")}</label>
							<input
								type="password"
								value={pw}
								onChange={(e) => setPw(e.target.value)}
								className="mt-1 block w-full rounded-md border border-gray-300 p-2"
							/>
							<p className="mt-1 text-xs text-gray-500">{t("common.passwordPolicy")}</p>
						</div>
						<div className="mb-4">
							<label className="block mb-1 text-sm">{t("admins.passwordConfirm")}</label>
							<input
								type="password"
								value={pwConfirm}
								onChange={(e) => setPwConfirm(e.target.value)}
								className="mt-1 block w-full rounded-md border border-gray-300 p-2"
							/>
						</div>
						<div className="flex justify-end gap-2">
							<button className="br-button secondary" onClick={() => setPwOpen(false)}>
								{t("common.cancel")}
							</button>
							<button className="br-button primary" onClick={submitChangePassword}>
								{t("common.save")}
							</button>
						</div>
					</div>
				</div>
			)}

		</div>
	);
};

export default DropdownUser;
