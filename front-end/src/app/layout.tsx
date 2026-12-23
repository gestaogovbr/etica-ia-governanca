//Layout.tsx
"use client";
import Loader from "@/components/common/Loader";
import { DialogAlertProvider } from "@/contexts/DialogAlertContext";
import "@/css/satoshi.css";
import "@/css/style.css";
import "flatpickr/dist/flatpickr.min.css";
import "jsvectormap/dist/css/jsvectormap.css";
import { canAccessPath, getAuthPayload, isPublicPath } from "@/utils/authAccess";
import { usePathname } from "next/navigation";
import React, { useEffect, useState } from "react";

// Mesma politica de nginx.conf (manter os dois em sincronia). 'wasm-unsafe-eval' e
// connect-src data: sao exigidos pelo yoga-layout (WebAssembly em data: URL) usado pelo
// @react-pdf/renderer na exportacao de PDF; nao liberam eval de JavaScript.
const CSP_POLICY =
	"default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://fonts.cdnfonts.com https://cdnjs.cloudflare.com; font-src 'self' data: https://fonts.gstatic.com https://fonts.cdnfonts.com https://cdnjs.cloudflare.com; img-src 'self' data: blob:; connect-src 'self' data:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'";

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	const [loading, setLoading] = useState<boolean>(true);
	const pathname = usePathname();
	const publicPath = isPublicPath(pathname);

	useEffect(() => {
		const token = localStorage.getItem("token");
		const payload = getAuthPayload();

		if (!token || !payload) {
			if (!publicPath) {
				localStorage.clear()
				if(window){
					window.location.href = '/auth/signin';
				}
			} else {
				setLoading(false);
			}
		} else {

			if(pathname == "/auth/signin"){
				//refresshtoken
				if(window){
					window.location.href = "/"
				}
			}else if (!canAccessPath(pathname, payload)) {
				if(window){
					window.location.replace("/")
				}
			}else{
				//refresshtoken
				// usuarioLogado.getIdToken(true).then(async function (idToken) {
				// 	localStorage.setItem("refreshToken", idToken)
				// })
				setLoading(false);
			}
		}

	}, [publicPath, pathname]); // Adicione dispatch às dependências

	return (

		// <Provider store={store}>
		<html lang="pt-BR">
			<head>
				{/* CSP declarada aqui porque o ingress substitui o header Content-Security-Policy
				    enviado pelo nginx (mantem so frame-ancestors). Mesma politica do nginx.conf,
				    sem frame-ancestors (ignorado em <meta>; o ingress ja o define). */}
				<meta httpEquiv="Content-Security-Policy" content={CSP_POLICY} />
				<link href="https://fonts.cdnfonts.com/css/rawline" rel="stylesheet" />
				<link
					rel="stylesheet"
					href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.10.2/css/all.min.css"
					integrity="sha256-zmfNZmXoNWBMemUOo1XUGFfc0ihGGLYdgtJS3KCr/l0="
					crossOrigin="anonymous"
				/>
			</head>
			<body>
				<DialogAlertProvider>
					<div className="dark:bg-boxdark-2 dark:text-bodydark">
						{loading ? <Loader /> : children}
					</div>
				</DialogAlertProvider>
			</body>
		</html>
		// </Provider>
	);
}
