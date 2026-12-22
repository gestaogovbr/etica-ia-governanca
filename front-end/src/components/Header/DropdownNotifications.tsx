"use client";

// Sino da barra superior: contagem de notificações não vistas (ao montar, ao voltar para a
// aba e a cada 60 s com a aba visível). Abrir a lista marca as exibidas como vistas.
// O clique leva ao formulário ou ao relatório com a anotação aberta, ou a Meus Projetos.
import { fetchApi } from "@/service/api";
import { useI18n } from "@/service/language";
import { useCallback, useEffect, useId, useRef, useState } from "react";

type NotificationItem = {
	id: number;
	type: "annotation_mention" | "annotation_reply" | "annotation_resolved" | "project_shared" | string;
	seen: boolean;
	date_created: string;
	actor: { name: string | null };
	project: { id: number; name: string };
	response: { id: number; status: string | null } | null;
	annotation: { id: number; root_id: number; question_text_excerpt: string } | null;
};

const POLL_MS = 60000;

const targetOf = (item: NotificationItem) => {
	if (item.type === "project_shared" || !item.response || !item.annotation) {
		return `/projects?highlight=${item.project.id}`;
	}
	const result = item.response.status === "FINISHED" ? "&result=true" : "";
	return `/responses?responseId=${item.response.id}${result}&annotation=${item.annotation.id}`;
};

