"use client";
import React, { useEffect, useState } from "react";
import Loader from "@/components/common/Loader";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useDialog } from '@/contexts/DialogAlertContext'
import { fetchApi } from '@/service/api'
import { useI18n } from "@/service/language";
import { canAccessPath } from "@/utils/authAccess";
import { menuForUser } from "@/config/menus";
import { usePathname } from "next/navigation";
import 'react-toastify/dist/ReactToastify.css';
export default function DefaultLayout({
	children,
	hideSidebar = false,
}: {
	children: React.ReactNode;
	// Telas de preenchimento (questionário): o menu lateral vira sobreposição
	// aberta pelo botão do cabeçalho, liberando a largura para o conteúdo.
	hideSidebar?: boolean;
}) {
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const { showDialog } = useDialog();
	const { t } = useI18n({ titleKeys: ["app.acronym", "app.title"] });
	const pathname = usePathname();
	const [loading, setIsLoading] = useState(true);
	const [user, setUser] = useState<any | null>(null) ;

	const checkUser = async () => {
		try {
			setIsLoading(true);
			const isAutenticated = await fetchApi("auth/login", "GET");
			const result:any = await isAutenticated.json();
			if (!isAutenticated.ok) {
				showDialog(t("dlg.attention"), t(result?.message) ?? t("dlg.cannotProceed"), "#1451B4", t("dlg.tryAgain"), "error", () => {
					localStorage.clear()
					window.location.href = "/auth/signin";
				 });
				localStorage.clear();
				window.location.href = "/auth/signin";
			}else{
				if (!canAccessPath(pathname, result)) {
					window.location.replace("/");
					return;
				}
				// Renovacao deslizante: o backend devolve um token novo quando a sessao esta
				// perto de expirar.
				if (typeof result?.token === "string" && result.token) {
					localStorage.setItem("token", result.token);
				}
				setUser(result)
				setTimeout(() => setIsLoading(false), 1000);
			}
		}
		catch (error) {
			setIsLoading(false);
			showDialog(t("dlg.attention"), t("dlg.generalError"), "#1451B4", t("dlg.tryAgain"), "error", () => { });
		}
	};

	useEffect(()=>{
		checkUser()
	}, [pathname])

	return loading ? (
		<Loader />
	) : (
		<>
			{/* <!-- ===== Page Wrapper Start ===== --> */}
			<div className="flex h-dvh overflow-hidden" style={{ fontFamily: '"rawline", helvetica, arial, sans-serif' }}>
				{/* <!-- ===== Sidebar Start ===== --> */}
				<Sidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} menu={menuForUser(user)} overlay={hideSidebar} />
				{/* <!-- ===== Sidebar End ===== --> */}

				{/* <!-- ===== Content Area Start ===== --> */}
				<div className="relative flex flex-1 flex-col overflow-y-auto overflow-x-hidden">
					{/* <!-- ===== Header Start ===== --> */}
					<Header sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} user={user} alwaysShowMenuButton={hideSidebar} fullWidth={hideSidebar} />
					{/* <!-- ===== Header End ===== --> */}

					{/* <!-- ===== Main Content Start ===== --> */}
					<main>
						<div className="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10" style={{ paddingTop: 10 }}>
							{children}
						</div>
					</main>
					{/* <!-- ===== Main Content End ===== --> */}
				</div>
				{/* <!-- ===== Content Area End ===== --> */}
			</div>
			{/* <!-- ===== Page Wrapper End ===== --> */}
		</>
	);
}
