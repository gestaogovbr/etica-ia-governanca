"use client";

import DefaultLayout from "@/components/Layouts/DefaultLayout";
import HelpTooltip from "@/components/HelpTooltip";
import { UseDialog } from "@/contexts/DialogAlertContext";
import { fetchApi } from "@/service/api";
import { useI18n } from "@/service/language";
import { useEffect, useState } from "react";

type ClassificationLevel = {
	id: number;
	classification_profile_id?: number | null;
	level_key: string;
	display_order: number;
	title: string;
	subtitle: string;
	description: string;
	advice: string;
	max_score?: number | null;
	max_percentage?: number | null;
	isNew?: boolean;
	critical_trigger_threshold?: number | null;
	version?: number;
	active?: boolean;
};

type ClassificationLevelVersion = {
	id: number;
	version: number;
	level_key: string;
	display_order: number;
	title: string;
	subtitle: string;
	max_score?: number | null;
	max_percentage?: number | null;
	critical_trigger_threshold?: number | null;
	date_updated?: string | null;
};

type ClassificationProfile = {
	id: number;
	profile_key: string;
	name: string;
	description?: string | null;
	active?: boolean;
};

const formatNumber = (value?: number | null) => {
	if (value === null || typeof value === "undefined") return "";
	if (typeof value === "number") return value.toString();
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed.toString() : "";
};