export default function DropdownNotifications() {
	const { t } = useI18n();
	const panelId = useId();
	const [open, setOpen] = useState(false);
	const [count, setCount] = useState(0);
	const [items, setItems] = useState<NotificationItem[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState(false);
	const wrapperRef = useRef<HTMLDivElement | null>(null);
	const buttonRef = useRef<HTMLButtonElement | null>(null);

	const refreshCount = useCallback(async () => {
		try {
			const res = await fetchApi("notifications/unseen-count", "GET");
			if (!res.ok) return;
			const data = await res.json().catch(() => null);
			if (typeof data?.count === "number") setCount(data.count);
		} catch {
			// Sem rede: mantém a última contagem.
		}
	}, []);

	useEffect(() => {
		void refreshCount();
		const tick = () => {
			if (document.visibilityState === "visible") void refreshCount();
		};
		const interval = window.setInterval(tick, POLL_MS);
		document.addEventListener("visibilitychange", tick);
		return () => {
			window.clearInterval(interval);
			document.removeEventListener("visibilitychange", tick);
		};
	}, [refreshCount]);

	const openList = async () => {
		setOpen(true);
		setLoading(true);
		setError(false);
		try {
			const res = await fetchApi("notifications?limit=30", "GET");
			const data = await res.json().catch(() => null);
			if (!res.ok || !Array.isArray(data?.items)) {
				setError(true);
				return;
			}
			const list: NotificationItem[] = data.items;
			setItems(list);
			const unseen = list.filter((item) => !item.seen).map((item) => item.id);
			if (unseen.length) {
				const seenRes = await fetchApi("notifications/seen", "POST", { ids: unseen });
				if (seenRes.ok) setCount((current) => Math.max(0, current - unseen.length));
			}
		} catch {
			setError(true);
		} finally {
			setLoading(false);
		}
	};

	const close = useCallback((restoreFocus: boolean) => {
		setOpen(false);
		if (restoreFocus) buttonRef.current?.focus();
	}, []);

	useEffect(() => {
		if (!open) return;
		const onClick = (event: MouseEvent) => {
			if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) close(false);
		};
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") close(true);
		};
		document.addEventListener("mousedown", onClick);
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("mousedown", onClick);
			document.removeEventListener("keydown", onKey);
		};
	}, [open, close]);

	const title = (item: NotificationItem) => {
		const actor = item.actor?.name || t("notifications.someone");
		const key =
			item.type === "annotation_mention"
				? "notifications.mention"
				: item.type === "annotation_reply"
					? "notifications.reply"
					: item.type === "annotation_resolved"
						? "notifications.resolved"
						: "notifications.shared";
		return t(key).replace("{actor}", actor).replace("{project}", item.project.name);
	};

	const when = (iso: string) => {
		const date = new Date(iso);
		const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
		if (Number.isNaN(minutes)) return "";
		if (minutes < 1) return t("notifications.now");
		if (minutes < 60) return t("notifications.minutes_ago").replace("{n}", String(minutes));
		if (minutes < 24 * 60) return t("notifications.hours_ago").replace("{n}", String(Math.floor(minutes / 60)));
		return date.toLocaleDateString();
	};

	const badge = count > 99 ? "99+" : String(count);

	return (
		<div ref={wrapperRef} className="relative">
			<button
				ref={buttonRef}
				type="button"
				className="relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-gray-50"
				// Sem o padding lateral e o width: auto que o estilo global dá a botões fora do DS
				// (o sino ficava com 18px de largura e o hover, oval).
				style={{ padding: 0, width: 40 }}
				aria-label={count > 0 ? t("notifications.button_unseen").replace("{n}", badge) : t("notifications.title")}
				aria-expanded={open}
				aria-controls={panelId}
				onClick={() => (open ? close(false) : void openList())}
			>
				<i className="fas fa-bell text-xl text-gray-600 leading-none" aria-hidden="true"></i>
				{count > 0 && (
					<span
						className="absolute left-1/2 top-0 ml-1.5 min-w-[20px] rounded-full border-2 border-white bg-[#b50909] px-1 text-center text-[11px] font-bold leading-4 text-white"
						aria-hidden="true"
					>
						{badge}
					</span>
				)}
			</button>
			{open && (
				<div
					id={panelId}
					role="region"
					aria-label={t("notifications.title")}
					// No celular, preso à tela logo abaixo do cabeçalho (68px), com 8px das bordas: ancorado
					// ao sino, o painel saía cortado à esquerda. A partir de sm, ancorado ao sino.
					className="fixed left-2 right-2 top-[4.5rem] z-50 rounded-md border border-gray-200 bg-white shadow-lg sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[22rem]"
				>
					<div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
						<h2 className="m-0 p-0 text-base font-semibold text-[#071d41]">{t("notifications.title")}</h2>
						<button
							type="button"
							className="br-button circle small aie-icon-btn"
							aria-label={t("common.close")}
							onClick={() => close(true)}
						>
							<i className="fas fa-times" aria-hidden="true"></i>
						</button>
					</div>
					<div className="max-h-[calc(100dvh-9rem)] overflow-y-auto overscroll-contain">
						{loading && <p className="px-4 py-3 text-sm text-gray-500">{t("notifications.loading")}</p>}
						{error && !loading && <p className="px-4 py-3 text-sm text-[#b50909]">{t("notifications.load_error")}</p>}
						{!loading && !error && !items.length && <p className="px-4 py-3 text-sm text-gray-500">{t("notifications.empty")}</p>}
						{!loading && items.length > 0 && (
							<ul className="m-0 list-none p-0">
								{items.map((item) => (
									<li key={item.id} className="border-b border-gray-100 last:border-b-0">
										<a
											href={targetOf(item)}
											className="block px-4 py-3 text-sm text-gray-800 no-underline hover:bg-[#edf5ff] focus:bg-[#edf5ff]"
										>
											<span className="flex items-start gap-2">
												{!item.seen && (
													<span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#1351b4]" aria-hidden="true"></span>
												)}
												<span className={item.seen ? "pl-4" : undefined}>
													<span className="block font-semibold">
														{!item.seen && <span className="sr-only">{t("notifications.unseen")} </span>}
														{title(item)}
													</span>
													{item.annotation && (
														<span className="block text-gray-600">
															{item.project.name}
															{item.annotation.question_text_excerpt ? ` — "${item.annotation.question_text_excerpt}"` : ""}
														</span>
													)}
													<span className="block text-xs text-gray-500">{when(item.date_created)}</span>
												</span>
											</span>
										</a>
									</li>
								))}
							</ul>
						)}
					</div>
				</div>
			)}
		</div>
	);
}
