import * as icones from "react-icons/hi2";
export type IconNames = keyof typeof icones;

export type ItemMenu = {
  name: string;   // chave i18n (ex.: "sidebar.home")
  path: string;   // rota sem a barra inicial
  order: number;
  icon: string;   // classes Font Awesome (ex.: "fas fa-folder"), renderizadas em <i className>
  id: string;
}
