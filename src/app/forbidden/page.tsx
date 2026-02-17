import Link from "next/link";
import styles from "./forbidden.module.css";

export const metadata = {
    title: "403 — Acesso Negado | LabPlatform",
};

export default function ForbiddenPage() {
    return (
        <div className={styles.container}>
            <div className={styles.card}>
                <div className={styles.iconWrapper}>
                    <svg
                        className={styles.icon}
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                        <line x1="9" y1="9" x2="15" y2="15" />
                        <line x1="15" y1="9" x2="9" y2="15" />
                    </svg>
                </div>
                <h1 className={styles.code}>403</h1>
                <h2 className={styles.title}>Acesso Negado</h2>
                <p className={styles.message}>
                    Você não tem permissão para acessar este recurso. Se acredita que isso
                    é um erro, entre em contato com o administrador da plataforma.
                </p>
                <div className={styles.actions}>
                    <Link href="/" className={styles.btnPrimary}>
                        Voltar ao início
                    </Link>
                    <Link href="/handler/sign-out" className={styles.btnSecondary}>
                        Trocar de conta
                    </Link>
                </div>
            </div>
        </div>
    );
}
