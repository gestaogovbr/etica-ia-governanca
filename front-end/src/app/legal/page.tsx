import type { Metadata } from "next";
import { AVISO_DE_PRIVACIDADE_HTML } from "./aviso-content";
import styles from "./legal.module.css";
import { TERMO_DE_USO_HTML } from "./termo-content";

export const metadata: Metadata = {
	title: "Termo de Uso e Aviso de Privacidade | AIE",
};

/**
 * Página dos documentos legais da plataforma (fonte única de verdade).
 * O texto integral vive em termo-content.ts e aviso-content.ts.
 */
export default function LegalPage() {
	return (
		<div className={styles.page}>
			<header className={styles.topbar}>
				<a href="/auth/signin" className={styles.back}>
					← Voltar para a plataforma
				</a>
			</header>

			<main className={styles.main}>
				<h1 className={styles.pageTitle}>Termo de Uso e Aviso de Privacidade</h1>
				<p className={styles.pageSubtitle}>
					Plataforma da AIE — Autoavaliação de Impacto Ético em Inteligência Artificial no Setor Público
				</p>

				<nav className={styles.toc} aria-label="Sumário">
					<h2>Nesta página</h2>
					<ul>
						<li><a href="#termo-de-uso">Termo de Uso</a></li>
						<li><a href="#aviso-de-privacidade">Aviso de Privacidade</a></li>
						<li><a href="#cookies">Cookies e armazenamento local (Seção 6 do Aviso)</a></li>
					</ul>
				</nav>

				<section id="termo-de-uso" className={styles.doc} aria-labelledby="titulo-termo">
					<h1 id="titulo-termo">Termo de Uso</h1>
					<div dangerouslySetInnerHTML={{ __html: TERMO_DE_USO_HTML }} />
				</section>

				<section id="aviso-de-privacidade" className={styles.doc} aria-labelledby="titulo-aviso">
					<h1 id="titulo-aviso">Aviso de Privacidade</h1>
					<div dangerouslySetInnerHTML={{ __html: AVISO_DE_PRIVACIDADE_HTML }} />
				</section>
			</main>
		</div>
	);
}
