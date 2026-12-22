"use client";

// [Anotar] só com ícone, em posição fixa (o texto ao lado quebra antes dele), com a quantidade de
// threads abertos da questão num badge fora do círculo (o .br-button corta o que transborda).
import styles from "./AnnotationPanel.module.css";

type Props = {
	count: number;
	onClick: () => void;
	label: string;
	// "{n} anotações abertas"
	countLabel: string;
	ariaDisabled?: boolean;
};

export default function AnnotateButton({ count, onClick, label, countLabel, ariaDisabled }: Props) {
	const description = count > 0 ? `${label} — ${countLabel.replace("{n}", String(count))}` : label;
	return (
		<span className={styles.annotateWrap}>
			<button
				type="button"
				className="br-button secondary circle small aie-icon-btn"
				aria-label={description}
				title={description}
				aria-haspopup="dialog"
				aria-disabled={ariaDisabled ? "true" : undefined}
				onClick={onClick}
			>
				<i className={`fas fa-comment-alt ${styles.annotateIcon}`} aria-hidden="true"></i>
			</button>
			{count > 0 && (
				<span className={styles.countBadge} aria-hidden="true">
					{count > 99 ? "99+" : count}
				</span>
			)}
		</span>
	);
}
