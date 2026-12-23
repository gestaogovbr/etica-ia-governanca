"use client";

import type { AnchorHTMLAttributes, ReactNode } from "react";
import { toSafeHttpsUrl } from "@/utils/safeUrl";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "target" | "rel"> & {
	url: unknown;
	children?: ReactNode;
};

// Link externo só com URL https segura (toSafeHttpsUrl), em nova aba. URL insegura
// não vira link: o conteúdo aparece como texto.
export default function SafeLink({ url, children, ...rest }: Props) {
	const href = toSafeHttpsUrl(url);
	if (!href) {
		return (
			<span className={rest.className} title={rest.title}>
				{children ?? String(url ?? "")}
			</span>
		);
	}
	return (
		<a {...rest} href={href} target="_blank" rel="noopener noreferrer nofollow">
			{children ?? href}
		</a>
	);
}