export default function ConfigClassificationsPage() {
	const { showDialog } = UseDialog();
	const [levels, setLevels] = useState<ClassificationLevel[]>([]);
	const [originalLevels, setOriginalLevels] = useState<ClassificationLevel[]>([]);
	const [loading, setLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [savingId, setSavingId] = useState<number | null>(null);
	const [expandedIds, setExpandedIds] = useState<number[]>([]);
	const [profiles, setProfiles] = useState<ClassificationProfile[]>([]);
	const [selectedProfileId, setSelectedProfileId] = useState<string>("");
	const [newProfileName, setNewProfileName] = useState("");
	const [newProfileDescription, setNewProfileDescription] = useState("");
	const [savingProfile, setSavingProfile] = useState(false);
	const [showInactive, setShowInactive] = useState(false);
	const [actionId, setActionId] = useState<number | null>(null);
	const [versionsFor, setVersionsFor] = useState<ClassificationLevel | null>(null);
	const [versions, setVersions] = useState<ClassificationLevelVersion[]>([]);
	const [versionsLoading, setVersionsLoading] = useState(false);
	const { t } = useI18n({ titleKeys: ["app.acronym", "app.title"] });

	const loadProfiles = async () => {
		try {
			const res = await fetchApi("classification-profiles", "GET");
			if (!res.ok) throw new Error(t("dlg.classification_load_error"));
			const data = await res.json().catch(() => []);
			const profilesData = Array.isArray(data) ? data : [];
			setProfiles(profilesData);
			setSelectedProfileId((current) => current || String(profilesData[0]?.id ?? ""));
			setLoadError(null);
		} catch (error) {
			console.error(error);
			setLoadError(t("dlg.classification_load_error"));
			showDialog(
				t("dlg.attention"),
				t("dlg.classification_load_error"),
				"#1451B4",
				"OK",
				"error",
				() => { }
			);
		}
	};

	const loadLevels = async (profileId: string) => {
		if (!profileId) {
			setLevels([]);
			setOriginalLevels([]);
			setLoading(false);
			return;
		}

		try {
			setLoading(true);
			const res = await fetchApi(
				`classification-levels?profile_id=${profileId}${showInactive ? "&include_inactive=true" : ""}`,
				"GET"
			);
			if (!res.ok) throw new Error(t("dlg.classification_load_error"));
			const data = await res.json().catch(() => []);
			const levelsData = Array.isArray(data) ? data : [];
			setLevels(levelsData);
			setOriginalLevels(JSON.parse(JSON.stringify(levelsData)));
			setExpandedIds([]);
			setLoadError(null);
		} catch (error) {
			console.error(error);
			setLoadError(t("dlg.classification_load_error"));
			showDialog(
				t("dlg.attention"),
				t("dlg.classification_load_error"),
				"#1451B4",
				"OK",
				"error",
				() => { }
			);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		void loadProfiles();
	}, []);

	useEffect(() => {
		void loadLevels(selectedProfileId);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [selectedProfileId, showInactive]);

	const handleChange = (id: number, field: keyof ClassificationLevel, value: string) => {
		setLevels((prev) =>
			prev.map((level) => {
				if (level.id !== id) return level;
				if (field === "display_order") return { ...level, display_order: Number(value) || 0 };
				if (
					field === "max_score" ||
					field === "max_percentage" ||
					field === "critical_trigger_threshold"
				) {
					return { ...level, [field]: value === "" ? null : Number(value) };
				}
				return { ...level, [field]: value };
			})
		);
	};

	const handleCancel = (levelId: number) => {
		const level = levels.find((l) => l.id === levelId);

		// Se for um nível novo (isNew), remover da lista
		if (level?.isNew) {
			setLevels((prev) => prev.filter((l) => l.id !== levelId));
			setExpandedIds((prev) => prev.filter((id) => id !== levelId));
			return;
		}

		// Se for um nível existente, restaurar valores originais
		const originalLevel = originalLevels.find((l) => l.id === levelId);
		if (originalLevel) {
			setLevels((prev) =>
				prev.map((l) => (l.id === levelId ? { ...originalLevel } : l))
			);
		}

		// Fechar o card
		setExpandedIds((prev) => prev.filter((id) => id !== levelId));
	};

	const handleSave = async (level: ClassificationLevel) => {
		try {
			setSavingId(level.id);
			if (!level.level_key.trim())
				throw new Error(t("dlg.classification_key_required"));

			// A API devolve as colunas numéricas como texto; o DTO exige número (ou nulo).
			const toNumberOrNull = (value: unknown) => {
				if (value === null || value === undefined || value === "") return null;
				const parsed = Number(value);
				return Number.isFinite(parsed) ? parsed : null;
			};
			const payload = {
				classification_profile_id: Number(selectedProfileId) || level.classification_profile_id,
				level_key: level.level_key,
				display_order: Number(level.display_order) || 0,
				title: level.title,
				subtitle: level.subtitle,
				description: level.description,
				advice: level.advice,
				max_score: toNumberOrNull(level.max_score),
				max_percentage: toNumberOrNull(level.max_percentage),
				critical_trigger_threshold: toNumberOrNull(level.critical_trigger_threshold),
			};

			const endpoint = level.isNew ? "classification-levels" : `classification-levels/${level.id}`;
			const method = level.isNew ? "POST" : "PUT";
			const res = await fetchApi(endpoint, method, payload);

			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				throw new Error(data?.message ?? "Erro ao salvar");
			}

			if (level.isNew) {
				const created = await res.json().catch(() => null);
				if (created?.id) {
					const savedLevel = { ...created, isNew: false };
					setLevels((prev) =>
						prev.map((item) => (item.id === level.id ? savedLevel : item))
					);
					// Adicionar ao backup
					setOriginalLevels((prev) => [...prev, savedLevel]);
				}
			} else {
				// O PUT devolve o nível já com a versão nova (o backend versiona a cada alteração).
				const updated = await res.json().catch(() => null);
				const savedLevel: ClassificationLevel = {
					...level,
					...(updated?.id ? { version: updated.version, active: updated.active } : {}),
					isNew: false,
				};
				setLevels((prev) =>
					prev.map((item) => (item.id === level.id ? savedLevel : item))
				);
				setOriginalLevels((prev) =>
					prev.map((item) => (item.id === level.id ? savedLevel : item))
				);
				showDialog(
					t("dlg.successTitle"),
					t("dlg.classification_updated"),
					"#1451B4",
					"OK",
					"success",
					() => { }
				);
			}

			// Fechar o card após salvar com sucesso
			setExpandedIds((prev) => prev.filter((id) => id !== level.id));

		} catch (error: any) {
			console.error(error);
			showDialog(
				t("dlg.attention"),
				error?.message ?? t("dlg.classification_save_error"),
				"#1451B4",
				"OK",
				"error",
				() => { }
			);
		} finally {
			setSavingId(null);
		}
	};

	const handleAddLevel = () => {
		if (!selectedProfileId) {
			showDialog(
				t("dlg.attention"),
				t("classifications.profile.empty"),
				"#1451B4",
				"OK",
				"error",
				() => { }
			);
			return;
		}
		const tempId = Date.now() * -1;
		setLevels((prev) => [
			...prev,
			{
				id: tempId,
				classification_profile_id: Number(selectedProfileId),
				level_key: "",
				display_order: (prev.at(-1)?.display_order ?? prev.length) + 1,
				title: "",
				subtitle: "",
				description: "",
				advice: "",
				max_score: null,
				max_percentage: null,
				critical_trigger_threshold: null,
				isNew: true,
			},
		]);
		setExpandedIds((prev) => [...prev, tempId]);
	};

	const handleCreateProfile = async () => {
		if (!newProfileName.trim()) return;
		try {
			setSavingProfile(true);
			const res = await fetchApi("classification-profiles", "POST", {
				name: newProfileName.trim(),
				description: newProfileDescription.trim() || null,
			});
			const data = await res.json().catch(() => null);
			if (!res.ok || !data?.id) {
				throw new Error(data?.message ?? t("dlg.classification_save_error"));
			}
			setNewProfileName("");
			setNewProfileDescription("");
			await loadProfiles();
			setSelectedProfileId(String(data.id));
		} catch (error: any) {
			console.error(error);
			showDialog(
				t("dlg.attention"),
				error?.message ?? t("dlg.classification_save_error"),
				"#1451B4",
				"OK",
				"error",
				() => { }
			);
		} finally {
			setSavingProfile(false);
		}
	};

	// Exclusão lógica: o nível deixa de ser usado em novas avaliações; relatórios emitidos não mudam.
	const handleRemove = (level: ClassificationLevel) => {
		showDialog(
			t("dlg.attention"),
			t("dlg.classification_remove_confirm"),
			"#1451B4",
			t("dlg.yes"),
			"error",
			async () => {
				try {
					setActionId(level.id);
					const res = await fetchApi(`classification-levels/${level.id}`, "DELETE");
					if (!res.ok) {
						const data = await res.json().catch(() => ({}));
						throw new Error(data?.message ?? t("dlg.classification_save_error"));
					}
					await loadLevels(selectedProfileId);
					showDialog(t("dlg.successTitle"), t("dlg.classification_removed"), "#1451B4", "OK", "success", () => { });
				} catch (error: any) {
					console.error(error);
					showDialog(t("dlg.attention"), error?.message ?? t("dlg.classification_save_error"), "#1451B4", "OK", "error", () => { });
				} finally {
					setActionId(null);
				}
			},
			true
		);
	};

	const handleReactivate = async (level: ClassificationLevel) => {
		try {
			setActionId(level.id);
			const res = await fetchApi(`classification-levels/${level.id}`, "PUT", { active: true });
			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				throw new Error(data?.message ?? t("dlg.classification_save_error"));
			}
			await loadLevels(selectedProfileId);
			showDialog(t("dlg.successTitle"), t("dlg.classification_reactivated"), "#1451B4", "OK", "success", () => { });
		} catch (error: any) {
			console.error(error);
			showDialog(t("dlg.attention"), error?.message ?? t("dlg.classification_save_error"), "#1451B4", "OK", "error", () => { });
		} finally {
			setActionId(null);
		}
	};

	const openVersions = async (level: ClassificationLevel) => {
		setVersionsFor(level);
		setVersions([]);
		setVersionsLoading(true);
		try {
			const res = await fetchApi(`classification-levels/${level.id}/versions`, "GET");
			const data = await res.json().catch(() => null);
			if (!res.ok || !Array.isArray(data)) {
				throw new Error(data?.message ?? t("dlg.classification_versions_error"));
			}
			setVersions(data);
		} catch (error: any) {
			console.error(error);
			setVersionsFor(null);
			showDialog(t("dlg.attention"), error?.message ?? t("dlg.classification_versions_error"), "#1451B4", "OK", "error", () => { });
		} finally {
			setVersionsLoading(false);
		}
	};

	const closeVersions = () => {
		setVersionsFor(null);
		setVersions([]);
	};

	const formatDate = (value?: string | null) =>
		value
			? new Date(value).toLocaleString("pt-BR", {
				day: "2-digit",
				month: "2-digit",
				year: "numeric",
				hour: "2-digit",
				minute: "2-digit",
			})
			: "-";

	const formatThresholds = (item: { max_score?: number | null; max_percentage?: number | null; critical_trigger_threshold?: number | null }) =>
		[
			item.max_score !== null && item.max_score !== undefined ? `${t("classifications.max_score.label")}: ${formatNumber(item.max_score)}` : null,
			item.max_percentage !== null && item.max_percentage !== undefined ? `${t("classifications.max_percentage.label")}: ${formatNumber(item.max_percentage)}%` : null,
			item.critical_trigger_threshold !== null && item.critical_trigger_threshold !== undefined
				? `${t("classifications.critical_trigger_threshold.label")}: ${formatNumber(item.critical_trigger_threshold)}`
				: null,
		]
			.filter(Boolean)
			.join(" · ") || "-";

	const toggleExpanded = (id: number) => {
		setExpandedIds((prev) =>
			prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
		);
	};

	return (
		<DefaultLayout>
			<div className="space-y-6 p-4 sm:p-6">
				<div className="flex flex-wrap justify-between gap-3">

					<h1 className="text-xl text-[#1451B4] font-bold pt-2">
						{t("classifications.title")}
					</h1>
					<button
						onClick={handleAddLevel}
						className="br-button primary mr-3 w-full sm:w-auto justify-center"
						disabled={!selectedProfileId}
					>
						{t("classifications.addLevel")}
					</button>
				</div>

				<div className="br-card">
					<div className="card-content p-5">
						<div className="grid gap-6 xl:grid-cols-[minmax(300px,0.85fr)_minmax(520px,1.15fr)]">
							<div className="rounded-lg border border-gray-200 bg-white p-4">
								<label className="text-sm font-semibold text-gray-700">
									{t("classifications.profile.label")}
								</label>
								<select
									value={selectedProfileId}
									onChange={(event) => setSelectedProfileId(event.target.value)}
									className="mt-2 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
								>
									{profiles.map((profile) => (
										<option key={profile.id} value={profile.id}>
											{profile.name}
										</option>
									))}
								</select>
								{!profiles.length && (
									<p className="mt-2 text-xs text-gray-500">{t("classifications.profile.empty")}</p>
								)}
								<label className="mt-3 flex items-center gap-2 text-sm text-gray-700">
									<input
										type="checkbox"
										checked={showInactive}
										onChange={(event) => setShowInactive(event.target.checked)}
									/>
									{t("classifications.showInactive")}
								</label>
							</div>

							<div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
								<div className="mb-4 flex items-center justify-between gap-3">
									<h2 className="text-sm font-semibold text-gray-700">
										{t("classifications.profile.create")}
									</h2>
								</div>
								<div className="grid gap-4 md:grid-cols-2">
									<div>
										<label className="text-xs font-semibold text-gray-500">
											{t("classifications.profile.name_placeholder")}
										</label>
										<input
											value={newProfileName}
											onChange={(event) => setNewProfileName(event.target.value)}
											placeholder={t("classifications.profile.name_placeholder")}
											className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
										/>
									</div>
									<div className="md:col-span-2">
										<label className="text-xs font-semibold text-gray-500">
											{t("classifications.profile.description_placeholder")}
										</label>
										<textarea
											value={newProfileDescription}
											onChange={(event) => setNewProfileDescription(event.target.value)}
											placeholder={t("classifications.profile.description_placeholder")}
											className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
											rows={3}
										/>
									</div>
								</div>
								<div className="mt-4 flex justify-end">
									<button
										type="button"
										onClick={handleCreateProfile}
										disabled={savingProfile || !newProfileName.trim()}
										className="br-button secondary w-full justify-center sm:w-auto"
									>
										{savingProfile ? t("common.saving") : t("classifications.profile.create")}
									</button>
								</div>
							</div>
						</div>
					</div>
				</div>

				{loading ? (
					<div className="rounded-3xl bg-white p-6 text-center shadow">{t("common.loading")}</div>
				) : levels.length === 0 ? (
					<div className="br-card">
						<div className="card-content text-center">
							<p className="text-sm text-gray-500">
								{t("classifications.noLevelsYet")}
							</p>
							{loadError && <p className="mt-2 text-xs text-pink-500">{loadError}</p>}
							<button
								onClick={handleAddLevel}
								className="br-button primary mt-4"
								title={t("classifications.addFirstLevel")}
							>
								{t("classifications.addFirstLevel")}
							</button>
						</div>
					</div>
				) : (
					<div className="space-y-4">
						{levels.map((level) => {
							const isExpanded = expandedIds.includes(level.id);
							const isInactive = level.active === false;
							return (
								<div key={level.id} className={`br-card ${isInactive ? "opacity-60" : ""}`}>
									<div
										className="card-content  p-5 "
									>
										{/* Header: key + título em destaque */}
										<div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
											<div className="flex-1 grid gap-3 md:grid-cols-2">
												<div>
													<label className="text-xs font-semibold text-gray-500">
														{t("classifications.identifier.label")}
													</label>
													<input
														value={level.level_key}
														onChange={(event) =>
															handleChange(level.id, "level_key", event.target.value)
														}
														className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-[#1451B4]"
													/>
												</div>
												<div>
													<label className="text-xs font-semibold text-gray-500">
														{t("classifications.title.label")}
													</label>
													<input
														value={level.title}
														onChange={(event) =>
															handleChange(level.id, "title", event.target.value)
														}
														className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold"
													/>
												</div>
											</div>
											<div className="flex items-center gap-3">
												<span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
													{t("classifications.order.label")} {level.display_order}
												</span>
												{!level.isNew && (
													<span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-[#1451B4]">
														v{level.version ?? 1}
													</span>
												)}
												{isInactive && (
													<span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
														{t("classifications.inactive")}
													</span>
												)}
												<button
													type="button"
													onClick={() => toggleExpanded(level.id)}
													className="br-button secondary"
												>
													{isExpanded ? t("classifications.hideDetails") : t("classifications.showDetails")}
												</button>
											</div>
										</div>

										{/* Conteúdo colapsável */}
										{isExpanded && (
											<div className="mt-4 border-t border-gray-100 pt-4 space-y-4">
												<div className="grid gap-3 md:grid-cols-3">
													<div>
														<label className="text-xs font-semibold text-gray-500">
															{t("classifications.display_order.label")}
														</label>
														<input
															type="number"
															value={level.display_order}
															onChange={(event) =>
																handleChange(
																	level.id,
																	"display_order",
																	event.target.value
																)
															}
															className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
														/>
													</div>
													<div className="md:col-span-2">
														<label className="text-xs font-semibold text-gray-500">
															{t("classifications.subtitle.label")}
														</label>
														<input
															value={level.subtitle}
															onChange={(event) =>
																handleChange(
																	level.id,
																	"subtitle",
																	event.target.value
																)
															}
															className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
														/>
													</div>
												</div>

												<div>
													<label className="text-xs font-semibold text-gray-500">
														{t("classifications.description.label")}
													</label>
													<textarea
														value={level.description}
														onChange={(event) =>
															handleChange(
																level.id,
																"description",
																event.target.value
															)
														}
														className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
														rows={2}
													/>
												</div>

												<div>
													<label className="text-xs font-semibold text-gray-500">
														{t("classifications.guidance.label")}
													</label>
													<textarea
														value={level.advice}
														onChange={(event) =>
															handleChange(level.id, "advice", event.target.value)
														}
														className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
														rows={2}
													/>
												</div>

												<div className="grid gap-3 md:grid-cols-3">
													<div>
														<label className="text-xs font-semibold text-gray-500">
															{t("classifications.max_score.label")}	(score)
														</label>
														<input
															type="number"
															value={formatNumber(level.max_score)}
															onChange={(event) =>
																handleChange(
																	level.id,
																	"max_score",
																	event.target.value
																)
															}
															className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
														/>
													</div>
													<div>
														<label className="text-xs font-semibold text-gray-500">
															{t("classifications.max_percentage.label")} (%)
														</label>
														<input
															type="number"
															value={formatNumber(level.max_percentage)}
															onChange={(event) =>
																handleChange(
																	level.id,
																	"max_percentage",
																	event.target.value
																)
															}
															className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
														/>
													</div>
													<div>
														<label className="text-xs font-semibold text-gray-500">
															{t("classifications.critical_trigger_threshold.label")}
															<HelpTooltip text={t("classifications.critical_trigger_threshold.help")} />
														</label>
														<input
															type="number"
															value={formatNumber(
																level.critical_trigger_threshold
															)}
															onChange={(event) =>
																handleChange(
																	level.id,
																	"critical_trigger_threshold",
																	event.target.value
																)
															}
															className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm"
														/>
													</div>
												</div>

												{!level.isNew && (
													<p className="text-xs text-gray-500">{t("classifications.version_note")}</p>
												)}
												<div className="mt-2 flex flex-wrap items-center justify-end gap-2">
													{!level.isNew && (
														<button
															type="button"
															onClick={() => openVersions(level)}
															className="br-button secondary items-center mr-auto"
															title={t("classifications.history")}
														>
															<i className="fas fa-list mr-2 leading-none" aria-hidden="true"></i>
															{t("classifications.history")}
														</button>
													)}
													{!level.isNew && !isInactive && (
														<button
															type="button"
															onClick={() => handleRemove(level)}
															disabled={actionId === level.id || savingId === level.id}
															className="br-button secondary items-center"
														>
															<i className="fas fa-trash mr-2 leading-none" aria-hidden="true"></i>
															{t("classifications.remove")}
														</button>
													)}
													{!level.isNew && isInactive && (
														<button
															type="button"
															onClick={() => handleReactivate(level)}
															disabled={actionId === level.id}
															className="br-button secondary items-center"
														>
															<i className="fas fa-undo mr-2 leading-none" aria-hidden="true"></i>
															{t("classifications.reactivate")}
														</button>
													)}
													<button
														onClick={() => handleCancel(level.id)}
														disabled={savingId === level.id}
														className="br-button secondary"
														type="button"
													>
														{t("common.cancel")}
													</button>
													{!isInactive && (
														<button
															onClick={() => handleSave(level)}
															disabled={savingId === level.id}
															className="br-button primary"
														>
															{savingId === level.id ? t("common.saving") : t("common.save")}
														</button>
													)}
												</div>
											</div>
										)}
									</div>
								</div>
							);
						})}
					</div>
				)}

				{versionsFor && (
					<div
						style={{ zIndex: 9998, backgroundColor: "rgba(0, 0, 0, 0.45)" }}
						className="fixed inset-0 flex items-center justify-center"
					>
						<div className="bg-white rounded-lg shadow-xl w-[760px] max-w-[95vw] max-h-[80vh] overflow-y-auto p-5 flex flex-col gap-3">
							<div className="flex items-start justify-between">
								<div>
									<h3 className="text-lg font-semibold">
										{t("classifications.history_title")} - {versionsFor.title || versionsFor.level_key}
									</h3>
									<p className="text-xs text-gray-500">
										{t("classifications.version")} v{versionsFor.version ?? 1}
									</p>
								</div>
								<button className="br-button circle" onClick={closeVersions} style={{ width: "70px" }}>
									<i className="fas fa-times"></i>
								</button>
							</div>
							<div className="border border-gray-100 rounded-md max-w-full overflow-x-auto">
								<table className="br-table min-w-[700px] w-full text-sm">
									<thead>
										<tr>
											<th className="px-3 py-2 text-left w-24">{t("classifications.version")}</th>
											<th className="px-3 py-2 text-left">{t("classifications.updated_at")}</th>
											<th className="px-3 py-2 text-left">{t("classifications.title.label")}</th>
											<th className="px-3 py-2 text-left">{t("classifications.subtitle.label")}</th>
											<th className="px-3 py-2 text-left">{t("classifications.limits")}</th>
										</tr>
									</thead>
									<tbody>
										{versionsLoading && (
											<tr>
												<td colSpan={5} className="px-3 py-4 text-center text-gray-500">{t("common.loading")}</td>
											</tr>
										)}
										{!versionsLoading && versions.map((v) => (
											<tr key={v.id}>
												<td className="px-3 py-2 font-semibold">v{v.version}</td>
												<td className="px-3 py-2 whitespace-nowrap">{formatDate(v.date_updated)}</td>
												<td className="px-3 py-2">{v.title}</td>
												<td className="px-3 py-2">{v.subtitle}</td>
												<td className="px-3 py-2">{formatThresholds(v)}</td>
											</tr>
										))}
										{!versionsLoading && versions.length === 0 && (
											<tr>
												<td colSpan={5} className="px-3 py-4 text-center text-sm text-gray-500">{t("common.noResults")}</td>
											</tr>
										)}
									</tbody>
								</table>
							</div>
						</div>
					</div>
				)}
			</div>
		</DefaultLayout>
	);
}
