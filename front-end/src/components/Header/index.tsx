import { useI18n } from "@/service/language";
import DropdownUser from "./DropdownUser";

const Header = (props: {
  sidebarOpen: string | boolean | undefined;
  setSidebarOpen: (arg0: boolean) => void;
  user: any;
  // Quando o menu lateral é sobreposição (questionário): botão do menu sempre
  // visível e cabeçalho ocupando toda a largura.
  alwaysShowMenuButton?: boolean;
  fullWidth?: boolean;
}) => {
	const { t } = useI18n({ titleKeys: ["app.acronym", "app.title"] });
	const menuButtonVisibility = props.alwaysShowMenuButton ? "" : "lg:hidden";
	return (
		<header style={{ zIndex: 99, ...(props.fullWidth ? { width: "100%" } : {}) }} className="br-header medium bg-white dark:bg-boxdark dark:drop-shadow-none">
			{/* min-w-0: sem ele, a largura mínima desta faixa soma o título inteiro (truncate = nowrap)
			    e o conteúdo passa da tela em telas estreitas, cortando a área do usuário. */}
			<div className="flex min-w-0 flex-grow items-center justify-between px-4 sm:px-6 2xl:px-11 py-3 gap-3">
				<div className={`flex shrink-0 items-center gap-2 sm:gap-4 ${menuButtonVisibility}`}>
					{/* <!-- Hamburger Toggle BTN --> */}
					<button
						aria-controls="sidebar"
						aria-label="Menu"
						onClick={(e) => {
							e.stopPropagation();
							props.setSidebarOpen(!props.sidebarOpen);
						}}
						className={`block rounded-sm border border-stroke bg-white p-1.5 shadow-sm dark:border-strokedark dark:bg-boxdark ${menuButtonVisibility}`}
						// O estilo global de botões fora do DS (pílula de 40px, padding 0 24px) vence as
						// classes utilitárias: o botão ficava com 118px de largura.
						style={{ padding: 6, height: "auto", borderRadius: 2 }}
					>
						<span className="relative block h-5.5 w-5.5 cursor-pointer">
							<span className="du-block absolute right-0 h-full w-full">
								<span
									className={`relative left-0 top-0 my-1 block h-0.5 w-0 rounded-sm bg-black delay-0 duration-200 ease-in-out dark:bg-white ${
										!props.sidebarOpen && "!w-full delay-300"
									}`}
								></span>
								<span
									className={`relative left-0 top-0 my-1 block h-0.5 w-0 rounded-sm bg-black delay-150 duration-200 ease-in-out dark:bg-white ${
										!props.sidebarOpen && "delay-400 !w-full"
									}`}
								></span>
								<span
									className={`relative left-0 top-0 my-1 block h-0.5 w-0 rounded-sm bg-black delay-200 duration-200 ease-in-out dark:bg-white ${
										!props.sidebarOpen && "!w-full delay-500"
									}`}
								></span>
							</span>
							<span className="absolute right-0 h-full w-full rotate-45">
								<span
									className={`absolute left-2.5 top-0 block h-full w-0.5 rounded-sm bg-black delay-300 duration-200 ease-in-out dark:bg-white ${
										!props.sidebarOpen && "!h-0 !delay-0"
									}`}
								></span>
								<span
									className={`delay-400 absolute left-0 top-2.5 block h-0.5 w-full rounded-sm bg-black duration-200 ease-in-out dark:bg-white ${
										!props.sidebarOpen && "!h-0 !delay-200"
									}`}
								></span>
							</span>
						</span>
					</button>
					{/* <!-- Hamburger Toggle BTN --> */}

				</div>

				<span style={{color: "#1451B4"}} className="hidden min-w-0 sm:inline font-bold text-sm sm:text-base truncate">
					{t("header.title")}
				</span>

				<div className="flex shrink-0 items-center gap-2 sm:gap-4 2xsm:gap-7">
					{/* <!-- User Area --> */}
					<DropdownUser user={props.user}/>
					{/* <!-- User Area --> */}
				</div>
			</div>
		</header>
	);
};

export default Header;
