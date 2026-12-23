import { Font } from "@react-pdf/renderer";

let registered = false;

// Rawline (mesma fonte que a tela carrega de fonts.cdnfonts.com) em WOFF,
// servida de public/fonts/rawline para evitar CORS. react-pdf aceita TTF e WOFF.
export function registerReportFonts(origin: string) {
	if (registered) return;
	registered = true;
	Font.register({
		family: "Rawline",
		fonts: [400, 500, 600, 700].map((weight) => ({
			src: `${origin}/fonts/rawline/rawline-${weight}.woff`,
			fontWeight: weight,
		})),
	});
	// Sem hifenização automática (quebra palavras em português de forma arbitrária).
	Font.registerHyphenationCallback((word) => [word]);
}
