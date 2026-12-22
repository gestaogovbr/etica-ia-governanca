import { ItemMenu } from "@/types/menu";

// Menus do sidebar por perfil. A seleção é feita pelo flag `admin` devolvido por
// GET /auth/login (validado no servidor). A lista de rotas que o backend autoriza
// para cada perfil é aplicada nos guards da API; aqui é apenas apresentação.

export const MENU_ADMIN: ItemMenu[] = [
	{ icon: "fas fa-chart-bar", id: "home", name: "sidebar.home", order: 0, path: "" },
	{ icon: "fas fa-folder", id: "projects", name: "sidebar.projects_received", order: 1, path: "projects-received" },
	{ icon: "fas fa-folder", id: "my_projects", name: "sidebar.projects", order: 2, path: "projects" },
	{ icon: "fas fa-cog", id: "config", name: "sidebar.config", order: 3, path: "config-classifications" },
	{ icon: "fas fa-clipboard-list", id: "sessions", name: "sidebar.sessions", order: 4, path: "sessions" },
	{ icon: "fas fa-clipboard-check", id: "questions", name: "sidebar.questions", order: 5, path: "questions" },
	{ icon: "fas fa-users", id: "actors", name: "sidebar.actors", order: 6, path: "actors" },
	{ icon: "fas fa-users", id: "users", name: "sidebar.users", order: 7, path: "admins" },
	{ icon: "fas fa-newspaper", id: "logs", name: "sidebar.logs", order: 8, path: "logs" },
	{ icon: "fas fa-file-contract", id: "legal", name: "sidebar.legal", order: 9, path: "legal" },
];

export const MENU_GOVBR: ItemMenu[] = [
	{ icon: "fas fa-chart-bar", id: "home", name: "sidebar.home", order: 0, path: "" },
	{ icon: "fas fa-folder", id: "projects", name: "sidebar.projects", order: 1, path: "projects" },
	{ icon: "fas fa-file-contract", id: "legal", name: "sidebar.legal", order: 2, path: "legal" },
];

export const menuForUser = (user?: { admin?: boolean } | null): ItemMenu[] =>
	user?.admin === true ? MENU_ADMIN : MENU_GOVBR;
